# GETTING STARTED GUIDE

## 🎯 Quickest Way to Get Running (10 Minutes)

### Step 1: One-Time Setup (5 minutes)

```bash
# Clone / Enter project
cd c:\Users\vidit\OneDrive\Documents\GitHub\Parametric-SLA

# Run setup script (installs all dependencies)
bash setup.sh
```

**What this does:**
✅ Installs Node.js dependencies for all 3 parts  
✅ Creates `.env.local` files  
✅ Compiles smart contracts  
✅ Builds frontend

### Step 2: Start Services (5 minutes)

**Option A: Run All at Once (Easiest)**

```bash
bash run-all.sh
```

**Option B: Run in Separate Terminals (Recommended for Development)**

Terminal 1 - Smart Contracts:

```bash
bash run-hardhat.sh
# See: http://localhost:8545
```

Terminal 2 - Smart contract deployment (wait for Hardhat to start):

```bash
bash deploy.sh
# Copy displayed contract address
```

Terminal 3 - Backend server:

```bash
bash run-backend.sh
# See: http://localhost:5000
```

Terminal 4 - Frontend:

```bash
bash run-frontend.sh
# See: http://localhost:3000
```

### Step 3: Open in Browser

```
http://localhost:3000
```

## 🔐 How to Login

### Method 1: Demo Account (Fastest)

```
Click: "Demo Client" button
✅ Instant login, explore freely
```

### Method 2: Email/Password

```
Email: test@example.com
Password: anything (just needs to be non-empty)
Select Role: Client, Provider, or Admin
✅ Full access with custom role
```

### Method 3: MetaMask Wallet

```
1. Install MetaMask browser extension
2. Add Hardhat network:
   - RPC URL: http://localhost:8545
   - Chain ID: 31337
3. Click "Wallet Mode" on login page
4. Click "Connect MetaMask"
5. Approve connection in MetaMask popup
✅ Web3 authenticated access
```

## 🗂️ Project Structure Explained

```
Parametric-SLA/
│
├── frontend/                 # React Website
│   ├── src/
│   │   ├── pages/           # Different screens
│   │   ├── components/      # Reusable parts
│   │   ├── services/        # Backend/blockchain connection
│   │   └── store/           # User state management
│   └── .env.local           # ⚙️ NEEDS: Contract address
│
├── backend/                  # Node.js API Server
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   ├── middleware/      # Auth handlers
│   │   └── services/        # Business logic
│   └── .env.local           # ⚙️ NEEDS: Contract address & RPC
│
├── contracts/               # Smart Contracts
│   ├── contracts/
│   │   ├── SLAFactory.sol   # Creates new SLAs
│   │   └── SLAContract.sol  # Individual SLA logic
│   ├── scripts/
│   │   └── deploy.js        # Deployment script
│   └── hardhat.config.js    # Blockchain config
│
├── README.md               # Main documentation
├── GETTING_STARTED.md      # This file
├── DEPLOYMENT.md           # Deploy to testnets
├── API.md                  # Backend API reference
└── setup.sh               # Automated setup script
└── run-*.sh               # Service startup scripts
```

## 🚀 Common Tasks

### Create an SLA

1. Login as "Client"
2. Go to Dashboard
3. Click "Create SLA"
4. Fill form with:
   - Provider address
   - Metric name (e.g., "uptime")
   - Threshold (e.g., 99.5)
   - Duration (seconds)
   - Client payment (ETH)
   - Provider stake (ETH)
5. Click "Create"
   ✅ SLA created on blockchain

### View Your SLAs

1. Login
2. Dashboard shows all SLAs
3. Click SLA to see details
4. View metrics & performance

### Accept SLA as Provider

1. Login as "Provider"
2. View pending SLAs
3. Click "Accept"
4. Deposit stake amount in MetaMask popup
   ✅ SLA activated

### Monitor Metrics

1. View SLA details
2. See metric history
3. View compliance charts
4. Check analytics

### Submit Metrics (Oracle/Admin)

1. Use API: `POST /api/oracle/submit-metric`
2. Or configure Oracle service
3. Automatic submission every 5 minutes

## 📊 Dashboards Overview

### Admin Dashboard (`/admin`)

```
┌─────────────────────────────────────┐
│  Parametric SLA Analytics           │
├─────────────────────────────────────┤
│                                     │
│  📈 Statistics Cards:               │
│  • Total SLAs: 15                   │
│  • Active: 12                       │
│  • Success: 3                       │
│  • Disputes: 0                      │
│                                     │
│  📊 Charts:                         │
│  • SLA Status Distribution          │
│  • Performance Trends               │
│  • Metrics History                  │
│  • Compliance Rates                 │
│                                     │
│  ⚙️ Controls:                       │
│  • User management                  │
│  • Dispute resolution               │
│  • System configuration             │
│                                     │
└─────────────────────────────────────┘
```

### Client Dashboard (`/dashboard`)

```
┌─────────────────────────────────────┐
│  My SLAs                            │
├─────────────────────────────────────┤
│                                     │
│  ➕ Create SLA Button               │
│                                     │
│  📋 Your SLAs:                      │
│  ┌─────────────────────────────┐   │
│  │ SLA #1 - AWS Uptime         │   │
│  │ Status: ACTIVE              │   │
│  │ Compliance: 99.8% ✅        │   │
│  │ [View Details] [Monitor]    │   │
│  └─────────────────────────────┘   │
│                                     │
│  📈 Performance Charts              │
│                                     │
└─────────────────────────────────────┘
```

## 🔧 Configuration Files

### frontend/.env.local

```
VITE_APP_NAME=Parametric SLA DApp
VITE_API_URL=http://localhost:5000
VITE_CONTRACT_ADDRESS=0x<deployed-address>
```

### backend/.env.local

```
NODE_ENV=development
PORT=5000
RPC_URL=http://localhost:8545
SLA_FACTORY_ADDRESS=0x<deployed-address>
JWT_SECRET=your-secret-key
ENABLE_ORACLE=false
```

### contracts/.env.local

```
HARDHAT_NETWORK=localhost
REPORT_GAS=false
```

## 🧠 Understanding SmartContracts

### What is SLAFactory?

- Creates new SLA contracts
- Tracks all deployed SLAs
- Acts as registry

### What is SLAContract?

- Individual agreement logic
- Manages funds (escrow)
- Tracks metrics
- Automatically enforces terms

### State Machine

```
CREATED
   ↓
   ├─→ Client deposits funds
   │
FUNDED
   ↓
   ├─→ Provider deposits stake
   │
ACTIVE
   ↓
   ├─→ Oracle submits metrics
   │
┌──┴─────────────────────────────┐
│                                 │
BREACHED (Metric too low)    SUCCESS (Duration passed)
   ↓                             ↓
Provider loses stake        Provider gets paid
Client gets compensation     + Stake returned
```

## 💾 Environment Setup Deep Dive

### Why do I need to update .env files?

**The Issue:**

- Smart contracts are deployed to a specific address
- Frontend needs to know this address to call the contract
- Backend needs the same address to monitor events

**The Solution:**

1. When you run `deploy.sh`, it outputs: `✅ SLAFactory deployed to: 0x1234...5678`
2. You copy this address
3. You update `.env.local` files with this address
4. Now frontend/backend can find the contracts

### Automatic .env Update (Optional)

```bash
# Deploy script will ask if you want auto-update
bash deploy.sh
# When prompted, select 'y' to auto-update
```

## 🔐 Wallet Connection Troubleshooting

### MetaMask says "signature request"

✅ This is normal - you're proving you own the wallet

### MetaMask not appearing

❌ Check:

1. MetaMask installed? (`https://metamask.io`)
2. Hardhat network added? (localhost:8545)
3. Using Brave/Firefox? MetaMask requires Chrome/Brave/Edge

### "Wrong network" error

❌ Fix:

1. Open MetaMask
2. Click network dropdown
3. Select "Hardhat"
4. Try again

## 📱 Frontend Features Overview

### Authentication

- ✅ Email/Password login
- ✅ MetaMask wallet connection
- ✅ Demo accounts (instant access)
- ✅ Session persistence (localStorage)

### Dashboard

- ✅ View all your SLAs
- ✅ Real-time status updates
- ✅ Metric history visualization
- ✅ Compliance tracking
- ✅ Payment management

### Analytics

- ✅ Performance charts
- ✅ Compliance rates
- ✅ Historical trends
- ✅ Breach detection
- ✅ Event logs

## 🌐 Backend API Features

### Authentication

- ✅ JWT token generation
- ✅ Email login
- ✅ Wallet signature verification
- ✅ Token refresh

### SLA Management

- ✅ Create SLA
- ✅ List SLAs
- ✅ Get SLA details
- ✅ Update SLA status
- ✅ Dispute management

### Metrics & Analytics

- ✅ Submit metric data
- ✅ Get metric history
- ✅ Analytics queries
- ✅ Compliance calculations
- ✅ Export data (CSV)

### Oracle Service

- ✅ Status monitoring
- ✅ Submission history
- ✅ Data source validation
- ✅ Error handling

## 🧪 Testing Your Setup

### Test 1: Check Services Running

```bash
# All should return 200 OK
curl http://localhost:8545       # Hardhat
curl http://localhost:5000/health # Backend
curl http://localhost:3000       # Frontend (in browser)
```

### Test 2: Create an SLA

1. Login as Client
2. Click "Create SLA"
3. Fill with test values
4. Click "Create"
5. See success message

### Test 3: Wallet Connection

1. Logout
2. Click "Wallet Mode"
3. Click "Connect MetaMask"
4. Approve in MetaMask
5. Should auto-login

## 📈 Next Steps

After getting comfortable with basics:

1. **Read API Documentation**
   - `API.md` - REST API endpoints
2. **Understand Smart Contracts**
   - Check `contracts/contracts/` folder
   - Read comments in `.sol` files

3. **Deploy to Testnet**
   - Follow `DEPLOYMENT.md`
   - Use Sepolia or Goerli testnet
4. **Build Custom Features**
   - Modify frontend components
   - Add new API endpoints
   - Extend smart contracts

## 🆘 Getting Help

### Compilation Errors?

```bash
# Clear and rebuild
rm -rf node_modules
npm install
npm run build
```

### Port Already in Use?

```bash
# Find process using port 3000
lsof -i :3000
# Kill it
kill -9 <PID>
```

### MetaMask Still Not Working?

1. Clear browser cache (Ctrl+Shift+Delete)
2. Restart MetaMask (toggle off/on)
3. Reload page (Ctrl+R or Cmd+R)
4. Try incognito mode as last resort

### Still Stuck?

1. Check logs in `backend/logs/`
2. Review browser console (F12 → Console tab)
3. Check terminal output where services run
4. Read error messages carefully

## 🎊 Congratulations!

You now have a fully running Parametric SLA DApp! 🚀

Next: Explore the dashboards, create some test SLAs, and check out the advanced features!
