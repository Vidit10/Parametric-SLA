# Blockchain Integration Guide

## Overview

This guide covers the real blockchain integration implemented in the Parametric SLA DApp, including smart contract functions, frontend service layer, and backend database synchronization.

## Architecture

```
Frontend (React)
    ↓
Contract Service (ethers.js v6)
    ↓
Smart Contracts (Solidity)
    ↓
Hardhat Local Blockchain
    ↓
Backend (Node.js)
    ↓
PostgreSQL Database
```

## Smart Contract Functions

### SLAContract.sol

#### New Functions Implemented

1. **acceptSLA()**
   - Called by provider to accept an SLA offer
   - Requires status = CREATED (0)
   - Modifier: onlyProvider
   - Actions:
     - Calls depositProviderStake() to lock funds
     - Updates status to FUNDED (1)
     - Emits ProviderAccepted event
   
2. **declineSLA()**
   - Called by provider to decline an SLA offer
   - Requires status = CREATED (0)
   - Modifier: onlyProvider
   - Actions:
     - Returns client funds via payable call
     - Updates status to DECLINED (4)
     - Emits ProviderDeclined event

#### State Values

```
0 = CREATED      (awaiting provider response)
1 = FUNDED       (both parties funded)
2 = ACTIVE       (SLA running, metrics being collected)
3 = BREACHED     (SLA terms violated)
4 = SUCCESS      (SLA completed successfully)
5 = DECLINED     (provider declined offer)
```

## Frontend Integration

### Contract Service (contractService.js)

#### New Methods

```javascript
// Get a specific SLA contract instance
getSLAContract(slaAddress)

// Accept an SLA offer
async acceptSLA(slaAddress)

// Decline an SLA offer
async declineSLA(slaAddress)

// Deposit client funds
async depositClientFunds(slaAddress, amount)

// Get SLA details from contract
async getSLADetails(slaAddress)

// Get all SLAs from factory
async getSLAList()
```

#### Usage Example

```javascript
import contractService from "../services/contractService";

// Initialize provider
await contractService.initializeProvider();

// Accept an SLA
try {
  const txHash = await contractService.acceptSLA("0xSLAContractAddress");
  console.log("Accepted! Transaction:", txHash);
} catch (error) {
  console.error("Failed to accept:", error);
}
```

### ABI Definition (abi.js)

Two ABIs are defined:

1. **SLA_CONTRACT_ABI** - For individual SLA contract interactions
   - Functions: acceptSLA, declineSLA, depositClientFunds, updateMetric
   - Events: ProviderAccepted, ProviderDeclined, MetricUpdated, FundsDistributed

2. **SLA_FACTORY_ABI** - For creating new SLAs
   - Functions: createSLA, getSLACount, getSLAByIndex
   - Events: SLACreated

## Backend Integration

### SLA Routes (slaRoutes.js)

#### POST /api/sla
Create a new SLA (records in database before blockchain call)
```javascript
{
  provider: "0x...",
  metric: "Uptime",
  threshold: 99.5,
  duration: 2592000,
  clientPayment: "10",
  providerStake: "5"
}
```

#### POST /api/sla/events
Record SLA events from blockchain transactions
```javascript
{
  slaAddress: "0x...",
  eventType: "PROVIDER_ACCEPTED",
  provider: "0x...",
  timestamp: "2024-01-20T10:30:00Z"
}
```

#### GET /api/sla/list
Get all SLAs for the authenticated user (queries database)

#### GET /api/sla/:slaId
Get SLA details with metrics and compliance summary

#### GET /api/sla/:slaId/history
Get event history for an SLA

### Database Schema

#### sla_records table
```sql
- sla_address (PK)
- client_address
- provider_address
- metric_name
- threshold
- payment_amount
- provider_stake
- status (CREATED, FUNDED, ACTIVE, BREACHED, SUCCESS, DECLINED)
- created_at
- settled_at
- settlement_status
```

#### sla_events table
```sql
- id (PK)
- sla_address (FK)
- event_type (PROVIDER_ACCEPTED, PROVIDER_DECLINED, CLIENT_FUNDED, etc.)
- event_description
- actor_address
- metadata (JSON)
- created_at
```

## Provider Dashboard Implementation

### UI Flow

1. **Load Provider SLAs**
   - Fetches list from contract service
   - Categorizes by status (PENDING, ACTIVE)
   - Displays in two sections

2. **Review Pending SLA**
   - Click "Review" button
   - Opens dialog with terms and warnings
   - Shows stake amount at risk

3. **Accept SLA**
   - Calls `contractService.acceptSLA()`
   - Waits for transaction confirmation (`tx.wait()`)
   - Moves SLA from pending to active
   - Records event in backend

4. **Decline SLA**
   - Calls `contractService.declineSLA()`
   - Waits for transaction confirmation
   - Removes SLA from pending list
   - Returns client funds

### Error Handling

- User-friendly error messages
- Loading states during transactions
- Fallback to mock data if contract calls fail
- Transaction hash displayed on success

## Testing Workflow

### Prerequisites

1. Start Hardhat node:
```bash
npm run dev:contracts
```

2. Start backend:
```bash
npm run dev:backend
```

3. Start frontend:
```bash
npm run dev:frontend
```

4. Connect MetaMask to LocalHost:8545 (Chain ID: 31337)

### Test Provider Accept/Decline Flow

1. **Switch to Provider Account**
   - Use account #1 in MetaMask (0x70997970C51812e339D9B73b0245ad59)

2. **Create SLA (as Client)**
   - Switch to account #0
   - Go to Create SLA page
   - Fill form: metric, threshold, duration, amounts
   - Click "Create"
   - Wait for transaction confirmation

3. **Accept SLA (as Provider)**
   - Switch to account #1 (provider)
   - Go to Provider Dashboard
   - Click "Review" on pending SLA
   - Click "Accept & Stake"
   - Confirm MetaMask transaction
   - Monitor console for blockchain confirmation

4. **Verify Blockchain Update**
   - Check smart contract status changed to FUNDED (1)
   - Check backend database recorded event
   - Check frontend moved SLA to active list

### Test Provider Decline Flow

1. Create new SLA (as client, account #0)

2. Switch to provider account (#1)

3. Click "Review" on pending SLA

4. Click "Decline" button

5. Confirm MetaMask transaction

6. Verify:
   - Client funds returned
   - SLA removed from pending list
   - Backend recorded PROVIDER_DECLINED event
   - Database updated with DECLINED status

## Event Flow

### Provider Accepts SLA

```
User clicks "Accept & Stake"
    ↓
ContractService.acceptSLA(slaAddress)
    ↓
ethers.BrowserProvider.getSigner()
    ↓
slaContract.acceptSLA()
    ↓
MetaMask signs transaction
    ↓
Transaction broadcast to Hardhat
    ↓
Smart contract updates status to FUNDED
    ↓
Emits ProviderAccepted event
    ↓
tx.wait() confirms
    ↓
Frontend updates UI
    ↓
Backend recordEvent() called
    ↓
Database stores event
    ↓
User sees success message
```

## Debugging

### Common Issues

1. **"Contract not found" error**
   - Verify VITE_CONTRACT_ADDRESS in .env matches deployed factory
   - Check Hardhat node is running
   - Verify contract ABI is correct

2. **"User denied transaction"**
   - User cancelled MetaMask popup
   - Check MetaMask has selected correct account
   - Verify sufficient funds for gas

3. **"Transaction reverted"**
   - Check smart contract require() conditions
   - Verify account has correct role (only provider can accept)
   - Check SLA status is CREATED before accepting

4. **Frontend doesn't update after tx**
   - Check tx.wait() completes successfully
   - Verify state update logic in handlers
   - Check browser console for errors

### Debug Commands

```bash
# Check deployed contract
npx hardhat run scripts/deploy.js --network localhost

# Get contract state
npx hardhat console --network localhost
> const SLA = await ethers.getContractAt("SLAContract", "0x...")
> const status = await SLA.status()
> console.log("Status:", status.toString())

# Monitor blockchain
npm run dev:contracts (watch for transaction logs)

# Check backend logs
DEBUG=* npm run dev:backend
```

## Next Steps

1. **Real-time Updates** - Implement WebSocket for live SLA status
2. **ML Classification** - Add error classification (Green/Yellow/Red)
3. **Compliance Aggregation** - Hourly compliance summary job
4. **Email Notifications** - Alert on SLA breaches
5. **Production Deployment** - Docker setup and deployment

## Code References

- **Smart Contracts**: `/contracts/contracts/SLAContract.sol`
- **Contract Service**: `/frontend/src/services/contractService.js`
- **Provider Dashboard**: `/frontend/src/pages/ProviderDashboard.jsx`
- **ABI Definition**: `/frontend/src/contracts/abi.js`
- **Backend Routes**: `/backend/src/routes/slaRoutes.js`
- **Database**: `/backend/src/db.js`

## Environment Variables

### Frontend (.env)
```
VITE_CONTRACT_ADDRESS=0x0165878A594ca255338adfa4d48449f69242Eb8F
```

### Backend (.env)
```
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=parametric_sla
```

### Hardhat Network
- RPC URL: http://127.0.0.1:8545
- Chain ID: 31337
- 20 test accounts with 10000 ETH each
