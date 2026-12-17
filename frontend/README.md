# Frontend

React single-page application for the Parametric SLA DApp, built with Vite, Material UI, ethers.js v6
and Zustand.

## Features

- Wallet-only authentication: connect MetaMask, switch to the configured network, sign a single-use
  message and receive a JWT from the backend.
- Role-based navigation for clients, providers and administrators.
- Three-step SLA creation wizard with client-side validation.
- Provider dashboard for reviewing and accepting or declining offers.
- Real-time metrics view with WebSocket updates.
- Settlement overview with on-chain evaluation.
- Admin views: dashboard, analytics, participants and contract controller.
- System diagnostics page.

## Running

```bash
npm install
cp .env.example .env
npm run dev       # http://localhost:3000
npm run build     # production build in dist/
npm run preview   # preview the production build
```

## Environment variables

| Variable | Description |
| --- | --- |
| `VITE_CONTRACT_ADDRESS` | Deployed `SLAFactory` address |
| `VITE_CHAIN_ID` | Chain id the wallet must use |
| `VITE_CHAIN_NAME` | Network name used when adding the network to MetaMask |
| `VITE_RPC_URL` | RPC URL used when adding the network to MetaMask |
| `VITE_BLOCK_EXPLORER_URL` | Optional block explorer URL |
| `VITE_API_BASE_URL` | Backend REST base URL |
| `VITE_WS_URL` | Backend WebSocket URL |

## Structure

```
src/
├── pages/          Route-level components (Login, dashboards, SLA views, admin)
├── components/     Navbar and ProtectedRoute
├── services/       apiService (REST), contractService (ethers.js), walletService (MetaMask)
├── hooks/          useWebSocket
├── store/          authStore (Zustand with persistence)
├── contracts/      Generated ABIs (SLAContract.abi.json, SLAFactory.abi.json) and abi.js
└── utils/          Formatting and status helpers
```

## Contract ABIs

The ABIs in `src/contracts/*.abi.json` are generated from the compiled Hardhat artifacts. After changing
a contract, run:

```bash
npm run export:abi --prefix ../contracts
```

or `npm run export:abi` from the repository root.

## Deployment

1. Set the production values in `frontend/.env`.
2. Run `npm run build`.
3. Deploy the `dist/` directory to a static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages).
4. Set `CORS_ORIGIN` on the backend to the frontend origin.
