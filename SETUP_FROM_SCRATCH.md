# Complete Setup and Restart Guide

For when you need to set up the entire Parametric SLA DApp from scratch after restarting your laptop.

## 📋 Checklist

- [ ] Clone repository (if not already present)
- [ ] Install all dependencies
- [ ] Deploy smart contracts
- [ ] Configure frontend environment
- [ ] Start all three services
- [ ] Connect MetaMask
- [ ] Verify system is working

---

## 🔧 Step-by-Step Setup

### Step 1: Navigate to Project Directory

```bash
cd ~/Documents/GitHub/Parametric-SLA
```

### Step 2: Install Dependencies (if first time)

```bash
npm run setup
```

This installs npm packages for:
- Root project
- Frontend (React)
- Backend (Oracle)
- Contracts (Hardhat)

**Time: ~2-3 minutes**

### Step 3: Deploy Smart Contracts to Local Hardhat Network

```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

**Expected output:**
```
╔════════════════════════════════════════════╗
║   🚀 Parametric SLA Smart Contract Deploy  ║
╚════════════════════════════════════════════╝

📌 Deploying with account: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
💰 Account balance: 9999.99... ETH
🌐 Network: localhost (Chain ID: 31337)

📦 Compiling contracts...
✅ Contracts compiled

📋 Deploying SLAFactory...
✅ SLAFactory deployed to: 0x5FC8d32690cc91D4c39d9d3abcBD16989F875707

✅ Deployment completed successfully!
```

**⚠️ IMPORTANT**: Save the contract address! (e.g., `0x5FC8d32690cc91D4c39d9d3abcBD16989F875707`)

### Step 4: Configure Frontend Environment

```bash
cd ../frontend
cat > .env << EOF
VITE_CONTRACT_ADDRESS=0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
VITE_RPC_URL=http://127.0.0.1:8545
EOF
```

**Replace `0x5FC...` with the actual address from Step 3**

### Step 5: Start Three Services (in separate terminals)

Open 3 terminal windows/tabs from the project root:

**Terminal 1: Hardhat Local Blockchain**

```bash
npm run dev:contracts
```

**Expected output:**
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/

Accounts
========
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
...
```

**Terminal 2: Oracle Backend**

```bash
npm run dev:backend
```

**Expected output:**
```
Server running on http://localhost:3001
Oracle service initialized
```

**Terminal 3: React Frontend**

```bash
npm run dev:frontend
```

**Expected output:**
```
VITE v4.x.x  ready in xxx ms
➜  Local:   http://localhost:3000/
```

**Time to wait: 1-2 minutes for all services to start**

### Step 6: Connect MetaMask Wallet

#### 6a. Add Custom Network to MetaMask

1. Open MetaMask extension
2. Click network dropdown (top left)
3. Click **"Add Network"**
4. Enter these details:
   - Network Name: `LocalHost Hardhat`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`
5. Click **"Save"**

#### 6b. Import Test Accounts

From Terminal 1 output, you'll see accounts and private keys. Import two for the demo:

**To import Account #0 (Client):**

1. Click MetaMask account icon (top right)
2. Click **"Import Account"**
3. Paste this private key:
   ```
   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```
4. Click **"Import"**
5. Name it: `Client Wallet`

**To import Account #1 (Provider):**

1. Repeat the import process
2. Use this private key:
   ```
   0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
   ```
3. Name it: `Provider Wallet`

### Step 7: Verify the System Works

1. Go to `http://localhost:3000` in your browser
2. Connect MetaMask (it should auto-detect LocalHost Hardhat network)
3. Ensure you're on **Client Wallet** (Account #0)
4. Create a test SLA:
   - Click **"Create New SLA"**
   - Fill in details (any values work)
   - **Important**: For provider address, use:
     ```
     0x70997970C51812dc3A010C7d01b50e0d17dc79C8
     ```
     (This is Account #1)
   - Click submit
   - MetaMask should show transaction details
   - Click **"Sign"**

If all works, you should see a success message! ✅

---

## 🔄 Quick Restart (After First Setup)

If you've already set everything up once, next time you just need:

```bash
# Terminal 1
npm run dev:contracts

# Terminal 2  
npm run dev:backend

# Terminal 3
npm run dev:frontend
```

Then go to `http://localhost:3000` and you're ready!

---

## 🐛 Troubleshooting

### Error: "VITE_CONTRACT_ADDRESS is not defined"

**Solution**: You forgot to create `frontend/.env` file or didn't add the contract address.

```bash
cd frontend
cat > .env << EOF
VITE_CONTRACT_ADDRESS=0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
VITE_RPC_URL=http://127.0.0.1:8545
EOF
```

Then restart Terminal 3.

### Error: "You are not inside a Hardhat project"

**Solution**: The `hardhat.config.js` exists in the contracts folder. This error shouldn't occur with the latest code.

### MetaMask: "Transaction failed" or "Review Alert"

**Solutions**:
1. Ensure provider address is valid (copy from Terminal 1 output)
2. Check that `frontend/.env` has the correct contract address
3. Make sure you're on the LocalHost Hardhat network in MetaMask
4. Restart the frontend service (Terminal 3)

### Port 8545 Already in Use

```bash
# Find the process
lsof -i :8545

# Kill it
kill -9 <PID>
```

Then restart Terminal 1.

### Compilation Errors in Contracts

```bash
cd contracts
rm -rf node_modules
npm install
npx hardhat run scripts/deploy.js --network localhost
```

---

## 📊 Key Addresses (Save These!)

After deployment, you'll see:

- **Contract Address**: `0x5FC8d32690cc91D4c39d9d3abcBD16989F875707` (example)
- **Deployer**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (Account #0)
- **RPC URL**: `http://127.0.0.1:8545`

These are used in:
- `frontend/.env` → `VITE_CONTRACT_ADDRESS`
- MetaMask → RPC URL
- Backend config (if needed)

---

## 📱 Service URLs

After full setup:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Hardhat RPC**: http://127.0.0.1:8545 (not accessed directly, only via MetaMask)

---

## ✨ Demo-Ready Checklist

Once fully set up, before showing to professor:

- [ ] Terminal 1 shows Hardhat node running
- [ ] Terminal 2 shows Oracle backend running
- [ ] Terminal 3 shows React dev server running
- [ ] Browser shows http://localhost:3000
- [ ] MetaMask shows LocalHost Hardhat network
- [ ] MetaMask shows Client Wallet with test ETH
- [ ] You can create an SLA without errors
- [ ] MetaMask prompts for transaction signature

If all checked, you're ready for demo! 🎉

