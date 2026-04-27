# Web3 IP Registry — Stellar Fikri Mülkiyet Kayıt Sistemi

A decentralised intellectual property (IP) registration and licensing platform built on the **Stellar** blockchain using **Soroban** smart contracts and a **React / TypeScript / Vite** frontend.

Users upload any digital file (code, design, content, …). The browser computes its **SHA-256 hash** locally — the file itself never leaves the device — and writes the hash to the Stellar ledger via a Soroban contract, creating an immutable, timestamped proof of authorship. Owners can then grant or revoke typed licences to any Stellar address.
---

<img width="1854" height="724" alt="image" src="https://github.com/user-attachments/assets/12449822-4a3e-4d99-bfa2-bd7d1c415def" />

---

<img width="862" height="797" alt="image" src="https://github.com/user-attachments/assets/d3a898f0-d736-404a-8a5b-733d1eec50f0" />



---

## Table of Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [Prerequisites](#prerequisites)
4. [Project Structure](#project-structure)
5. [Local Development Setup](#local-development-setup)
6. [Deploying the Contract](#deploying-the-contract)
7. [Environment Variables](#environment-variables)
8. [Testnet / Staging Deployment](#testnet--staging-deployment)
9. [How to Use the dApp](#how-to-use-the-dapp)
10. [Contract API Reference](#contract-api-reference)
11. [Supported Wallets](#supported-wallets)
12. [Contributing](#contributing)

---

## Features

- **Immutable timestamping** — SHA-256 digest stored on-chain; proves who registered what and when.
- **Deduplication** — the same file hash cannot be registered twice.
- **Licence management** — four licence tiers (ViewOnly / Personal / OpenSource / Commercial) granted per-address; revocable at any time by the owner.
- **Royalty Marketplace** — IP owners can list their works for sale with a configurable royalty rate; buyers pay in XLM directly on-chain.
- **GitHub integration** — optionally link a repo URL to a registration.
- **Privacy-preserving** — only the hash is on-chain; file contents stay on the user's device.
- **Multi-wallet support** — Freighter, LOBSTR, xBull, Albedo, Rabet, HOT Wallet, Hana, Klever.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Browser (React)                    │
│                                                      │
│  RegisterIP ──► SHA-256 (Web Crypto API)             │
│       │                                              │
│       ▼                                              │
│  ip_registry.ts ──► Soroban RPC ──► Stellar Ledger  │
│                                          │           │
│  MyIPs / IPDetail ◄── get_ip / get_owner_ips         │
└─────────────────────────────────────────────────────┘

Soroban Contract  (contracts/ip-registry/src/lib.rs)
  register_ip  ──► persistent storage (IpRecord)
                   hash index (deduplication)
                   owner index (Vec<ip_id>)
  grant_license ──► persistent storage (LicenseRecord)
  revoke_license / get_license

Soroban Contract  (contracts/royalty-marketplace/src/lib.rs)
  list_ip      ──► persistent storage (Listing)
  purchase     ──► XLM transfer (buyer → owner) + PurchaseRecord
  update_listing / delist_ip
  get_listing / get_purchases / purchase_count
```

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| [Rust](https://www.rust-lang.org/tools/install) | stable | `rustup update stable` |
| `wasm32-unknown-unknown` target | — | `rustup target add wasm32-unknown-unknown` |
| [Stellar CLI](https://developers.stellar.org/docs/tools/cli/install-cli) | ≥ 22 | `cargo install --locked stellar-cli --features opt` |
| [Scaffold Stellar plugin](https://github.com/AhaLabs/scaffold-stellar) | latest | `cargo install --locked stellar-scaffold-cli` |
| [Node.js](https://nodejs.org/) | ≥ 22 | LTS recommended |
| [Docker](https://docs.docker.com/get-docker/) | any | Required for the local Stellar network |

---

## Project Structure

```
web3-ip-registry/
├── contracts/
│   ├── ip-registry/
│   │   ├── Cargo.toml
│   │   └── src/
│   │       └── lib.rs          ← IP registration & licensing contract
│   └── royalty-marketplace/
│       ├── Cargo.toml
│       └── src/
│           ├── lib.rs          ← Royalty marketplace contract
│           └── test.rs         ← Unit tests
├── src/
│   ├── contracts/
│   │   ├── ip_registry.ts      ← Contract client (RPC calls)
│   │   └── util.ts             ← Network config helpers
│   ├── pages/
│   │   ├── Home.tsx            ← Landing / how-it-works
│   │   ├── RegisterIP.tsx      ← File upload + hash + register
│   │   ├── MyIPs.tsx           ← List of caller's registered IPs
│   │   └── IPDetail.tsx        ← Detail view + licence management
│   ├── types/
│   │   └── ip.ts               ← Shared TypeScript types
│   ├── util/
│   │   └── ipUtil.ts           ← hashFile, formatTimestamp, …
│   ├── hooks/useWallet.ts
│   ├── providers/WalletProvider.tsx
│   └── App.tsx                 ← Routes
├── environments.toml           ← Scaffold network config
├── package.json
└── .env                        ← (you create this — see below)
```

---

## Local Development Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd web3-ip-registry
npm install
```

### 2. Configure environment

```bash
cp .env.example .env   # if .env.example exists, otherwise create .env manually
```

Minimum `.env` for local development (no contract ID needed yet):

```env
PUBLIC_STELLAR_NETWORK=LOCAL
PUBLIC_STELLAR_NETWORK_PASSPHRASE=Standalone Network ; February 2017
PUBLIC_STELLAR_RPC_URL=http://localhost:8000/rpc
PUBLIC_STELLAR_HORIZON_URL=http://localhost:8000
# Fill in after deploying the contract:
# VITE_IP_REGISTRY_CONTRACT_ID=C...
```

### 3. Start the local Stellar network + frontend

```bash
npm start
```

This command (via `concurrently`) will:

1. Launch a local Stellar node in Docker (via `stellar scaffold watch`).
2. Build the Soroban contracts and generate TypeScript clients.
3. Start the Vite dev server at `http://localhost:5173`.

> **Tip:** The first run pulls the Docker image, which may take a few minutes.

---

## Deploying the Contract

After the local network is running, open a **second terminal**:

### Build the WASM

```bash
stellar contract build
# Output: target/wasm32-unknown-unknown/release/ip_registry.wasm
```

### Deploy to the local network

```bash
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/ip_registry.wasm \
  --source me \
  --network local
```

The command prints the new **contract ID** (starts with `C`). Copy it.

### Wire the contract ID into the frontend

Add it to your `.env`:

```env
VITE_IP_REGISTRY_CONTRACT_ID=CXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

Then restart the dev server (`Ctrl-C`, `npm start`).

### (Optional) Add to `environments.toml` for auto-deploy

```toml
[development.contracts.ip_registry]
client = true
```

When `client = true` is set, Scaffold auto-compiles, deploys, and generates a typed TS client on every `npm start`.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PUBLIC_STELLAR_NETWORK` | Yes | `LOCAL` \| `TESTNET` \| `FUTURENET` \| `PUBLIC` |
| `PUBLIC_STELLAR_NETWORK_PASSPHRASE` | Yes | Network passphrase string |
| `PUBLIC_STELLAR_RPC_URL` | Yes | Soroban RPC endpoint |
| `PUBLIC_STELLAR_HORIZON_URL` | Yes | Horizon REST endpoint |
| `VITE_IP_REGISTRY_CONTRACT_ID` | After deploy | Deployed contract address (`C…`) |

---

## Testnet / Staging Deployment

> **Already deployed.** The contract is live on Stellar Testnet:
>
> `CB4VQK7Z62S3NGCEUZKQAHOUE26RKQDCAIY5IIBRMLCIJT2KFNHMMDQ7`
>
> Explorer: <https://lab.stellar.org/r/testnet/contract/CB4VQK7Z62S3NGCEUZKQAHOUE26RKQDCAIY5IIBRMLCIJT2KFNHMMDQ7>

The steps below document how the deployment was performed (useful for re-deploying or deploying to mainnet).

### 1. Create a funded testnet identity

```bash
stellar keys generate ip-registry-deployer --network testnet
stellar keys fund ip-registry-deployer --network testnet   # uses Friendbot
```

### 2. Build and deploy the contract

```bash
stellar contract build --package ip-registry

stellar contract deploy \
  --wasm target/wasm32v1-none/release/ip_registry.wasm \
  --source ip-registry-deployer \
  --network testnet
```

### 3. Update `.env` for testnet

The `.env` in this repo is already configured:

```env
PUBLIC_STELLAR_NETWORK=TESTNET
PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
PUBLIC_STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
VITE_IP_REGISTRY_CONTRACT_ID=CB4VQK7Z62S3NGCEUZKQAHOUE26RKQDCAIY5IIBRMLCIJT2KFNHMMDQ7
```

### 4. Build and preview

```bash
npm run build
npm run preview
```

---

## How to Use the dApp

### Register an IP

1. Connect your wallet (top-right **Connect** button).
2. Navigate to **IP Kaydet** (`/register`).
3. Drag-and-drop or click to select any file.
4. The browser instantly computes the SHA-256 hash — visible on screen.
5. Fill in **Başlık** (title), optionally **Açıklama** (description), **IP Türü**, and a GitHub repo URL.
6. Click **Kaydet & Zaman Damgası Al** and approve the transaction in your wallet.
7. On success the page shows your new **IP ID**.

### View your IPs

Navigate to **IP'lerim** (`/my-ips`) to see all registrations linked to your wallet address.

### Manage licences

Click any IP card → **IP Detay** page:

- **Lisans Ver** — enter a Stellar address and choose a licence type; sign the transaction.
- **Lisans Sorgula** — enter any address to check whether it holds a licence for this IP.

### Verify a file's registration

On the Register page, drop the file — if its hash was already registered the contract will reject the transaction with `"file hash already registered"`.

---

## Contract API Reference

All functions live in `contracts/ip-registry/src/lib.rs`.

### `register_ip`

```rust
pub fn register_ip(
    env: Env,
    owner: Address,       // must sign
    title: String,
    description: String,
    file_hash: String,    // SHA-256 hex digest
    ip_type: IpType,      // Code | Design | Content | Other
    github_repo: String,  // empty string if none
) -> u64                  // assigned ip_id
```

Panics with `"file hash already registered"` on duplicate.

### `get_ip`

```rust
pub fn get_ip(env: Env, ip_id: u64) -> Option<IpRecord>
```

### `get_owner_ips`

```rust
pub fn get_owner_ips(env: Env, owner: Address) -> Vec<u64>
```

### `find_by_hash`

```rust
pub fn find_by_hash(env: Env, file_hash: String) -> Option<u64>
```

### `ip_count`

```rust
pub fn ip_count(env: Env) -> u64
```

### `grant_license`

```rust
pub fn grant_license(
    env: Env,
    ip_id: u64,
    licensee: Address,
    license_type: LicenseType,  // ViewOnly | Personal | OpenSource | Commercial
)
// caller must be the IP owner
```

### `revoke_license`

```rust
pub fn revoke_license(env: Env, ip_id: u64, licensee: Address)
// caller must be the IP owner
```

### `get_license`

```rust
pub fn get_license(env: Env, ip_id: u64, licensee: Address) -> Option<LicenseRecord>
```

---

## Royalty Marketplace Contract

The **Royalty Marketplace** (`contracts/royalty-marketplace/src/lib.rs`) lets IP owners list their registered works for sale with a configurable royalty rate. Payments are made in XLM directly on-chain.

### How it works

1. Owner calls `list_ip` with the `ip_id` (from IP Registry), a price in stroops, and a royalty rate in basis points.
2. Any buyer calls `purchase` — the contract transfers the full price in XLM from the buyer to the owner.
3. Owner can `update_listing` (change price/royalty) or `delist_ip` at any time.

### Deploy

```bash
stellar contract build --package royalty-marketplace

stellar contract deploy \
  --wasm target/wasm32v1-none/release/royalty_marketplace.wasm \
  --source me \
  --network testnet \
  -- --admin <YOUR_ADDRESS>
```

### API

#### `list_ip`

```rust
pub fn list_ip(
    env: Env,
    ip_id: u64,        // from IP Registry
    owner: Address,    // must sign
    price: i128,       // in stroops (1 XLM = 10_000_000)
    royalty_bps: u32,  // 0–10000 (100 bps = 1%)
)
```

#### `purchase`

```rust
pub fn purchase(
    env: Env,
    ip_id: u64,
    buyer: Address,    // must sign
    xlm_token: Address // native XLM token contract address
)
```

Transfers `price` XLM from buyer to owner and records the purchase.

#### `update_listing`

```rust
pub fn update_listing(env: Env, ip_id: u64, new_price: i128, new_royalty_bps: u32)
// caller must be the listing owner
```

#### `delist_ip`

```rust
pub fn delist_ip(env: Env, ip_id: u64)
// caller must be the listing owner; sets active = false
```

#### `get_listing`

```rust
pub fn get_listing(env: Env, ip_id: u64) -> Option<Listing>
```

#### `get_purchases`

```rust
pub fn get_purchases(env: Env, ip_id: u64) -> Vec<PurchaseRecord>
```

#### `purchase_count`

```rust
pub fn purchase_count(env: Env) -> u64
```

---

## Supported Wallets

| Wallet | Notes |
|--------|-------|
| [Freighter](https://www.freighter.app/) | Recommended; full network detection |
| [LOBSTR](https://lobstr.co/) | Works; no `getNetwork` support |
| [xBull](https://xbull.app/) | Works; no `getNetwork` support |
| [Albedo](https://albedo.link/) | Works; popup on every interaction |
| [Rabet](https://rabet.io/) | Works |
| [HOT Wallet](https://hot.tg/) | Works; popup on every interaction |
| [Hana](https://hanawallet.io/) | Works |
| [Klever](https://klever.io/) | Works; popup on every interaction |

---

## Contributing

1. Fork the repository and create a feature branch.
2. Follow the existing code style (ESLint + Prettier are enforced via `lint-staged`).
3. Run `npm run lint` and `npm run typecheck` before opening a PR.
4. For contract changes, add or update tests in a `src/test.rs` module.

---

## License

Apache-2.0 — see [LICENSE](./LICENSE).
