# Parametric SLA DApp - Quick Start Guide

Welcome! This is a complete full-stack DApp for managing Parametric Service Level Agreements on blockchain.

## Project Structure

```
parametric-sla-dapp/
├── frontend/              # React UI (http://localhost:3000)
├── backend/               # Node.js Oracle (metrics updater)
├── contracts/             # Hardhat smart contracts
├── .github/               # GitHub-specific files
└── package.json          # Root configuration
```

## Prerequisites

- **Node.js** v16+ and npm
- **MetaMask** or similar Web3 wallet browser extension (for testing)
- **Git** (optional, for version control)

## Installation (One Command)

From the project root directory:

```bash
npm run setup
```

This installs all dependencies for frontend, backend, and contracts.

## Running the Full Stack (3 Terminals)

### Terminal 1: Smart Contract Blockchain Node

```bash
npm run dev:contracts
```

- Starts Hardhat local blockchain on `http://localhost:8545`
- Pre-configured with test accounts
- Wait for the output to show it's listening

### Terminal 2: Oracle Backend Service

```bash
npm run dev:backend
```

- Monitors smart contracts for active SLAs
- Fetches metric data (uptime, temperature, etc.)
- Submits updates to contracts every 30 seconds
- Logs are written to `backend/logs/`

### Terminal 3: React Frontend Application

```bash
npm run dev:frontend
```

- Starts React dev server on `http://localhost:3000`
- Connect MetaMask to `http://localhost:8545` (Hardhat network)
- Create and monitor SLAs through the UI

## Smart Contract Deployment

After starting Terminal 1 (blockchain node), deploy contracts:

```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

This will:

1. Deploy SLAFactory and SLAContract
2. Print contract addresses
3. Save deployment info to `deployments.json`

**Important:** Copy the `SLA_FACTORY_ADDRESS` and paste it into:

- Root `.env` file
- `frontend/.env.local`

## First Time Setup Checklist

- [ ] Run `npm run setup`
- [ ] Start all 3 terminals (contracts, backend, frontend)
- [ ] Wait 10 seconds for contracts to deploy
- [ ] Copy contract addresses to `.env` files
- [ ] Open `http://localhost:3000` in browser
- [ ] Connect MetaMask to Hardhat network
- [ ] Create your first SLA
- [ ] Monitor it in the dashboard

## Key Features to Test

### 1. Create SLA

- Go to Dashboard
- Click "Create New SLA"
- Fill in: metric type, threshold, duration, payment amount
- Submit

### 2. Fund SLA (As Client)

- The smart contract requires client deposit
- Backend automatically queries for unfunded SLAs
- Submit through the contract interaction

### 3. Oracle Monitoring

- Check `backend/logs/oracle.log` for monitoring messages
- Oracle fetches metrics and submits to contract every 30 seconds
- Events are logged in real-time

### 4. Watch Events

- Frontend listens for contract events in real-time
- Uses Ethers.js with WebSocket for live updates
- Dashboard updates automatically

## Environment Configuration

### Root `.env`

```
RPC_URL=http://localhost:8545
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb476c6b8d6c1986ffa72c7e8cc8d
ORACLE_PRIVATE_KEY=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
SLA_FACTORY_ADDRESS=0x...  (copy from deployment)
ORACLE_ENABLED=true
ORACLE_INTERVAL=30000
```

### Frontend `.env.local`

```
REACT_APP_CONTRACT_ADDRESS=0x...  (same as SLA_FACTORY_ADDRESS)
REACT_APP_RPC_URL=http://localhost:8545
```

## Common Commands

```bash
# Install all dependencies
npm run setup

# Start all services (need 3 terminals)
npm run dev:contracts
npm run dev:backend
npm run dev:frontend

# Build for production
npm run build

# Run tests
npm run test
npm run test:contracts
npm run test:backend

# Format code
npm run format

# Lint code
npm run lint
```

## Troubleshooting

### MetaMask Connection Issues

- Add Hardhat network: `http://localhost:8545` (Chain ID: 1337)
- Switch to Hardhat network in MetaMask
- Reload the page

### "Contract not found" Error in Oracle

- Deployed contracts successfully
- Copy `SLA_FACTORY_ADDRESS` to `.env`
- Restart backend: `npm run dev:backend`

### Frontend Can't Connect

- Verify `REACT_APP_CONTRACT_ADDRESS` is set correctly
- Check RPC_URL matches `http://localhost:8545`
- Clear browser cache and reload

### Transaction Failures

- Ensure Oracle account has ETH for gas fees
- Run in Hardhat node (has unlimited test ETH)
- Check contract is in ACTIVE state

## Key Configuration Files

| File                              | Purpose                            |
| --------------------------------- | ---------------------------------- |
| `.env.example`                    | Template for environment variables |
| `.github/copilot-instructions.md` | Setup and development guide        |
| `package.json`                    | Root dependencies and scripts      |
| `contracts/hardhat.config.js`     | Hardhat blockchain config          |
| `frontend/vite.config.js`         | Vite build config                  |
| `backend/config/oracle.config.js` | Oracle settings                    |

## Architecture Overview

```
User (Frontend)
    ↓ (Create SLA)
    ↓
Smart Contract (Blockchain)
    ↓
Oracle Backend (Node.js)
    ↓ (Fetch Data)
    ↓
External APIs / Sensors
    ↓
Oracle Submit Metric
    ↓
Smart Contract Update
    ↓ (Emit Event)
    ↓
Frontend Listen & Update
```

## Security Notes

⚠️ **Development Only**

- Uses test private keys (NEVER use in production)
- Hardhat node doesn't persist data
- No authentication/authorization
- Contracts are examples, not audited

## Next Steps

1. **Understand Smart Contracts**: Read `contracts/contracts/SLAContract.sol`
2. **Study Oracle Logic**: Review `backend/src/oracle.js`
3. **Explore Frontend**: Check `frontend/src/pages/Dashboard.jsx`
4. **Run Tests**: Execute `npm run test`
5. **Deploy to Testnet**: Use Sepolia or Goerli (requires gas)

## Resources

- [Hardhat Documentation](https://hardhat.org/)
- [Ethers.js Docs](https://docs.ethers.org/)
- [Solidity Docs](https://docs.soliditylang.org/)
- [React Docs](https://react.dev/)

## Support

Check logs in:

- **Frontend**: Browser DevTools (F12)
- **Backend**: `backend/logs/oracle.log`
- **Contracts**: Hardhat console output in Terminal 1

## License

MIT
