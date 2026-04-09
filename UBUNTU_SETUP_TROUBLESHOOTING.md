# Ubuntu Setup Troubleshooting Guide

## Issue: `npm run dev:contracts` fails with "You are not inside a Hardhat project"

### Root Cause
The `/contracts` folder was missing the `hardhat.config.js` configuration file, which is essential for Hardhat to recognize the project as a valid Hardhat project.

### Solution
A `hardhat.config.js` file has been created in the `/contracts` folder with the following configuration:

```javascript
require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    hardhat: {
      chainId: 31337,
      allowUnlimitedContractSize: true,
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    artifacts: "./artifacts",
    cache: "./cache",
  },
  mocha: {
    timeout: 40000,
  },
};
```

### Verification
After the fix, you should now be able to run:

```bash
npm run dev:contracts
```

And see output similar to:
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/

Accounts
========
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
...
```

## Complete Setup Instructions for Ubuntu

### 1. Install Node.js and npm
Ensure you have Node.js v16+ installed:
```bash
node --version
npm --version
```

If not installed, download from https://nodejs.org/ or use:
```bash
sudo apt update
sudo apt install nodejs npm
```

### 2. Clone and Navigate to Project
```bash
cd /home/imangi/Documents/GitHub/Parametric-SLA
```

### 3. Install All Dependencies
```bash
npm run setup
```

This installs dependencies for all three components: frontend, backend, and contracts.

### 4. Start Development Services (use 3 separate terminals)

**Terminal 1 - Smart Contracts:**
```bash
npm run dev:contracts
```
This starts the Hardhat local blockchain on http://127.0.0.1:8545

**Terminal 2 - Oracle Backend:**
```bash
npm run dev:backend
```
This starts the Node.js Oracle service that monitors SLAs.

**Terminal 3 - React Frontend:**
```bash
npm run dev:frontend
```
This starts the React dev server on http://localhost:3000

## Common Issues and Solutions

### Issue: "Permission denied" when running npm commands
**Solution:** Ensure the project directory has proper permissions:
```bash
chmod -R u+w /home/imangi/Documents/GitHub/Parametric-SLA
```

### Issue: Port 8545 already in use
**Solution:** Either stop the existing process on port 8545 or use a different port by modifying `hardhat.config.js`.

### Issue: "Module not found" errors
**Solution:** Ensure you ran `npm run setup` from the project root. If still having issues:
```bash
rm -rf node_modules frontend/node_modules backend/node_modules contracts/node_modules
rm package-lock.json frontend/package-lock.json backend/package-lock.json contracts/package-lock.json
npm run setup
```

### Issue: Frontend won't connect to smart contract
**Solution:** Ensure the Hardhat node is running on Terminal 1, then reload the frontend page.

### Issue: Oracle service won't start
**Solution:** Check that the backend configuration is correct. The Oracle requires the SLA contracts to be deployed first.

## Quick Commands Reference

```bash
# Full setup
npm run setup

# Start all services
npm run dev

# Development (individual)
npm run dev:contracts    # Terminal 1
npm run dev:backend      # Terminal 2
npm run dev:frontend     # Terminal 3

# Building
npm run build
npm run build:contracts
npm run build:frontend
npm run build:backend

# Testing
npm run test
npm run test:contracts
npm run test:backend

# Code quality
npm run format
npm run lint
```

## File Structure After Successful Setup

```
Parametric-SLA/
├── contracts/
│   ├── hardhat.config.js (✅ Now exists)
│   ├── contracts/
│   │   ├── SLAContract.sol
│   │   └── SLAFactory.sol
│   ├── scripts/
│   │   └── deploy.js
│   ├── test/
│   │   └── SLAContract.test.js
│   ├── package.json
│   └── node_modules/
├── frontend/
│   ├── src/
│   ├── package.json
│   └── node_modules/
├── backend/
│   ├── src/
│   ├── package.json
│   └── node_modules/
└── package.json
```
