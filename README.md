# Parametric SLA DApp

A full-stack decentralized application (DApp) for managing Parametric Service Level Agreements (SLAs) on the blockchain. This project combines smart contracts, React frontend, and Oracle integration for automated SLA monitoring and enforcement.

## 📋 Project Overview

The Parametric SLA DApp enables:

- **Smart Contracts**: Solidity-based SLA contracts deployed on Hardhat/Ganache
- **Frontend**: React application for creating and monitoring SLAs
- **Oracle**: Node.js script that fetches external data and updates the smart contract
- **Escrow Management**: Automated payment and penalty distribution
- **State Machine**: Clear SLA states (CREATED → FUNDED → ACTIVE → BREACHED/SUCCESS)

## 🏗️ Project Structure

```
parametric-sla-dapp/
├── frontend/              # React DApp UI
├── backend/              # Node.js Oracle service
├── contracts/            # Smart contracts & Hardhat environment
├── .github/              # GitHub-specific files
├── package.json          # Root package configuration
└── README.md            # This file
```

## 🚀 Quick Start

### Prerequisites

- Node.js v16+
- npm or yarn
- Git
- MetaMask browser extension

### Installation

1. **Clone the repository**

   ```bash
   cd ~/Documents/GitHub/Parametric-SLA
   ```

2. **Install all dependencies**

   ```bash
   npm run setup
   ```

   This command will install dependencies for all three folders (frontend, backend, contracts).

### Development Setup (Complete Guide)

#### Step 1: Deploy Smart Contracts

```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

This will:
- Compile smart contracts
- Deploy SLAFactory contract
- Output the contract address (save this!)
- Create `deployments.json` with deployment info

**Example output:**
```
✅ SLAFactory deployed to: 0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
```

#### Step 2: Configure Frontend Environment

Create `frontend/.env`:

```bash
cd frontend
cat > .env << EOF
VITE_CONTRACT_ADDRESS=0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
VITE_RPC_URL=http://127.0.0.1:8545
EOF
```

Replace the contract address with the one from Step 1.

#### Step 3: Start Three Services (in separate terminals)

**Terminal 1: Smart Contract Node**

```bash
npm run dev:contracts
```

Starts a local Hardhat blockchain node on `http://localhost:8545`.

Expected output:
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/
```

**Terminal 2: Oracle Backend**

```bash
npm run dev:backend
```

Starts the Node.js Oracle service that monitors and updates SLAs on port `3001`.

**Terminal 3: React Frontend**

```bash
npm run dev:frontend
```

Starts the React development server on `http://localhost:3000`.

#### Step 4: Connect MetaMask

1. Open MetaMask in your browser
2. **Add custom network**:
   - Network Name: `LocalHost Hardhat`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`
3. **Import test accounts** into MetaMask:
   - From Terminal 1 output, copy Account #0 private key
   - In MetaMask: Account → Import Account → Paste private key
   - Repeat for Account #1 (for Provider role)

#### Step 5: Use the Application

1. Go to `http://localhost:3000`
2. Connect MetaMask wallet
3. Create an SLA:
   - Fill in SLA details (metric, threshold, duration)
   - Enter financial terms (payment, stake)
   - **Important**: Enter provider's wallet address (Account #1)
   - Review and submit (MetaMask will prompt for confirmation)
4. Switch to provider account in MetaMask and accept the SLA

### Production Build

```bash
npm run build
```

Builds all three components (contracts, frontend, backend).

## 🔧 Troubleshooting

### Issue: Contract compilation fails with "You are not inside a Hardhat project"

**Solution**: The `hardhat.config.js` file exists and is properly configured. No action needed.

### Issue: "VITE_CONTRACT_ADDRESS is not defined"

**Solution**: Create `frontend/.env` file with the contract address from deployment.

### Issue: MetaMask shows "Review Alert" instead of transaction details

**Solution**:
- Ensure you've entered a valid Ethereum address for the provider
- Check that the contract address in `.env` matches the deployed address
- Restart the frontend after updating `.env`

### Issue: Port 8545 already in use

**Solution**: Change the port in `hardhat.config.js` or stop the existing process:
```bash
lsof -i :8545
kill -9 <PID>
```

## 📁 Folder Details

### `/frontend`

React-based DApp interface with:

- SLA creation form (3-step wizard)
- Provider acceptance interface
- Real-time SLA status monitoring
- Event listeners for contract updates
- Dashboard with payment/penalty info
- MetaMask wallet integration

**Key Files:**

- `src/pages/CreateSLA.jsx` - SLA creation form with provider address input
- `src/services/contractService.js` - Ethers.js contract interaction
- `src/pages/Dashboard.jsx` - Main dashboard
- `.env` - Configuration (contract address, RPC URL)
- `src/services/contractService.js` - Ethers.js integration
- `src/contracts/abi/` - Smart contract ABIs

### `/backend`

Node.js Oracle service with:

- Data fetching from external APIs or sensors
- Smart contract interaction via Ethers.js
- Metric validation and submission
- Scheduled monitoring and updates
- Event logging and error handling

**Key Files:**

- `src/oracle.js` - Main Oracle service
- `src/dataProvider.js` - External data fetching
- `src/contractInteraction.js` - Contract calls
- `config/oracle.config.js` - Configuration

### `/contracts`

Hardhat smart contract environment with:

- SLA contract core logic
- SLA Factory for creating new SLAs
- Escrow and payment handling
- State management
- Event emissions

**Key Files:**

- `contracts/SLAContract.sol` - Main SLA contract
- `contracts/SLAFactory.sol` - Factory pattern for SLA creation
- `scripts/deploy.js` - Deployment script
- `test/` - Contract tests

## 🔷 System Architecture

### Data Flow

```
Frontend UI
    ↓ (Create SLA)
Smart Contract (Blockchain)
    ↓ (Active SLA)
Oracle Service
    ↓ (Fetch Data & Update)
Smart Contract (Evaluate)
    ↓ (Emit Events)
Frontend (Listen & Update)
```

### State Machine

```
CREATED → FUNDED → ACTIVE → {BREACHED | SUCCESS}
```

### Key Components

| Component      | Role                        | Technology         |
| -------------- | --------------------------- | ------------------ |
| Frontend       | User interface & monitoring | React, Ethers.js   |
| Smart Contract | Core SLA logic & escrow     | Solidity, Hardhat  |
| Oracle         | Data fetching & updates     | Node.js, Ethers.js |

## Configuration

### Environment Variables

Create `.env` files in each folder:

**Root & Backend (`.env`)**

```
RPC_URL=http://localhost:8545
PRIVATE_KEY=your_private_key_here
ORACLE_ADDRESS=your_address
```

**Frontend (`.env.local`)**

```
REACT_APP_CONTRACT_ADDRESS=deployed_contract_address
REACT_APP_RPC_URL=http://localhost:8545
```

## Testing

### Test Smart Contracts

```bash
npm run test:contracts
```

### Test Backend Oracle

```bash
npm run test:backend
```

### Test Everything

```bash
npm run test
```

## Key Functions

### Smart Contract Functions

- `createSLA(...)` - Initialize a new SLA
- `depositClientFunds()` - Client deposits escrow
- `depositProviderStake()` - Provider stakes collateral
- `updateMetric(value)` - Oracle updates metric (called periodically)
- `evaluateCondition()` - Check if threshold violated
- `settleSLA()` - Finalize and distribute funds

### Oracle Functions

- `monitorSLA()` - Main monitoring loop
- `fetchMetric()` - Get data from API/sensor
- `submitMetricToContract()` - Send data to contract
- `handleSLABreach()` - Handle violation events

### Frontend Functions

- `createNewSLA()` - Submit SLA form
- `acceptSLA()` - Provider accepts SLA
- `listenToEvents()` - Watch contract events
- `updateDashboard()` - Real-time UI updates

## Diagram References

- **Swimlane Diagram**: Shows interactions between User, Frontend, Smart Contract, and Oracle
- **State Machine Diagram**: SLA state transitions
- **Sequence Diagram**: Data flow and timing
- **Activity Diagram**: Process flow with decision points

## Development Workflow

1. **Smart Contracts First**: Deploy and test contracts locally
2. **Backend Oracle**: Develop and test data fetching logic
3. **Frontend UI**: Build UI and integrate with contracts via Ethers.js
4. **Integration Testing**: Test end-to-end flows

## Additional Resources

- [Hardhat Documentation](https://hardhat.org/docs)
- [Ethers.js Documentation](https://docs.ethers.org/)
- [React Documentation](https://react.dev/)
- [Solidity Documentation](https://docs.soliditylang.org/)