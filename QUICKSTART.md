# Quick Start Guide

This guide walks through running the Parametric SLA DApp locally from a clean checkout.

## 1. Prerequisites

- Node.js 18 or newer and npm 9 or newer
- Git
- MetaMask browser extension
- A local chain: Ganache Desktop (recommended for the UI) or `npx hardhat node`

## 2. Install dependencies

From the repository root:

```bash
npm run setup
```

This installs dependencies for the root, `contracts/`, `backend/` and `frontend/`.

## 3. Start a local chain

Option A - Ganache Desktop:

- Start Ganache Desktop with RPC `http://127.0.0.1:7545` and chain id `1337`.
- Copy one account private key from the Ganache account list.

Option B - Hardhat node:

```bash
npm run dev:contracts
```

This starts a node on `http://127.0.0.1:8545` with chain id `31337`.

## 4. Deploy the contracts

```bash
cd contracts
cp .env.example .env
```

Edit `contracts/.env`:

- For Ganache: set `GANACHE_PRIVATE_KEY` to the key copied from Ganache.
- For Hardhat node: the default `PRIVATE_KEY` (Hardhat account #0) works as-is.

Deploy:

```bash
npm run deploy:ganache      # Ganache Desktop
# or
npm run deploy:localhost    # Hardhat node
```

The output prints the `SLAFactory` address. Copy it for the next step.

## 5. Configure the backend

```bash
cd ../backend
cp .env.example .env
```

Edit `backend/.env`:

```env
RPC_URL=http://127.0.0.1:7545          # or http://127.0.0.1:8545 for Hardhat node
CHAIN_ID=1337                          # or 31337
ORACLE_PRIVATE_KEY=<deployer private key>
SLA_FACTORY_ADDRESS=<deployed factory address>
ORACLE_ENABLED=true
JWT_SECRET=<any long random string>
ADMIN_ADDRESSES=<your admin wallet address>
```

The oracle signer must be the account that deployed `SLAFactory`, because that account is the
arbitrator of every SLA and only the arbitrator can submit metrics or settle disputes.

## 6. Configure the frontend

```bash
cd ../frontend
cp .env.example .env
```

Edit `frontend/.env`:

```env
VITE_CONTRACT_ADDRESS=<deployed factory address>
VITE_CHAIN_ID=1337                     # or 31337
VITE_CHAIN_NAME=Local Ganache
VITE_RPC_URL=http://127.0.0.1:7545
VITE_API_BASE_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

## 7. Start the services

From the repository root, in two terminals:

```bash
# Terminal 1 - backend API, WebSocket server and oracle
npm run dev:backend

# Terminal 2 - frontend
npm run dev:frontend
```

Open `http://localhost:3000`.

## 8. Configure MetaMask

1. Add the local network (MetaMask usually prompts automatically when you connect):
   - Network name: `Local Ganache` (or `Hardhat Localhost`)
   - RPC URL: `http://127.0.0.1:7545` (or `http://127.0.0.1:8545`)
   - Chain id: `1337` (or `31337`)
   - Currency symbol: `ETH`
2. Import at least two accounts: one as the client, one as the provider.

## 9. Walk through the full flow

1. Connect the client wallet and sign the login message.
2. Open **Create SLA**, enter the metric, threshold (whole number), duration in days, payment, provider
   stake and the provider wallet address.
3. Confirm the transaction. The client payment is deposited into escrow automatically.
4. Switch to the provider wallet, open **My SLAs** and click **Accept & Stake**.
5. The SLA becomes `ACTIVE`. The oracle submits metric readings every `ORACLE_INTERVAL` milliseconds.
6. Open **Metrics** to watch readings arrive in real time.
7. Settlement happens automatically after three consecutive readings below the threshold, or when the
   SLA period ends. It can also be triggered from the **Settlement** page.

## 10. Verify the setup

- Backend health: `http://localhost:3001/health`
- In-app diagnostics: sidebar -> **System diagnostics**

## 11. Regenerate screenshots (optional)

The README screenshots are captured from the production build with a mocked wallet and API:

```bash
npm run build
npm run screenshots
```

Output is written to `docs/screenshots/`. The script uses the locally installed Google Chrome; set
`CHROME_PATH` if Chrome is installed elsewhere.

## Common issues

| Symptom | Resolution |
| --- | --- |
| `VITE_CONTRACT_ADDRESS is not defined` | Create `frontend/.env` and restart the dev server |
| `No contract found at <address>` | Redeploy the contracts and update `VITE_CONTRACT_ADDRESS` |
| `Only arbitrator can call this` | The backend `ORACLE_PRIVATE_KEY` is not the factory deployer |
| `SLA is not active` | The provider has not funded the stake yet |
| Wallet on wrong network | The app prompts MetaMask to switch; approve the request |
| Port 3000 in use | Stop the other process or run `npm run dev -- --port 3002` in `frontend/` |

## Optional: ESP32 sensor integration

Devices can submit readings through the backend:

1. Register a device (requires a logged-in SLA party):
   `POST /api/esp32/register` with `{ "device_id", "device_name", "sla_address", "location" }` and a
   `Bearer` token. The response contains an `api_key`.
2. Submit readings with the `X-API-Key` header:
   `POST /api/esp32/data` with `{ "sensor_type": "temperature", "value": 23.5, "unit": "C" }`.
3. Check device status: `GET /api/esp32/status/:deviceId`.

Readings are stored in the database and evaluated against the SLA threshold (a reading passes when it is
greater than or equal to the threshold).
