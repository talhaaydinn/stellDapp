#![no_std]

//! # Royalty Marketplace
//!
//! A Soroban smart contract that lets IP owners list their works for sale,
//! set a royalty rate (in basis points), and receive XLM payments from buyers.
//!
//! ## Workflow
//! 1. Owner calls `list_ip` with an `ip_id` (from the IP Registry contract),
//!    a price in stroops, and a royalty rate (0–10 000 bps = 0–100 %).
//! 2. Any buyer calls `purchase` with the `ip_id` and their address.
//!    The contract transfers `price` XLM from the buyer to the owner.
//! 3. Owner can `update_listing` or `delist_ip` at any time.
//! 4. `get_listing` / `get_purchases` allow read-only queries.

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, Vec,
};

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    /// Admin address
    Admin,
    /// Listing by ip_id
    Listing(u64),
    /// Vec<PurchaseRecord> by ip_id
    Purchases(u64),
    /// Total purchase count (global)
    PurchaseCount,
}

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

/// A listed IP available for purchase.
#[contracttype]
#[derive(Clone)]
pub struct Listing {
    /// ip_id from the IP Registry contract
    pub ip_id: u64,
    /// Stellar address of the IP owner / seller
    pub owner: Address,
    /// Price in stroops (1 XLM = 10_000_000 stroops)
    pub price: i128,
    /// Royalty rate in basis points (100 bps = 1 %). Max 10 000.
    pub royalty_bps: u32,
    /// Whether the listing is currently active
    pub active: bool,
    /// Ledger timestamp when the listing was created
    pub listed_at: u64,
}

/// A record of a completed purchase.
#[contracttype]
#[derive(Clone)]
pub struct PurchaseRecord {
    pub ip_id: u64,
    pub buyer: Address,
    pub price_paid: i128,
    pub royalty_paid: i128,
    pub purchased_at: u64,
}

// ---------------------------------------------------------------------------
// Contract
// ---------------------------------------------------------------------------

#[contract]
pub struct RoyaltyMarketplace;

#[contractimpl]
impl RoyaltyMarketplace {
    // -----------------------------------------------------------------------
    // Constructor
    // -----------------------------------------------------------------------

    /// Initialise the marketplace with an admin address.
    pub fn __constructor(env: Env, admin: Address) {
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
    }

    // -----------------------------------------------------------------------
    // Listing management
    // -----------------------------------------------------------------------

    /// List an IP for sale.
    ///
    /// * `ip_id`       – ID from the IP Registry contract
    /// * `owner`       – seller address (must sign)
    /// * `price`       – sale price in stroops
    /// * `royalty_bps` – royalty rate in basis points (0–10 000)
    pub fn list_ip(
        env: Env,
        ip_id: u64,
        owner: Address,
        price: i128,
        royalty_bps: u32,
    ) {
        owner.require_auth();

        assert!(price > 0, "price must be positive");
        assert!(royalty_bps <= 10_000, "royalty_bps must be <= 10000");

        let listing = Listing {
            ip_id,
            owner,
            price,
            royalty_bps,
            active: true,
            listed_at: env.ledger().timestamp(),
        };

        env.storage()
            .persistent()
            .set(&DataKey::Listing(ip_id), &listing);
    }

    /// Update price and/or royalty rate for an existing listing.
    pub fn update_listing(
        env: Env,
        ip_id: u64,
        new_price: i128,
        new_royalty_bps: u32,
    ) {
        let mut listing: Listing = env
            .storage()
            .persistent()
            .get(&DataKey::Listing(ip_id))
            .expect("listing not found");

        listing.owner.require_auth();

        assert!(new_price > 0, "price must be positive");
        assert!(new_royalty_bps <= 10_000, "royalty_bps must be <= 10000");

        listing.price = new_price;
        listing.royalty_bps = new_royalty_bps;

        env.storage()
            .persistent()
            .set(&DataKey::Listing(ip_id), &listing);
    }

    /// Remove a listing from the marketplace.
    pub fn delist_ip(env: Env, ip_id: u64) {
        let mut listing: Listing = env
            .storage()
            .persistent()
            .get(&DataKey::Listing(ip_id))
            .expect("listing not found");

        listing.owner.require_auth();
        listing.active = false;

        env.storage()
            .persistent()
            .set(&DataKey::Listing(ip_id), &listing);
    }

    // -----------------------------------------------------------------------
    // Purchase
    // -----------------------------------------------------------------------

    /// Purchase a listed IP.
    ///
    /// Transfers `listing.price` XLM from `buyer` to the IP owner.
    /// The `royalty_bps` portion is informational — the full price goes to
    /// the owner (who is also the royalty recipient in this model).
    ///
    /// * `ip_id`      – the listing to purchase
    /// * `buyer`      – buyer address (must sign)
    /// * `xlm_token`  – address of the native XLM token contract
    pub fn purchase(env: Env, ip_id: u64, buyer: Address, xlm_token: Address) {
        buyer.require_auth();

        let listing: Listing = env
            .storage()
            .persistent()
            .get(&DataKey::Listing(ip_id))
            .expect("listing not found");

        assert!(listing.active, "listing is not active");

        // Calculate royalty amount (informational, included in price)
        let royalty_amount: i128 =
            listing.price * listing.royalty_bps as i128 / 10_000;

        // Transfer full price from buyer to owner
        let token_client = token::Client::new(&env, &xlm_token);
        token_client.transfer(&buyer, &listing.owner, &listing.price);

        // Record the purchase
        let record = PurchaseRecord {
            ip_id,
            buyer: buyer.clone(),
            price_paid: listing.price,
            royalty_paid: royalty_amount,
            purchased_at: env.ledger().timestamp(),
        };

        let purchases_key = DataKey::Purchases(ip_id);
        let mut purchases: Vec<PurchaseRecord> = env
            .storage()
            .persistent()
            .get(&purchases_key)
            .unwrap_or_else(|| Vec::new(&env));
        purchases.push_back(record);
        env.storage().persistent().set(&purchases_key, &purchases);

        // Increment global counter
        let count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::PurchaseCount)
            .unwrap_or(0u64);
        env.storage()
            .instance()
            .set(&DataKey::PurchaseCount, &(count + 1));
    }

    // -----------------------------------------------------------------------
    // Queries
    // -----------------------------------------------------------------------

    /// Get a listing by ip_id.
    pub fn get_listing(env: Env, ip_id: u64) -> Option<Listing> {
        env.storage().persistent().get(&DataKey::Listing(ip_id))
    }

    /// Get all purchase records for an ip_id.
    pub fn get_purchases(env: Env, ip_id: u64) -> Vec<PurchaseRecord> {
        env.storage()
            .persistent()
            .get(&DataKey::Purchases(ip_id))
            .unwrap_or_else(|| Vec::new(&env))
    }

    /// Total number of purchases across all listings.
    pub fn purchase_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::PurchaseCount)
            .unwrap_or(0)
    }

    /// Get the admin address.
    pub fn admin(env: Env) -> Option<Address> {
        env.storage().instance().get(&DataKey::Admin)
    }
}

mod test;
