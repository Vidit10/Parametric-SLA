# Quick Start: Provider Accept/Decline SLA Testing

## 5-Minute Setup

### Step 1: Start Services (3 terminals)

**Terminal 1 - Blockchain**
```bash
cd contracts && npm run dev
# Listens on http://127.0.0.1:8545
# Contract: 0x0165878A594ca255338adfa4d48449f69242Eb8F
```

**Terminal 2 - Backend**
```bash
cd backend && npm run dev
# Listens on http://127.0.0.1:3001
# Requires PostgreSQL running
```

**Terminal 3 - Frontend**
```bash
cd frontend && npm run dev
# Listens on http://127.0.0.1:3000
```

### Step 2: MetaMask Setup

1. Open MetaMask in browser
2. Click network dropdown → "Add Network"
3. Fill in:
   - Network Name: `LocalHost Hardhat`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`
4. Click Add
5. Switch to this network

### Step 3: Import Test Accounts

1. In MetaMask, click Account icon → "Import Account"
2. Use private key from terminal output:
   - Account 0: `0xac0974bec39a17e36ba4a6b4d238ff944bacb476caded732d6773182f81a96833`
   - Account 1: `0x59c6995e6f3789eca1bde2eddcabbb1742f7ee6f13d39fefc959d8269c5f0b6e` (Provider)

## Testing Flow

### Test 1: Create SLA (Client)

1. Open http://127.0.0.1:3000 in browser
2. Make sure Account 0 is selected in MetaMask
3. Navigate to "Create SLA" page
4. Fill form:
   - Provider Address: `0x70997970C51812e339D9B73b0245ad59d6BE14B3` (Account 1)
   - Metric: `Uptime`
   - Threshold: `99.5`
   - Duration: `2592000` (30 days in seconds)
   - Client Payment: `10` ETH
   - Provider Stake: `5` ETH
5. Click "Create SLA"
6. Confirm in MetaMask
7. Wait for blockchain confirmation (5-10 seconds)
8. See success message with transaction hash

### Test 2: Accept SLA (Provider)

1. Switch to Account 1 in MetaMask
2. Navigate to "Provider Dashboard"
3. You should see the SLA in "Pending SLAs" section
4. Click "Review" button
5. Review the terms:
   - Your Stake at Risk: 5 ETH
   - Payment for Success: 10 ETH
6. Click "Accept & Stake" button
7. Confirm in MetaMask
8. Wait for transaction confirmation
9. SLA should move to "Active SLAs" section
10. See transaction hash displayed

### Test 3: Decline SLA (Provider)

1. Create a new SLA as Client (Account 0)
2. Switch to Account 1 (Provider)
3. Go to Provider Dashboard
4. Click "Review" on pending SLA
5. Click "Decline" button
6. Confirm in MetaMask
7. SLA should disappear from pending list
8. Check that client funds were returned

## Verification

### In Browser Console
```javascript
// Check localStorage
console.log(localStorage.getItem('authToken'));

// Check pending SLAs
console.log(pendingSLAs);

// Check active SLAs
console.log(activeSLAs);
```

### In Terminal
```bash
# Check backend logs for event recording
grep "PROVIDER_ACCEPTED" logs/application.log

# Check database
psql -U postgres -d parametric_sla -c \
  "SELECT * FROM sla_records ORDER BY created_at DESC LIMIT 1;"

psql -U postgres -d parametric_sla -c \
  "SELECT * FROM sla_events ORDER BY created_at DESC LIMIT 5;"
```

### In MetaMask
1. Click Account → View Account Details
2. See transaction history
3. Click each transaction → View on Etherscan (shows state changes)

## Expected Results

| Action | Expected State |
|--------|-----------------|
| Create SLA | Status = CREATED (0) in contract |
| Accept SLA | Status = FUNDED (1), Provider stake locked |
| Decline SLA | Status = DECLINED (5), Client funds returned |

## Troubleshooting

### "MetaMask not installed"
- Install MetaMask browser extension
- Reload page

### "Please install a Web3 wallet"
- Make sure MetaMask is connected to LocalHost Hardhat network
- Check RPC URL is http://127.0.0.1:8545

### "Contract not found"
- Verify contract address in .env matches deployment
- Restart Hardhat: Kill terminal 1, run `npm run dev:contracts` again
- Check contracts compiled: `npm run build:contracts`

### "Insufficient funds"
- Make sure using Hardhat test account with 10000 ETH
- Check MetaMask shows ETH balance
- Fallback accounts if needed

### SLA not appearing in Provider Dashboard
- Check backend is running: `curl http://127.0.0.1:3001/api/sla/list`
- Check database: `psql -d parametric_sla -c "SELECT COUNT(*) FROM sla_records;"`
- Reload page (tries to fetch from contract first)

### Transaction stuck in MetaMask
- Reject and retry
- If stuck, restart MetaMask extension
- Check Hardhat logs for errors

## Advanced Testing

### Monitor Blockchain in Real-Time
```bash
# In terminal 1, watch Hardhat logs
# Shows every transaction and state change
```

### Debug Smart Contract State
```bash
# In new terminal
cd contracts && npx hardhat console --network localhost

// Get contract instance
const SLAFactory = await ethers.getContractAt("SLAFactory", 
  "0x0165878A594ca255338adfa4d48449f69242Eb8F");

// Get SLA count
const count = await SLAFactory.getSLACount();
console.log("Total SLAs:", count.toString());

// Get specific SLA
const slaAddress = await SLAFactory.getSLAByIndex(0);
const SLA = await ethers.getContractAt("SLAContract", slaAddress);
const status = await SLA.status();
console.log("Status:", status.toString()); // 0=CREATED, 1=FUNDED, etc.
```

### Backend Event Recording Check
```bash
# In new terminal
curl -H "Authorization: Bearer $TOKEN" \
  http://127.0.0.1:3001/api/sla/events \
  -d '{"slaAddress":"0x...","eventType":"TEST"}' \
  -H "Content-Type: application/json"
```

## Success Indicators

✅ **UI Level**
- Pending SLA appears in Provider Dashboard
- Click "Accept" → no errors in console
- SLA moves to Active section
- Transaction hash displays

✅ **Blockchain Level**
- MetaMask shows successful transaction
- Transaction count increments in Hardhat logs
- Gas used displayed in receipt

✅ **Backend Level**
- POST /api/sla/events receives call
- No errors in backend logs
- Event recorded in database

✅ **Database Level**
- `sla_records` has new entry
- `sla_events` has event record
- Status field updated correctly

## Next Steps

After successful testing:

1. **Test Metrics Collection** - Send metrics from Oracle
2. **Test SLA Breach** - Trigger breach condition
3. **Test Payment Distribution** - Settle SLA after duration
4. **Test WebSocket** - Real-time updates
5. **Load Testing** - Multiple SLAs and concurrent operations

## Key Files for Reference

- **Smart Contract**: `/contracts/contracts/SLAContract.sol`
- **Contract Service**: `/frontend/src/services/contractService.js`
- **Provider Dashboard**: `/frontend/src/pages/ProviderDashboard.jsx`
- **ABI Definition**: `/frontend/src/contracts/abi.js`
- **Backend Routes**: `/backend/src/routes/slaRoutes.js`
- **Database Models**: `/backend/src/db.js`

## Support

If stuck:
1. Check browser console for error messages
2. Check backend logs: `DEBUG=* npm run dev:backend`
3. Check Hardhat logs for transaction failures
4. Review BLOCKCHAIN_INTEGRATION_GUIDE.md for detailed architecture
