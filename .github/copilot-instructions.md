# Development Instructions

Workspace guidance for the Parametric SLA DApp.

## Project overview

Full-stack monorepo:

- `contracts/` - Solidity 0.8.20 contracts with Hardhat (SLAContract, SLAFactory)
- `backend/` - Node.js (ESM) Express API, WebSocket server and oracle
- `frontend/` - React 18 + Vite + Material UI + ethers.js v6

## Commands

Run from the repository root:

```bash
npm run setup             # install dependencies for all packages
npm run dev:contracts     # local Hardhat node (port 8545)
npm run deploy:ganache    # deploy to Ganache Desktop (port 7545)
npm run dev:backend       # API + WebSocket + oracle (port 3001)
npm run dev:frontend      # Vite dev server (port 3000)
npm run test              # contract and backend tests
npm run build             # compile contracts, export ABIs, build frontend
```

## Architecture notes

- The `SLAFactory` owner is the arbitrator of every SLA it deploys. The backend oracle signer
  (`ORACLE_PRIVATE_KEY`) must be that account.
- Only the arbitrator can call `updateMetric`, `resolveDispute` and `adminSettle`.
  `checkBreach` and `checkDeadline` are permissionless but only succeed when their conditions are met.
- A metric reading passes when it is greater than or equal to the SLA threshold. Three consecutive
  failing readings settle in favour of the client.
- The frontend ABIs are generated from Hardhat artifacts. After editing a contract, run
  `npm run export:abi` (or `npm run build:contracts`).
- Backend data is stored in `backend/data/db.json`. Tests override the path with `DB_FILE_PATH`.
- Environment variables are loaded through `dotenv`; `server.js` and `index.js` import `dotenv/config`
  first so modules that read `process.env` at load time see the values.

## Conventions

- Backend uses ESM (`"type": "module"`) and the shared helpers in `src/blockchain.js`.
- Frontend uses functional components and hooks; API calls go through `services/apiService.js` and
  on-chain calls through `services/contractService.js`.
- Keep documentation free of emojis and keep README files in sync with the code.

## Frontend UI conventions

- Design tokens live in `frontend/src/theme.js` (`tokens` export) and are documented in `DESIGN.md`.
  Product context is in `PRODUCT.md`.
- Use the shared components in `frontend/src/components/`: `AppShell`, `PageHeader`, `StatCard`,
  `StatusChip`, `LifecycleStepper`, `EmptyState`, `ErrorState`, `LoadingState`, `OnboardingChecklist`,
  `HowItWorksDialog`.
- Status is always rendered with `StatusChip` (dot plus label), never color alone.
- Addresses and hashes use the `mono` class (IBM Plex Mono); long addresses are truncated in tables.
- Pages use `Container` with `maxWidth="lg"` and `PageHeader` for the title, description and actions.
- Loading uses skeleton components, empty states explain the next action, errors offer a retry.
- Routes are lazy-loaded in `frontend/src/App.jsx`; keep new pages lazy as well.
- Screenshots are generated with `npm run screenshots` (`scripts/screenshots.mjs`) after `npm run build`.
- CI (`.github/workflows/ci.yml`) runs contract tests, backend tests and the frontend build.
