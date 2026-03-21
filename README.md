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

### Installation

1. **Clone the repository**

   ```bash
   cd c:\Users\vidit\OneDrive\Documents\GitHub\Parametric-SLA
   ```

2. **Install all dependencies**

   ```bash
   npm run setup
   ```

   This command will install dependencies for all three folders (frontend, backend, contracts).

### Development

#### Terminal 1: Smart Contract Node

```bash
npm run dev:contracts
```

Starts a local Hardhat blockchain node on `http://localhost:8545`.

#### Terminal 2: Oracle Backend

```bash
npm run dev:backend
```

Starts the Node.js Oracle service that monitors and updates SLAs.

#### Terminal 3: React Frontend

```bash
npm run dev:frontend
```

Starts the React development server on `http://localhost:3000`.

### Production Build

```bash
npm run build
```

Builds all three components (contracts, frontend, backend).

## 📁 Folder Details

### `/frontend`

React-based DApp interface with:

- SLA creation form
- Provider acceptance interface
- Real-time SLA status monitoring
- Event listeners for contract updates
- Dashboard with payment/penalty info

**Key Files:**

- `src/pages/SLADashboard.jsx` - Main dashboard
- `src/components/SLAForm.jsx` - SLA creation form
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

## ⚙️ Configuration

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

## 🧪 Testing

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

## 📊 Key Functions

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

## 📝 Diagram References

- **Swimlane Diagram**: Shows interactions between User, Frontend, Smart Contract, and Oracle
- **State Machine Diagram**: SLA state transitions
- **Sequence Diagram**: Data flow and timing
- **Activity Diagram**: Process flow with decision points

## 🛠️ Development Workflow

1. **Smart Contracts First**: Deploy and test contracts locally
2. **Backend Oracle**: Develop and test data fetching logic
3. **Frontend UI**: Build UI and integrate with contracts via Ethers.js
4. **Integration Testing**: Test end-to-end flows

## 📚 Additional Resources

- [Hardhat Documentation](https://hardhat.org/docs)
- [Ethers.js Documentation](https://docs.ethers.org/)
- [React Documentation](https://react.dev/)
- [Solidity Documentation](https://docs.soliditylang.org/)

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Run tests: `npm run test`
4. Run formatter: `npm run format`
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details
