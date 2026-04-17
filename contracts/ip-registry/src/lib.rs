#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype,
    Address, Env, String, Vec,
};

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    /// Global IP counter (u64)
    IpCount,
    /// IPRecord by ip_id
    Ip(u64),
    /// Vec<u64> ip_ids by owner
    OwnerIps(Address),
    /// ip_id by SHA-256 file hash (deduplication)
    HashIndex(String),
    /// LicenseRecord by (ip_id, licensee)
    License(u64, Address),
}

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

#[contracttype]
#[derive(Clone, PartialEq)]
pub enum IpType {
    Code,
    Design,
    Content,
    Other,
}

#[contracttype]
#[derive(Clone)]
pub enum LicenseType {
    ViewOnly,
    Personal,
    OpenSource,
    Commercial,
}

#[contracttype]
#[derive(Clone)]
pub struct IpRecord {
    pub id: u64,
    pub owner: Address,
    pub title: String,
    pub description: String,
    pub file_hash: String,
    pub ip_type: IpType,
    pub github_repo: String,
    pub registered_at: u64,
    pub is_licensed: bool,
}

#[contracttype]
#[derive(Clone)]
pub struct LicenseRecord {
    pub ip_id: u64,
    pub licensee: Address,
    pub license_type: LicenseType,
    pub granted_at: u64,
}

// ---------------------------------------------------------------------------
// Contract
// ---------------------------------------------------------------------------

#[contract]
pub struct IpRegistry;

#[contractimpl]
impl IpRegistry {
    // -----------------------------------------------------------------------
    // Registration
    // -----------------------------------------------------------------------

    /// Register a new intellectual property asset on-chain.
    ///
    /// * `owner`       – creator address (must sign)
    /// * `title`       – human-readable name
    /// * `description` – short abstract
    /// * `file_hash`   – SHA-256 hex digest of the file
    /// * `ip_type`     – category (Code / Design / Content / Other)
    /// * `github_repo` – optional GitHub URL; empty string if none
    ///
    /// Returns the newly assigned `ip_id`.
    pub fn register_ip(
        env: Env,
        owner: Address,
        title: String,
        description: String,
        file_hash: String,
        ip_type: IpType,
        github_repo: String,
    ) -> u64 {
        owner.require_auth();

        // Reject duplicate hashes
        let hash_key = DataKey::HashIndex(file_hash.clone());
        if env.storage().persistent().has(&hash_key) {
            panic!("file hash already registered");
        }

        // Increment global counter
        let ip_id: u64 = env
            .storage()
            .instance()
            .get(&DataKey::IpCount)
            .unwrap_or(0u64)
            + 1;
        env.storage().instance().set(&DataKey::IpCount, &ip_id);

        // Persist the record
        let record = IpRecord {
            id: ip_id,
            owner: owner.clone(),
            title,
            description,
            file_hash: file_hash.clone(),
            ip_type,
            github_repo,
            registered_at: env.ledger().timestamp(),
            is_licensed: false,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Ip(ip_id), &record);

        // Hash → ip_id index
        env.storage().persistent().set(&hash_key, &ip_id);

        // Owner → [ip_id, ...] index
        let owner_key = DataKey::OwnerIps(owner.clone());
        let mut ids: Vec<u64> = env
            .storage()
            .persistent()
            .get(&owner_key)
            .unwrap_or_else(|| Vec::new(&env));
        ids.push_back(ip_id);
        env.storage().persistent().set(&owner_key, &ids);

        ip_id
    }

    // -----------------------------------------------------------------------
    // Queries
    // -----------------------------------------------------------------------

    pub fn get_ip(env: Env, ip_id: u64) -> Option<IpRecord> {
        env.storage().persistent().get(&DataKey::Ip(ip_id))
    }

    pub fn get_owner_ips(env: Env, owner: Address) -> Vec<u64> {
        env.storage()
            .persistent()
            .get(&DataKey::OwnerIps(owner))
            .unwrap_or_else(|| Vec::new(&env))
    }

    pub fn find_by_hash(env: Env, file_hash: String) -> Option<u64> {
        env.storage()
            .persistent()
            .get(&DataKey::HashIndex(file_hash))
    }

    pub fn ip_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::IpCount)
            .unwrap_or(0)
    }

    // -----------------------------------------------------------------------
    // Licensing
    // -----------------------------------------------------------------------

    /// Grant a license to `licensee` for the given `ip_id`.
    /// Only the IP owner may call this.
    pub fn grant_license(
        env: Env,
        ip_id: u64,
        licensee: Address,
        license_type: LicenseType,
    ) {
        let mut record: IpRecord = env
            .storage()
            .persistent()
            .get(&DataKey::Ip(ip_id))
            .expect("ip not found");

        record.owner.require_auth();

        let license = LicenseRecord {
            ip_id,
            licensee: licensee.clone(),
            license_type,
            granted_at: env.ledger().timestamp(),
        };
        env.storage()
            .persistent()
            .set(&DataKey::License(ip_id, licensee), &license);

        if !record.is_licensed {
            record.is_licensed = true;
            env.storage()
                .persistent()
                .set(&DataKey::Ip(ip_id), &record);
        }
    }

    /// Revoke a previously granted license. Only the IP owner may call this.
    pub fn revoke_license(env: Env, ip_id: u64, licensee: Address) {
        let record: IpRecord = env
            .storage()
            .persistent()
            .get(&DataKey::Ip(ip_id))
            .expect("ip not found");

        record.owner.require_auth();

        env.storage()
            .persistent()
            .remove(&DataKey::License(ip_id, licensee));
    }

    /// Check whether `licensee` holds an active license for `ip_id`.
    pub fn get_license(
        env: Env,
        ip_id: u64,
        licensee: Address,
    ) -> Option<LicenseRecord> {
        env.storage()
            .persistent()
            .get(&DataKey::License(ip_id, licensee))
    }
}
