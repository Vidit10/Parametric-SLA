# Parametric SLA DApp

A full-stack decentralized application for managing parametric Service Level Agreements (SLAs) on-chain.
SLA terms are encoded in Solidity smart contracts, an oracle service submits metric readings, and escrow
funds are settled automatically when the SLA succeeds or is breached.

![Client dashboard](docs/screenshots/client-dashboard.png)

## Screenshots

| | |
| --- | --- |
| ![Sign in](docs/screenshots/login.png) | ![Create SLA review](docs/screenshots/create-sla-review.png) |
| Sign in with a wallet | Review an SLA before deploying |
| ![My SLAs](docs/screenshots/sla-list.png) | ![SLA metrics](docs/screenshots/sla-metrics.png) |
| Filter SLAs by state | Follow readings in real time |
| ![Provider dashboard](docs/screenshots/provider-dashboard.png) | ![Settlement](docs/screenshots/sla-settlement.png) |
| Provider offers and active stakes | Settlement overview |
| ![Admin overview](docs/screenshots/admin-dashboard.png) | ![Admin contracts](docs/screenshots/admin-contracts.png) |
| Admin overview | Contract controller |
| ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) | ![Diagnostics](docs/screenshots/diagnostics.png) |
| Mobile layout | System diagnostics |

Screenshots are generated from the production build with a mocked wallet and API:

```bash
npm run build
npm run screenshots
```

The capture script lives in `scripts/screenshots.mjs` and uses the locally installed Google Chrome
(set `CHROME_PATH` to override the executable path).

## Overview

The system automates the SLA lifecycle:

1. **Agreement creation** - a client deploys an SLA contract through the `SLAFactory` and deposits the
   service payment into escrow.
2. **Provider acceptance** - the provider accepts the offer and deposits a stake into the same escrow.
3. **Monitoring** - once both parties are funded the SLA becomes `ACTIVE`; the oracle submits metric
   readings to the contract.
4. **Automatic settlement** - three consecutive readings below the threshold settle the SLA in favour of
   the client; if the SLA period elapses without a breach, the provider receives the full escrow.
5. **Dispute resolution** - either party can open a dispute while the SLA is active; the arbitrator
   (the factory owner / oracle signer) resolves it on-chain.
6. **Transparency** - every state change emits events; the backend indexes them and pushes updates to the
   UI over WebSocket.

## Architecture

```
+---------------------------------------------+
|  React frontend (Vite, MUI, ethers.js)      |
|  - Wallet login (signature + JWT)           |
|  - Create / accept / decline SLAs           |
|  - Metrics, settlement and admin views      |
+----------------------+----------------------+
                       | REST + WebSocket (JWT)
+----------------------+----------------------+
|  Node.js backend (Express + ws)             |
|  - REST API and WebSocket server            |
|  - Oracle loop (metric submission, deadline)|
|  - JSON file persistence (backend/data)     |
+----------------------+----------------------+
                       | JSON-RPC (oracle signer)
+----------------------+----------------------+
|  Smart contracts (Solidity 0.8.20, Hardhat) |
|  - SLAFactory: deploys and indexes SLAs     |
|  - SLAContract: escrow, metrics, settlement |
+---------------------------------------------+
```

### SLA state machine

```
CREATED --(client funds)--> FUNDED --(provider funds)--> ACTIVE
ACTIVE  --(3 consecutive breaches)--> BREACHED  (escrow to client)
ACTIVE  --(period elapsed)----------> SUCCESS   (escrow to provider)
ACTIVE  --(party opens dispute)-----> DISPUTED --(arbitrator)--> RESOLVED
CREATED/FUNDED --(provider declines)--> DECLINED (client refunded)
```

### Settlement rules

- A metric reading **passes** when it is greater than or equal to the SLA threshold.
- `BREACH_THRESHOLD = 3` consecutive failing readings settle the SLA in favour of the client.
- Payouts always come from the SLA contract escrow; there is no external wallet payout path.
- Settlement is single-execution: once `settled` is true no further payout can occur.
- Only the arbitrator (the factory owner, i.e. the oracle signer) can submit metrics, resolve disputes
  or use the admin settlement override. `checkBreach` and `checkDeadline` are permissionless triggers
  that only succeed when their on-chain conditions are met.

## Repository layout

```
Parametric-SLA/
├── contracts/                 Hardhat project (Solidity contracts, tests, deploy scripts)
│   ├── contracts/             SLAContract.sol, SLAFactory.sol
│   ├── scripts/               deploy.js, exportAbi.js
│   └── test/                  Contract test suite
├── backend/                   Express API, WebSocket server and oracle
│   ├── config/                Environment-driven configuration
│   ├── src/                   Server, oracle, blockchain helpers, routes, middleware
│   ├── test/                  Node test runner suites
│   └── data/db.json           JSON file database
├── frontend/                  React + Vite single-page application
│   └── src/                   Pages, components, services, hooks, store, ABIs, theme
├── docs/screenshots/          Product screenshots used in this README
├── scripts/screenshots.mjs    Screenshot capture script (Playwright + local Chrome)
├── PRODUCT.md                 Product context and principles
├── DESIGN.md                  Design system (tokens, components, rules)
├── QUICKSTART.md              Step-by-step local setup guide
└── package.json               Root scripts
```

## Design system

The interface is documented in `DESIGN.md` (tokens, typography, components and rules) and
`PRODUCT.md` (users, purpose and principles). Key points:

- Light neutral canvas, white bordered cards, one indigo accent for primary actions and active state.
- IBM Plex Sans for the interface and IBM Plex Mono for addresses, hashes and machine data.
- Persistent sidebar on desktop and a temporary drawer on mobile.
- Status pills always pair a dot with a text label; color never carries meaning alone.
- Skeletons for loading, teaching empty states, actionable errors, and a first-run checklist on the
  client dashboard.
- A "How it works" dialog explains escrow, oracle readings, breach and settlement in plain language.

## Prerequisites

- Node.js 18 or newer (Node 20+ recommended)
- npm 9 or newer
- Git
- MetaMask browser extension
- A local chain (Ganache Desktop or `npx hardhat node`) or a testnet RPC endpoint

## Quick start (local)

```bash
# 1. Install dependencies for all packages
npm run setup

# 2. Start a local chain (choose one)
#    a) Ganache Desktop on http://127.0.0.1:7545 (chain id 1337), or
#    b) Hardhat node: npm run dev:contracts (http://127.0.0.1:8545, chain id 31337)

# 3. Configure and deploy contracts
cp contracts/.env.example contracts/.env
#    For Ganache Desktop set GANACHE_PRIVATE_KEY to an account key from Ganache.
npm run deploy:ganache        # or: npm --prefix contracts run deploy:localhost

# 4. Configure backend and frontend with the deployed address
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
#    backend/.env  -> SLA_FACTORY_ADDRESS=<factory address>, RPC_URL, CHAIN_ID, ORACLE_PRIVATE_KEY
#    frontend/.env -> VITE_CONTRACT_ADDRESS=<factory address>, VITE_CHAIN_ID, VITE_RPC_URL

# 5. Start the backend (API + WebSocket + oracle) and the frontend
npm run dev:backend
npm run dev:frontend
```

Open `http://localhost:3000` and connect MetaMask. See `QUICKSTART.md` for the detailed walkthrough.

## Configuration

### contracts/.env

| Variable | Purpose |
| --- | --- |
| `PRIVATE_KEY` | Deployer key for local networks (Hardhat account #0 by default) |
| `GANACHE_PRIVATE_KEY` | Ganache Desktop account key (optional, falls back to `PRIVATE_KEY`) |
| `GANACHE_RPC_URL` | Ganache RPC endpoint (default `http://127.0.0.1:7545`) |
| `SEPOLIA_RPC_URL`, `SEPOLIA_PRIVATE_KEY` | Sepolia testnet deployment |
| `AMOY_RPC_URL`, `AMOY_PRIVATE_KEY` | Polygon Amoy testnet deployment |
| `ETHERSCAN_API_KEY`, `POLYGONSCAN_API_KEY` | Contract verification (optional) |

### backend/.env

| Variable | Purpose |
| --- | --- |
| `RPC_URL`, `CHAIN_ID` | Chain the backend talks to |
| `ORACLE_PRIVATE_KEY` | Oracle signer. Must be the `SLAFactory` deployer (the contract arbitrator) |
| `SLA_FACTORY_ADDRESS` | Deployed `SLAFactory` address |
| `ORACLE_ENABLED` | Set to `false` to disable the oracle loop |
| `ORACLE_INTERVAL` | Metric submission interval in milliseconds (default 30000) |
| `DEADLINE_CHECK_INTERVAL` | Deadline check interval in milliseconds (default 60000) |
| `API_PORT` | REST/WebSocket port (default 3001) |
| `CORS_ORIGIN` | Allowed origin(s), comma separated, or `*` |
| `JWT_SECRET` | Secret used to sign login tokens; change for any shared deployment |
| `ADMIN_ADDRESSES` | Comma-separated wallet addresses that receive the admin role |

### frontend/.env

| Variable | Purpose |
| --- | --- |
| `VITE_CONTRACT_ADDRESS` | Deployed `SLAFactory` address |
| `VITE_CHAIN_ID` | Chain id the wallet must use (1337, 31337, 11155111, 80002) |
| `VITE_CHAIN_NAME` | Human-readable network name used when adding the network to MetaMask |
| `VITE_RPC_URL` | RPC URL used when adding the network to MetaMask |
| `VITE_BLOCK_EXPLORER_URL` | Optional block explorer URL |
| `VITE_API_BASE_URL` | Backend REST base URL |
| `VITE_WS_URL` | Backend WebSocket URL |

## Testnet deployment (free)

Two free testnets are preconfigured: **Sepolia** (Ethereum) and **Polygon Amoy**. Both provide free test
funds from public faucets.

### 1. Deploy the contracts

```bash
cd contracts
cp .env.example .env
# Set SEPOLIA_RPC_URL and SEPOLIA_PRIVATE_KEY (or AMOY_RPC_URL and AMOY_PRIVATE_KEY)
npm run deploy:sepolia        # or: npm run deploy:amoy
```

The deploy script prints the `SLAFactory` address and writes `contracts/deployments.json`.

Optional verification:

```bash
npx hardhat verify --network sepolia <SLA_FACTORY_ADDRESS>
```

### 2. Configure the backend

```env
RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
CHAIN_ID=11155111
ORACLE_PRIVATE_KEY=<deployer private key>
SLA_FACTORY_ADDRESS=<deployed factory address>
ORACLE_ENABLED=true
ORACLE_INTERVAL=60000
JWT_SECRET=<long random string>
ADMIN_ADDRESSES=<your admin wallet address>
CORS_ORIGIN=https://<your-frontend-domain>
```

The oracle signer must be the factory deployer, because the factory owner is set as the arbitrator of
every SLA and only the arbitrator can submit metrics or settle disputes.

### 3. Configure and host the frontend

```env
VITE_CONTRACT_ADDRESS=<deployed factory address>
VITE_CHAIN_ID=11155111
VITE_CHAIN_NAME=Sepolia
VITE_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
VITE_BLOCK_EXPLORER_URL=https://sepolia.etherscan.io
VITE_API_BASE_URL=https://<your-backend-domain>
VITE_WS_URL=wss://<your-backend-domain>
```

Build with `npm run build` in `frontend/` and deploy the `dist/` directory to any static host
(Vercel, Netlify, Cloudflare Pages, GitHub Pages). The backend can be deployed as a Docker container
(`backend/Dockerfile`) or directly to a Node host (Render, Railway, Fly.io). Set the same environment
variables on the host.

### 4. Verify the deployment

1. Open the frontend, connect MetaMask, and approve the network switch prompt.
2. Sign the login message.
3. Create an SLA with a second wallet as provider.
4. Accept the SLA from the provider wallet.
5. Watch the oracle submit metrics and settle the SLA.

## Testing

```bash
npm run test:contracts    # Hardhat contract tests (20 tests)
npm run test:backend      # Node test runner suites
npm run test              # Both
```

## Root scripts

| Script | Description |
| --- | --- |
| `npm run setup` | Install dependencies for root, contracts, backend and frontend |
| `npm run dev` | Run backend (API + oracle) and frontend concurrently |
| `npm run dev:backend` | Backend API, WebSocket server and oracle |
| `npm run dev:frontend` | Vite development server on port 3000 |
| `npm run dev:contracts` | Local Hardhat node on port 8545 |
| `npm run deploy:ganache` | Deploy contracts to Ganache Desktop |
| `npm run deploy:sepolia` | Deploy contracts to Sepolia |
| `npm run deploy:amoy` | Deploy contracts to Polygon Amoy |
| `npm run export:abi` | Copy compiled ABIs into the frontend |
| `npm run build` | Compile contracts, export ABIs and build the frontend |
| `npm run test` | Run contract and backend tests |
| `npm run screenshots` | Capture product screenshots into `docs/screenshots/` |

Continuous integration is defined in `.github/workflows/ci.yml` and runs the contract tests, backend
tests and frontend production build on every push and pull request.

## Security notes

- Never commit `.env` files or private keys. Use dedicated testnet keys with limited funds.
- The oracle signer is the contract arbitrator. Treat `ORACLE_PRIVATE_KEY` as a privileged key.
- Change `JWT_SECRET` and restrict `CORS_ORIGIN` for any deployment that is reachable from the internet.
- The backend sets security headers with Helmet, limits request bodies to 1 MB and rate-limits `/api`
  to 300 requests per minute per client.
- The backend stores data in a JSON file (`backend/data/db.json`). This is suitable for demos and
  testnets; use a managed database for production workloads.
- The oracle generates simulated metric values for demonstration. Replace
  `generateMetricValue` in `backend/src/oracle.js` with real data sources (see `backend/src/dataProvider.js`).
- Contracts are not audited. Do not deploy to mainnet without an independent security review.

## License

MIT. See `LICENSE`.


