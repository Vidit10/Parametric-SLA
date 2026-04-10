# Parametric SLA DApp

> **Blockchain-based Service Level Agreements with Smart Contracts, Real-time Monitoring, and Automated Settlement**

A full-stack decentralized application (DApp) for managing parametric SLAs on the blockchain. Combines smart contracts, React frontend, Node.js oracle backend, and IoT integration for trustless SLA enforcement.

---

## 🎯 What This Does

This system automates SLA management by:

1. **Smart Contract Enforcement** - SLA terms encoded as Solidity smart contracts
2. **Real-time Metrics** - Oracle collects data from APIs, IoT devices (ESP32), or sensors
3. **Automatic Breach Detection** - Contracts compare metrics against thresholds
4. **Instant Settlement** - Funds distributed automatically on breach/success
5. **Complete Transparency** - All transactions and metrics visible on-chain
6. **Real-time UI Updates** - WebSocket broadcasts changes to connected clients

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────┐
│         React Frontend (Port 3000)          │
│  • MetaMask wallet authentication           │
│  • Create SLAs, Accept/Decline              │
│  • Real-time metrics & status               │
│  • SLA history & event logs                 │
└──────────────┬──────────────────────────────┘
               │ (Bearer JWT Token)
┌──────────────┴──────────────────────────────┐
│      Express Backend (Port 3001)            │
│  • REST API for metrics & SLAs              │
│  • Wallet signature verification            │
│  • JSON file database (backend/data/)      │
│  • Role inference from SLA participation   │
│  • WebSocket server for real-time          │
└──────────────┬──────────────────────────────┘
               │
┌──────────────┴──────────────────────────────┐
│   Ethereum Blockchain (Hardhat Local)      │
│  • SLAContract - manages individual SLAs   │
│  • SLAFactory - creates new contracts      │
│  • Events trigger Oracle actions           │
└─────────────────────────────────────────────┘
               │
┌──────────────┴──────────────────────────────┐
│         External Data Sources               │
│  • APIs (uptime, latency, etc)             │
│  • ESP32 sensors (temperature, etc)        │
│  • Any HTTP endpoint                       │
└─────────────────────────────────────────────┘
```

### Database

- **Development**: JSON file-backed persistence (`backend/data/db.json`)
- **Production**: PostgreSQL support (configurable via environment)
- **Features**: Full CRUD operations, atomic writes, auto-increment IDs

### Authentication

- **Wallet Login**: MetaMask signature verification via `ethers.verifyMessage()`
- **JWT Tokens**: Stateless authentication with Bearer tokens
- **Role Inference**: Automatically determined from blockchain SLA participation
  - **customer** - wallet is SLA client
  - **company** - wallet is SLA provider  
  - **company-customer** - wallet is both client and provider
  - **administrator** - wallet in `ADMIN_ADDRESSES` environment list

---

## 📦 Project Structure

```
Parametric-SLA/
├── frontend/                 # React DApp UI
│   ├── src/pages/           # Main pages (Login, Dashboard, CreateSLA)
│   ├── src/components/      # Reusable components
│   ├── src/services/        # Ethers.js integration
│   ├── src/hooks/           # WebSocket hook
│   └── src/store/           # Zustand state management
│
├── backend/                  # Node.js Oracle service
│   ├── src/routes/          # API endpoints
│   ├── src/middleware/      # Auth, error handling
│   ├── src/websocket.js     # Real-time updates
│   ├── src/oracle.js        # Metric collection logic
│   └── config/              # Configuration
│
├── contracts/               # Smart contracts
│   ├── contracts/           # Solidity contracts
│   │   ├── SLAContract.sol     # Main SLA logic
│   │   └── SLAFactory.sol      # Factory pattern
│   ├── scripts/deploy.js    # Deployment script
│   └── test/               # Contract tests
│
├── submissionResources/    # Submission materials (LaTeX, diagrams)
└── package.json           # Root workspace config
```

---

## 🚀 Getting Started

### First Time Setup?

See **QUICKSTART.md** for complete step-by-step setup from scratch.

### Quick Start (If Already Setup)

```bash
# 1) Start Ganache Desktop manually (outside this repo)
#    RPC: http://127.0.0.1:7545
#    Chain ID: 1337 (or what Ganache shows)

# 2) Deploy contracts to Ganache via Hardhat
cd contracts
npm run deploy:ganache

# 3) Start Backend
npm run dev:backend

# 4) Start Frontend
npm run dev:frontend

# Then open http://localhost:3000
```

---

## 💰 Escrow & Settlement (Final Behavior)

- **Source of payout:** Settlement payouts are executed from the SLA contract escrow, not from admin/deployer wallet balance.
- **Client funding:** When a client creates an SLA, client payment is immediately deposited into the SLA contract escrow.
- **Provider funding:** Provider stake is deposited when provider accepts/funds the SLA.
- **Admin settlement:** Admin endpoints trigger on-chain settlement logic only (`checkBreach`, `checkDeadline`, `adminSettle`, or dispute resolution where valid).
- **No external wallet fallback:** There is no direct signer-funded payout fallback in final submission behavior.

If settlement fails, it means contract preconditions were not met or signer/arbitrator setup is incorrect.

---

## ⚠️ Troubleshooting: Contract Not Found Error

If you see **"SLA address could not be extracted from transaction logs"** when creating an SLA:

### Root Cause
The contract address in `frontend/.env` is from a previous Ganache workspace/session. If chain state changed, old addresses are invalid.

### Quick Fix (2 Minutes)

**Step 1:** Ensure Ganache Desktop is running, then redeploy contracts
```bash
# In terminal:
cd contracts
npm run deploy:ganache
```

**Step 2:** Copy the new contract address from deployment output, then:
```bash
# Edit frontend/.env
# Update this line with the new address from Step 1:
VITE_CONTRACT_ADDRESS=0x...
```

**Step 3:** Reload browser
- Press **F5** or **Ctrl+Shift+R** (hard refresh)

**Step 4:** Verify
- Click avatar menu → "System Diagnostics"
- Wait for checks → should all be ✅

### System Diagnostics

If deployment issues occur, use the built-in diagnostics:
- In browser, click your avatar → **"System Diagnostics"**
- Automatically checks contract, wallet, network, and balance
- Shows clear error messages with fix instructions

---

## 🚀 Quick Start (2 Minutes)

See **QUICKSTART.md** for complete setup from scratch.

### TL;DR - If Already Setup

```bash
# 1) Start Ganache Desktop manually
#    RPC: http://127.0.0.1:7545, Chain ID: 1337

# 2) Deploy contracts
cd contracts
npm run deploy:ganache

# 3) Backend
npm run dev:backend

# 4) Frontend
npm run dev:frontend

# Then open http://localhost:3000
```

### First Time? Follow This:

1. **Install dependencies**
   ```bash
   npm run setup
   ```

2. **Start Ganache Desktop manually**
   - RPC: `http://127.0.0.1:7545`
   - Chain ID: `1337` (or as shown in Ganache)

3. **Deploy contracts**
   ```bash
   cd contracts
   npm run deploy:ganache
   ```

4. **Start backend** (Terminal 2)
   ```bash
   npm run dev:backend
   ```

5. **Start frontend** (Terminal 3)
   ```bash
   npm run dev:frontend
   ```

6. **Open browser** → http://localhost:3000
   - Click "Connect Wallet"
   - Select MetaMask account
   - Sign the authentication message
   - View SLAs (seed data provided)

---

## 💻 System Requirements

- **Node.js** v16+
- **npm** v8+
- **Git**
- **MetaMask** browser extension
- **PostgreSQL** (optional, for production)

---

## 🔗 Component Documentation

Each folder has detailed docs:

- **`frontend/README.md`** - React setup, structure, and development
- **`backend/README.md`** - Oracle service, API endpoints, configuration
- **`contracts/README.md`** - Smart contract design and testing

---

## 📊 Key Features

### Smart Contracts
✅ State machine (CREATED → FUNDED → ACTIVE → BREACHED/SUCCESS)
✅ Multi-signature escrow with client funds & provider stake
✅ Automatic breach detection based on parametric thresholds
✅ Escrow-only fund settlement on breach or success
✅ Emergency pause/resume by admin

### Backend Oracle
✅ Real-time metric collection from APIs & IoT devices
✅ WebSocket server for live broadcasts
✅ REST API with 6+ endpoints
✅ ESP32 device registration & authentication
✅ Batch metric submission (up to 100 per request)
✅ Database logging of all events

### Frontend
✅ Dual authentication (Email/MetaMask)
✅ SLA creation with 3-step wizard
✅ Provider acceptance/decline interface
✅ Real-time metrics dashboard
✅ Compliance statistics & charts
✅ Role-based access (Client/Provider/Admin)

---

## 🔄 Workflow Example

1. **Client** creates SLA with terms:
   - Metric: Uptime %
   - Threshold: 99.5%
   - Duration: 30 days
   - Payment: 100 USDC
   - Provider: 0xABC...

2. **Client** creates SLA (client payment auto-deposited into escrow)

3. **Provider** reviews and accepts (provider stake deposited)

4. **Oracle** monitors uptime metric every 30 seconds

5. **If breach**: Contract automatically:
   - Detects uptime dropped below 99.5%
   - Distributes escrow to client (client payment + provider stake)
   - Emits event to update UI in real-time

6. **If success**: After 30 days:
   - Contract verifies no breaches
   - Distributes escrow to provider (client payment + provider stake)

---

## ✅ Final Submission Checklist

1. **Redeploy contracts after any contract changes**
   ```bash
   cd contracts
   npm run deploy:ganache
   ```
2. **Update frontend factory address** in `frontend/.env`
   - `VITE_CONTRACT_ADDRESS=<new SLAFactory address>`
3. **Set backend signer/admin config** in `backend/.env`
   - `ORACLE_PRIVATE_KEY` should be the key for the intended settlement signer/arbitrator path
   - `ADMIN_ADDRESSES` should include your admin wallet address(es)
4. **Restart backend + frontend** after env changes.
5. **Verify with one full flow:** create SLA → provider accepts/funds → settle and confirm payout tx.

---

## 🛠️ Development Commands

```bash
# Setup
npm run setup              # Install all dependencies

# Development (run in parallel terminals)
npm run deploy:ganache    # Deploy contracts to Ganache Desktop (RPC 7545)
npm run dev:backend       # Start Oracle service (port 3001)
npm run dev:frontend      # Start React app (port 3000)

# Build
npm run build             # Build all components
npm run build:contracts   # Contracts only
npm run build:backend     # Backend only
npm run build:frontend    # Frontend only

# Testing
npm run test              # All tests
npm run test:contracts    # Contract tests
npm run test:backend      # Backend tests

# Deployment (contracts)
cd contracts
npm run deploy:ganache
```

---

## 📚 Complete Guides

- **QUICKSTART.md** - From scratch setup, ESP32 integration, MetaMask config
- **API.md** - All REST endpoints, WebSocket messages
- **ARCHITECTURE.md** - Detailed system design and data flow

---

## 🔐 Security Notes

- **Local Development**: Uses Hardhat test accounts (never use real keys)
- **Ganache Desktop**: Use account keys from Ganache UI only for local development
- **Oracle Execution**: Oracle account must have funds for gas
- **MetaMask**: Always verify transaction details before signing
- **API Keys**: Store securely in `.env`, never commit to git

---

## 🤝 Contributing

1. Create feature branch: `git checkout -b feature/name`
2. Commit changes: `git commit -am 'Add feature'`
3. Push to branch: `git push origin feature/name`
4. Submit pull request

---

## 📄 License

MIT - See LICENSE file for details

---

## 📞 Support

For issues or questions:
1. Check troubleshooting in QUICKSTART.md
2. Review relevant README in `/frontend`, `/backend`, or `/contracts`
3. Check ARCHITECTURE.md for technical details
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
RPC_URL=http://127.0.0.1:7545
PRIVATE_KEY=your_ganache_private_key_here
ORACLE_ADDRESS=your_address
```

**Frontend (`.env.local`)**

```
VITE_CONTRACT_ADDRESS=deployed_factory_address
VITE_RPC_URL=http://127.0.0.1:7545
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