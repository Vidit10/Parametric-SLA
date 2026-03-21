# Parametric SLA DApp - Development Instructions

This file provides workspace-specific guidance for development on the Parametric SLA DApp project.

## Project Overview

**Type**: Full-stack blockchain DApp (Monorepo)
**Components**:

- Frontend: React with Ethers.js
- Backend: Node.js Oracle service
- Contracts: Hardhat smart contracts (Solidity)

## Development Workflow

### 1. Setup

Run from project root:

```bash
npm run setup
```

This installs dependencies for all three components.

### 2. Local Development

Start in separate terminals:

**Terminal 1 - Smart Contracts (Hardhat Node)**

```bash
npm run dev:contracts
```

- Starts local blockchain on http://localhost:8545
- Listens for contract deployments and interactions

**Terminal 2 - Oracle Backend**

```bash
npm run dev:backend
```

- Monitors SLA contracts
- Fetches data periodically
- Submits metrics to contracts

**Terminal 3 - React Frontend**

```bash
npm run dev:frontend
```

- Starts dev server on http://localhost:3000
- Hot reloads on file changes

### 3. Building

```bash
npm run build          # Build all components
npm run build:frontend # Frontend only
npm run build:contracts # Smart contracts only
npm run build:backend # Backend only
```

### 4. Testing

```bash
npm run test # Run all tests
npm run test:contracts # Contract tests
npm run test:backend # Backend tests
```

## Architecture Notes

### Component Interactions

1. **Frontend** calls smart contract via Ethers.js
2. **Smart Contract** stores SLA state and validates metrics
3. **Oracle** fetches external data and calls contract's `updateMetric()`
4. **Events** emitted by contract are listened to by Frontend for UI updates

### State Management Flow

```
User Action (UI) → Frontend (React)
                   ↓
        Smart Contract (Solidity)
                   ↓
        Oracle (Node.js)
                   ↓
        Fetch Data (API/Sensor)
                   ↓
        Update Contract
                   ↓
        Emit Event
                   ↓
        Frontend receives event → Update UI
```

## Smart Contract Architecture

**Key Files**:

- `contracts/SLAContract.sol` - Main SLA logic
- `contracts/SLAFactory.sol` - Creates new SLA contracts
- `scripts/deploy.js` - Deployment script

**State Machine**:

```
CREATED → FUNDED → ACTIVE → BREACHED/SUCCESS
```

**Important Functions**:

- `createSLA(...)` - Initialize SLA
- `depositClientFunds()` - Client deposits escrow
- `depositProviderStake()` - Provider deposits stake
- `updateMetric(value)` - Oracle submits data
- `evaluateCondition()` - Check threshold violation
- `settleSLA()` - Distribute funds

## Frontend Architecture

**Key Folders**:

- `frontend/src/pages/` - Page components
- `frontend/src/components/` - Reusable components
- `frontend/src/services/` - Ethers.js contract interface
- `frontend/src/contracts/abi/` - Contract ABIs

**Key Components**:

- `SLADashboard` - Main dashboard view
- `SLAForm` - SLA creation form
- `ProviderAccept` - Provider acceptance interface
- `EventListener` - Contract event monitoring

## Backend Oracle Architecture

**Key Modules**:

- `backend/src/oracle.js` - Main monitoring loop
- `backend/src/dataProvider.js` - Fetch external data
- `backend/src/contractInteraction.js` - Contract calls

**Key Functions**:

- `startMonitoring()` - Begin monitoring SLAs
- `fetchMetric()` - Get data from API
- `submitToContract()` - Call contract's updateMetric()

## Environment Configuration

Copy `.env.example` to `.env` and fill in values:

**Required for local development**:

```
RPC_URL=http://localhost:8545
PRIVATE_KEY=hardhat_test_account_key
```

**After contract deployment**:

```
SLA_FACTORY_ADDRESS=deployed_address
```

## Common Commands

```bash
# Full setup (first time)
npm run setup

# Development (all services)
npm run dev

# Deploy contracts locally
cd contracts && npx hardhat run scripts/deploy.js --network localhost

# Reset Hardhat node
npm run dev:contracts (Ctrl+C then restart)

# Check code formatting
npm run format

# Lint code
npm run lint
```

## Debugging

### Smart Contracts

- Use Hardhat's debugging: `npx hardhat test --grep "test_name"`
- Add console.log in contracts: `import "hardhat/console.sol"`

### Oracle

- Set environment: `DEBUG=*`
- Check logs in `backend/logs/`

### Frontend

- Open browser DevTools (F12)
- Check React DevTools or Redux DevTools

## Key Deployment Steps

1. Deploy contracts: `npm run build:contracts`
2. Get contract addresses from deployment
3. Add addresses to `.env` files
4. Start Oracle (will monitor contracts)
5. Start Frontend (can create and manage SLAs)

## Important Notes

- Always use test accounts from Hardhat (never use real private keys)
- Oracle requires contract addresses in `.env`
- Frontend needs contract ABIs in `src/contracts/abi/`
- Events are critical for Frontend-Contract sync

## Troubleshooting

**"Contract not found" error in Oracle**:

- Ensure `SLA_FACTORY_ADDRESS` is set in `.env`
- Contract must be deployed before Oracle starts
- Check RPC_URL is correct

**Frontend can't connect to contract**:

- Verify `REACT_APP_CONTRACT_ADDRESS` is correct
- Check RPC_URL matches Hardhat node
- Reload page to reset Web3 connection

**Oracle not updating metrics**:

- Check Oracle is running (Terminal 2)
- Verify Oracle account has funds (for gas)
- Check contract is in ACTIVE state

## References

- Hardhat: https://hardhat.org/
- Ethers.js: https://docs.ethers.org/
- React: https://react.dev/
- Solidity: https://docs.soliditylang.org/
