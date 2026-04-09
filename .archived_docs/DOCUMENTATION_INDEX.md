# 📚 Documentation Index

This document helps you navigate all the setup and demo guides for the Parametric SLA DApp.

## 📄 Quick Reference

### For a **Fresh Start from Scratch**
→ Read: **`SETUP_FROM_SCRATCH.md`**

This is your go-to guide when:
- You've turned off your laptop
- You're setting up on a new machine
- You want a complete step-by-step walkthrough
- You need to deploy contracts fresh

**Time needed:** 15-20 minutes

---

### For **Running the Demo**
→ Read: **`DEMO_GUIDE.md`**

This guide explains:
- Wallet system and which accounts to use
- How to import accounts into MetaMask
- Step-by-step demo flow (5 mins before class)
- How to show ESP32 integration
- ML model predictions demo
- Complete 10-minute demo sequence

**Time needed:** 10 minutes for demo

---

### For **General Project Understanding**
→ Read: **`README.md`**

Main project documentation with:
- Project overview
- Installation instructions
- Development workflow
- Troubleshooting tips
- File structure
- Smart contract details

---

### For **Ubuntu-Specific Issues**
→ Read: **`UBUNTU_SETUP_TROUBLESHOOTING.md`**

Solutions for Ubuntu machine issues:
- Hardhat configuration
- Permission issues
- Port conflicts
- Module not found errors

---

## 🎯 Quick Start Paths

### Path 1: First Time Setup (Never done before)

1. `SETUP_FROM_SCRATCH.md` → Step 1-7 (complete setup)
2. `DEMO_GUIDE.md` → MetaMask integration section
3. Ready to demo!

**Time: 20 minutes**

---

### Path 2: Already Set Up Once (Restarting)

1. Just run the three services:
   ```bash
   # Terminal 1
   npm run dev:contracts
   
   # Terminal 2
   npm run dev:backend
   
   # Terminal 3
   npm run dev:frontend
   ```
2. Go to `http://localhost:3000`
3. Ready!

**Time: 3 minutes**

---

### Path 3: Fixing Issues

1. Check the specific error
2. Find it in `UBUNTU_SETUP_TROUBLESHOOTING.md`
3. Apply the fix
4. Return to either Path 1 or 2

---

## 📋 File Purposes

| File | Purpose | When to Use |
|------|---------|-----------|
| `README.md` | Main documentation | Understanding project |
| `SETUP_FROM_SCRATCH.md` | Complete setup guide | Fresh installation |
| `DEMO_GUIDE.md` | Demo walkthrough | Before class presentation |
| `UBUNTU_SETUP_TROUBLESHOOTING.md` | Troubleshooting | Fixing specific errors |
| `DEPLOYMENT.md` | Deployment info | Production deployment |

---

## 🚀 Pre-Demo Checklist

Before showing to your professor, ensure:

- [ ] Read `SETUP_FROM_SCRATCH.md` if first time
- [ ] All three services running (see Terminal status)
- [ ] Frontend accessible at http://localhost:3000
- [ ] MetaMask installed and connected
- [ ] MetaMask on LocalHost Hardhat network
- [ ] Client and Provider wallets imported
- [ ] Can create SLA without errors
- [ ] Familiar with demo flow in `DEMO_GUIDE.md`

---

## 💡 Key Changes Made

Recent updates to the codebase:

1. **Created `hardhat.config.js`** - Fixed "not inside Hardhat project" error
2. **Fixed smart contract compilation** - Resolved `FundsDistributed` event parameter mismatch
3. **Updated contract service ABI** - Corrected function signature to include provider address
4. **Added provider address field** - Now required in SLA creation form (Step 2)
5. **Fixed deploy script** - Resolved BigInt serialization issues
6. **Created comprehensive guides** - New setup and demo documentation

---

## 📞 Troubleshooting Hierarchy

If something doesn't work:

1. **Check `UBUNTU_SETUP_TROUBLESHOOTING.md` first** - Most common issues
2. **Check `README.md` → Troubleshooting section** - Project-specific issues
3. **Check `SETUP_FROM_SCRATCH.md` → Troubleshooting** - Detailed solutions
4. **If still stuck** - Check terminal output for error messages

---

## 🎓 What to Tell Your Professor

**About the architecture:**
- Blockchain smart contracts for immutable SLA enforcement
- Oracle backend fetching real-time data
- React frontend for user interface
- Hardhat local blockchain for testing

**About the features:**
- Parametric SLA creation and management
- Automatic fund distribution on breach/success
- Real-time metrics monitoring
- IoT integration ready (ESP32)
- ML predictions for SLA health

**About the implementation:**
- Solidity smart contracts (SLAFactory, SLAContract)
- Ethers.js for contract interaction
- MetaMask wallet integration
- PostgreSQL for data storage (if backend enabled)
- Responsive React UI with Material-UI

---

## 📞 Important Addresses (Save!)

After running `npx hardhat run scripts/deploy.js --network localhost`:

- **Contract Address** (goes in `frontend/.env` as `VITE_CONTRACT_ADDRESS`)
- **RPC URL**: `http://127.0.0.1:8545`
- **Chain ID**: `31337`
- **Frontend URL**: `http://localhost:3000`
- **Backend URL**: `http://localhost:3001`

---

## ✅ You're All Set!

Choose your path above and follow the guide. If you need to restart from scratch later, just refer back to this index.

Good luck with your demo! 🚀

