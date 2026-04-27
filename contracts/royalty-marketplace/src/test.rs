#![cfg(test)]

use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token, Address, Env,
};

use crate::{RoyaltyMarketplace, RoyaltyMarketplaceClient};

// Helper: create a native XLM token and mint `amount` to `to`
fn create_token<'a>(
    env: &Env,
    admin: &Address,
) -> (Address, token::Client<'a>, token::StellarAssetClient<'a>) {
    let contract_id = env.register_stellar_asset_contract_v2(admin.clone());
    let token_client = token::Client::new(env, &contract_id.address());
    let asset_client = token::StellarAssetClient::new(env, &contract_id.address());
    (contract_id.address(), token_client, asset_client)
}

#[test]
fn test_list_and_purchase() {
    let env = Env::default();
    env.mock_all_auths();

    // Accounts
    let admin = Address::generate(&env);
    let seller = Address::generate(&env);
    let buyer = Address::generate(&env);

    // Deploy marketplace
    let marketplace_id = env.register(RoyaltyMarketplace, (&admin,));
    let marketplace = RoyaltyMarketplaceClient::new(&env, &marketplace_id);

    // Create XLM token and fund buyer
    let (xlm_id, _token, asset_client) = create_token(&env, &admin);
    asset_client.mint(&buyer, &10_000_000_000); // 1000 XLM

    // List an IP (ip_id = 1, price = 1 XLM = 10_000_000 stroops, 5% royalty)
    marketplace.list_ip(&1u64, &seller, &10_000_000i128, &500u32);

    let listing = marketplace.get_listing(&1u64).unwrap();
    assert_eq!(listing.price, 10_000_000);
    assert_eq!(listing.royalty_bps, 500);
    assert!(listing.active);

    // Purchase
    marketplace.purchase(&1u64, &buyer, &xlm_id);

    // Verify purchase recorded
    let purchases = marketplace.get_purchases(&1u64);
    assert_eq!(purchases.len(), 1);
    let record = purchases.get(0).unwrap();
    assert_eq!(record.price_paid, 10_000_000);
    assert_eq!(record.royalty_paid, 500_000); // 5% of 10_000_000

    // Global counter
    assert_eq!(marketplace.purchase_count(), 1);
}

#[test]
fn test_update_and_delist() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let seller = Address::generate(&env);

    let marketplace_id = env.register(RoyaltyMarketplace, (&admin,));
    let marketplace = RoyaltyMarketplaceClient::new(&env, &marketplace_id);

    marketplace.list_ip(&42u64, &seller, &5_000_000i128, &1000u32);

    // Update listing
    marketplace.update_listing(&42u64, &20_000_000i128, &200u32);
    let updated = marketplace.get_listing(&42u64).unwrap();
    assert_eq!(updated.price, 20_000_000);
    assert_eq!(updated.royalty_bps, 200);

    // Delist
    marketplace.delist_ip(&42u64);
    let delisted = marketplace.get_listing(&42u64).unwrap();
    assert!(!delisted.active);
}

#[test]
#[should_panic(expected = "listing is not active")]
fn test_purchase_inactive_listing_panics() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let seller = Address::generate(&env);
    let buyer = Address::generate(&env);

    let marketplace_id = env.register(RoyaltyMarketplace, (&admin,));
    let marketplace = RoyaltyMarketplaceClient::new(&env, &marketplace_id);

    let (xlm_id, _token, asset_client) = create_token(&env, &admin);
    asset_client.mint(&buyer, &10_000_000_000i128);

    marketplace.list_ip(&7u64, &seller, &10_000_000i128, &0u32);
    marketplace.delist_ip(&7u64);

    // Should panic
    marketplace.purchase(&7u64, &buyer, &xlm_id);
}

#[test]
fn test_listing_timestamp() {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1_700_000_000);

    let admin = Address::generate(&env);
    let seller = Address::generate(&env);

    let marketplace_id = env.register(RoyaltyMarketplace, (&admin,));
    let marketplace = RoyaltyMarketplaceClient::new(&env, &marketplace_id);

    marketplace.list_ip(&99u64, &seller, &1_000_000i128, &0u32);
    let listing = marketplace.get_listing(&99u64).unwrap();
    assert_eq!(listing.listed_at, 1_700_000_000);
}
