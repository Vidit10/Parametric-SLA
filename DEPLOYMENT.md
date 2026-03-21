# DEPLOYMENT GUIDE

## 🚀 Deploying Parametric SLA DApp

This guide covers deployment from local development to production mainnet.

## 📊 Deployment Stages

```
Local Development (Hardhat)
         ↓
   Testnet (Sepolia)
         ↓
   Mainnet (Ethereum)
```

---

## Stage 1: Local Hardhat (Already Done ✅)

### Current Setup

```bash
# Hardhat node running at localhost:8545
# Contracts compiled: ✅
# Tests passing: ✅
# Frontend running: ✅
```

### Verify

```bash
curl http://localhost:8545
# Should return RPC response
```

---

## Stage 2: Testnet Deployment (Sepolia)

### Step 1: Get Testnet Funds

#### Option A: Use Faucet

1. Visit https://sepoliafaucet.com
2. Enter your MetaMask address
3. Request 0.5 test ETH
4. Wait 1-2 minutes
5. Check balance in MetaMask

#### Option B: Use Alchemy Faucet

1. Visit https://www.alchemyapi.io/faucets/ethereum
2. Sign up with email
3. Enter your address
4. Request 0.5 test ETH

### Step 2: Configure Hardhat for Sepolia

Edit `contracts/hardhat.config.js`:

```javascript
require("@nomiclabs/hardhat-waffle");
require("@nomiclabs/hardhat-ethers");
require("dotenv").config();

module.exports = {
  solidity: "0.8.20",
  networks: {
    hardhat: {},
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    sepolia: {
      url: `https://sepolia.infura.io/v3/${process.env.INFURA_API_KEY}`,
      accounts: [process.env.PRIVATE_KEY],
      gasPrice: 20000000000, // 20 gwei
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  },
};
```

### Step 3: Set Environment Variables

Create `contracts/.env`:

```
# Infura API Key (get from https://infura.io)
INFURA_API_KEY=your_infura_key_here

# Your MetaMask private key (KEEP SECURE!)
# To export: MetaMask → Account Details → Export Private Key
PRIVATE_KEY=0x...your...private...key

# Etherscan API key for verification (get from https://etherscan.io/apis)
ETHERSCAN_API_KEY=your_etherscan_key
```

⚠️ **SECURITY WARNING**

- Never commit `.env` file to git
- Never share private keys
- Use dedicated development accounts, not main accounts
- Consider using hardware wallets for production

### Step 4: Deploy to Sepolia

```bash
cd contracts
npx hardhat run scripts/deploy.js --network sepolia
```

**Output:**

```
🚀 Deploying Parametric SLA Contracts...
📌 Deploying with account: 0x1234...5678
💰 Account balance: 0.5 ETH

📦 Compiling contracts...
✅ Contracts compiled

📋 Deploying SLAFactory...
✅ SLAFactory deployed to: 0xabcd...efgh

🔍 Verifying deployment...
   Current SLA count: 0

╔════════════════════════════════════════════╗
║         DEPLOYMENT SUMMARY                 ║
╚════════════════════════════════════════════╝

📍 Contract Addresses:
   SLAFactory:  0xabcd...efgh
   Deployer:    0x1234...5678
   Network:     sepolia
   Chain ID:    11155111
   Timestamp:   2024-03-22T10:30:00Z
```

### Step 5: Copy Contract Address

Save this address:

```
0xabcd...efgh
```

### Step 6: Update Frontend for Testnet

Edit `frontend/.env.local`:

```
VITE_CONTRACT_ADDRESS=0xabcd...efgh
VITE_API_URL=http://localhost:5000
VITE_NETWORK_ID=11155111
```

### Step 7: Update Backend for Testnet

Edit `backend/.env.local`:

```
NODE_ENV=development
PORT=5000
RPC_URL=https://sepolia.infura.io/v3/your_infura_key
SLA_FACTORY_ADDRESS=0xabcd...efgh
ORACLE_ID=testnet-oracle
```

### Step 8: Configure MetaMask for Sepolia

1. Open MetaMask
2. Click Network dropdown
3. Click "Add network"
4. Enter details:
   ```
   Network name: Sepolia
   RPC URL: https://sepolia.infura.io/v3/your_infura_key
   Chain ID: 11155111
   Currency symbol: ETH
   Block explorer: https://sepolia.etherscan.io
   ```
5. Save

### Step 9: Test on Testnet

1. Switch MetaMask to Sepolia
2. Open http://localhost:3000
3. Login with MetaMask
4. Create an SLA
5. View it on Sepolia Etherscan: https://sepolia.etherscan.io/address/0xabcd...efgh

### Step 10: Verify Contract on Etherscan

```bash
npx hardhat verify --network sepolia 0xabcd...efgh
```

**Benefits:**

- ✅ Source code visible on Etherscan
- ✅ Users can audit the contract
- ✅ Professional appearance

---

## Stage 3: Mainnet Deployment

⚠️ **IMPORTANT**: Only deploy when:

- ✅ Tested thoroughly on testnet
- ✅ Code audited by security experts
- ✅ All functionality verified
- ✅ Smart contracts immutable (no admin keys)

### Step 1: Get Mainnet Funds

Buy ETH from:

- Coinbase
- Kraken
- Gemini
- Other exchanges

### Step 2: Configure for Mainnet

Edit `contracts/hardhat.config.js`:

```javascript
mainnet: {
  url: `https://mainnet.infura.io/v3/${process.env.INFURA_API_KEY}`,
  accounts: [process.env.MAINNET_PRIVATE_KEY],
  gasPrice: "auto",
}
```

### Step 3: Set Mainnet Environment

Create `contracts/.env.mainnet`:

```
INFURA_API_KEY=...
MAINNET_PRIVATE_KEY=0x...only...production...key
ETHERSCAN_API_KEY=...
```

### Step 4: Deploy to Mainnet

```bash
cd contracts
npx hardhat run scripts/deploy.js --network mainnet
```

### Step 5: Update Production Environment Files

#### Frontend (.env.production)

```
VITE_CONTRACT_ADDRESS=0x...mainnet...address
VITE_API_URL=https://api.parametric-sla.com
VITE_NETWORK_ID=1
```

#### Backend (.env.production)

```
NODE_ENV=production
PORT=443
RPC_URL=https://mainnet.infura.io/v3/your_key
SLA_FACTORY_ADDRESS=0x...mainnet...address
ORACLE_ID=mainnet-oracle
JWT_SECRET=very_strong_secret_key_here
ENABLE_ORACLE=true
```

---

## 🚀 Backend Deployment

### Option 1: Deploy to Heroku

```bash
# Install Heroku CLI
# https://devcenter.heroku.com/articles/heroku-cli

# Login
heroku login

# Create app
heroku create parametric-sla-backend

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set RPC_URL=https://mainnet.infura.io/v3/key
heroku config:set JWT_SECRET=strong_secret

# Deploy
git push heroku main

# Check logs
heroku logs --tail
```

### Option 2: Deploy to AWS

```bash
# Using EC2
# 1. Create EC2 instance
# 2. SSH into instance
# 3. Clone repository
# 4. npm install && npm start
# 5. Use PM2 for process management

npm install -g pm2
pm2 start src/index.js --name "sla-backend"
pm2 startup
pm2 save
```

### Option 3: Deploy to DigitalOcean

```bash
# 1. Create Droplet
# 2. SSH in
# 3. Clone repo
# 4. npm install
# 5. npm start

# Setup reverse proxy (Nginx)
sudo apt update
sudo apt install nginx
```

---

## 🎨 Frontend Deployment

### Option 1: Vercel (Recommended for React)

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod

# Set environment variables in Vercel dashboard
```

### Option 2: Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Build
npm run build

# Deploy
netlify deploy --prod --dir=dist
```

### Option 3: GitHub Pages

```bash
# Build
npm run build

# Push dist/ folder to gh-pages branch
npm run deploy
```

---

## 🔒 Security Checklist

Before mainnet deployment:

### Smart Contracts

- [ ] Code audited by security firm
- [ ] No admin keys that can steal funds
- [ ] All edge cases handled
- [ ] Rate limiting implemented
- [ ] Pausable in emergencies

### Backend

- [ ] Secrets in `.env.production`
- [ ] HTTPS/TLS enabled
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Error messages don't leak info
- [ ] Database encrypted
- [ ] Regular backups

### Frontend

- [ ] No private keys embedded
- [ ] No sensitive data in localStorage
- [ ] HTTPS on custom domain
- [ ] CSP headers set
- [ ] Subresource integrity enabled
- [ ] No console errors/warnings

### General

- [ ] Bug bounty program
- [ ] Emergency response plan
- [ ] Legal terms of service
- [ ] Privacy policy
- [ ] AML/KYC if handling payments

---

## 📈 Monitoring Production

### Set Up Alerts

```bash
# Monitor contract events
npm install hardhat-contract-monitor

# Monitor backend uptime
# Use: Uplevel, PagerDuty, or custom solution

# Monitor blockchain gas prices
# Use: Etherscan API for gas tracking
```

### Analytics

```bash
# Frontend analytics (Vercel, Segment)
npm install @segment/analytics-next

# Backend monitoring (Datadog, New Relic)
npm install datadog-agent
```

### Logs

```bash
# Centralized logging
npm install winston-datadog

# Real-time alerts
# Use: Datadog, LogRocket, or similar
```

---

## 🔄 Update & Maintenance

### Rolling Updates (Zero Downtime)

```bash
# 1. Deploy new backend to staging
# 2. Run tests
# 3. Switch traffic to staging
# 4. Old version handles graceful shutdown

# Use: load balancer + multiple instances
```

### Smart Contract Upgrades

⚠️ **Solidity contracts are immutable**

Options:

1. **Proxy Pattern**: Deploy proxy that points to implementation
2. **New Contract**: Deploy v2, migrate data manually
3. **Voting**: Allow token holders to approve upgrades

---

## 💰 Cost Estimation

### Development (Testnet)

```
Sepolia faucet: FREE
Frontend hosting: FREE (Vercel)
Backend hosting: ~$5-20/month
API provider (Infura): FREE tier available
Total: ~$10-50/month
```

### Production (Mainnet)

```
Gas fees (deployments): ~$100-500
Gas fees (daily oracle): ~$50-500/day
Frontend hosting: ~$20-100/month
Backend hosting: ~$50-500/month (depends on traffic)
Domain + SSL: ~$15/month
Analytics/monitoring: ~$50-200/month
Total: ~$200-2000/month (+ variable gas)
```

---

## 🧩 Full Deployment Checklist

### Pre-Deployment

- [ ] All tests passing
- [ ] Code reviewed
- [ ] Security audit passed
- [ ] Documentation complete
- [ ] Environment variables set
- [ ] Database migrations ready

### Deployment

- [ ] Smart contract deployed
- [ ] Contract verified on block explorer
- [ ] Backend deployed
- [ ] Frontend deployed
- [ ] DNS/domains configured
- [ ] SSL certificates installed
- [ ] Monitoring enabled

### Post-Deployment

- [ ] Verify all services running
- [ ] Test end-to-end flow
- [ ] Check logs for errors
- [ ] Monitor gas usage
- [ ] Announce go-live
- [ ] Set up on-call rotation

---

## 🆘 Rollback Plan

If something goes wrong:

```bash
# 1. Stop traffic to new deployment
# 2. Revert to previous version
# 3. Investigate root cause
# 4. Fix and test thoroughly
# 5. Redeploy

# For contracts (irreversible):
# - Deploy new contract with fix
# - Migrate users gradually
# - Sunset old contract
```

---

## 📚 Resources

- **Hardhat Deployment**: https://hardhat.org/hardhat-runner/docs/guides/deploying
- **Etherscan Verification**: https://hardhat.org/hardhat-ethers/docs/guides/verify
- **Infura**: https://infura.io/pricing
- **MetaMask Guide**: https://support.metamask.io/
- **Solidity Best Practices**: https://docs.soliditylang.org/

---

**Happy deploying! 🚀**
