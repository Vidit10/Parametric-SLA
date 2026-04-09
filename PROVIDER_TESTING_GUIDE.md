# Quick Testing Guide - Provider Accept/Decline Flow

## 5-Minute Setup

```bash
# Terminal 1: Start Hardhat blockchain
npm run dev:contracts

# Terminal 2: Start backend
npm run dev:backend

# Terminal 3: Start frontend  
npm run dev:frontend
```

## MetaMask Setup (One-time)

1. Open MetaMask
2. Click network dropdown → Add Custom Network
3. Enter:
   - Network Name: Hardhat LocalHost
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 31337
4. Add test account: `0x0165878A594ca255338adfa4d48449f69242Eb8F` as custom token

## Test Scenario: Provider Accepts SLA

### Step 1: Client Creates SLA
**Account**: #0 (0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266)

1. Go to http://localhost:3000/create-sla
2. Fill form:
   - Provider: Copy provider address (see Account #1 below)
   - Metric: "Uptime %"
   - Threshold: 99.5
   - Duration: 30 (days)
   - Client Payment: 10 (ETH)
   - Provider Stake: 5 (ETH)
3. Click "Create SLA"
4. Confirm MetaMask transaction
5. Wait for blockchain confirmation
6. **Expected**: Toast message "SLA created successfully"

### Step 2: Switch to Provider Account
**Account**: #1 (0x70997970C51812e339D9B73b0245ad59c1ddd64c)

1. Click MetaMask → Select different account
2. Choose "Account 1" or manually enter:
   ```
   0x70997970C51812e339D9B73b0245ad59c1ddd64c
   ```

### Step 3: Provider Reviews Pending SLA
1. Go to http://localhost:3000/provider-dashboard
2. **Expected**: Pending SLAs section shows new SLA
3. Click "Review" button
4. Dialog opens showing:
   - Metric: "Uptime %"
   - Threshold: 99.5%
   - Payment: 10 ETH
   - Stake: 5 ETH (amount at risk)

### Step 4: Provider Accepts SLA
1. Click "Accept & Stake" button
2. MetaMask popup appears
3. Review transaction details:
   - Function: acceptSLA()
   - Gas estimate: ~150,000-200,000
4. Click "Confirm" in MetaMask
5. **Wait**: Transaction being mined (5-10 seconds)
6. **Expected**: 
   - Toast message: "SLA accepted successfully! Transaction: 0x..."
   - SLA moves from "Pending" to "Active" section
   - Dialog closes

### Step 5: Verify Blockchain State
**In browser console** (F12):
```javascript
// Get contract instance
const contractAddress = "0x0165878A594ca255338adfa4d48449f69242Eb8F";
// Status should be 1 (FUNDED)
```

**In backend logs**:
```
Recording event for SLA 0x...: PROVIDER_ACCEPTED
Event recorded successfully
```

**In PostgreSQL**:
```sql
-- Check SLA status
SELECT sla_address, status FROM sla_records LIMIT 1;
-- Should show: status = 'FUNDED'

-- Check event recorded
SELECT * FROM sla_events ORDER BY created_at DESC LIMIT 1;
-- Should show: event_type = 'PROVIDER_ACCEPTED'
```

## Test Scenario: Provider Declines SLA

### Step 1: Create New SLA (as Client #0)
Same as above, create a new SLA

### Step 2: Switch to Provider (Account #1)

### Step 3: Open Provider Dashboard
Go to http://localhost:3000/provider-dashboard
New pending SLA should appear

### Step 4: Decline SLA
1. Click "Review" button
2. In dialog, click "Decline" button
3. MetaMask popup appears
4. Confirm transaction
5. **Expected**:
   - Toast: "SLA declined successfully!"
   - SLA disappears from pending list
   - Client funds returned

### Step 5: Verify Client Funds Returned
**Switch back to Client Account #0**:
1. Check MetaMask balance increased by 10 ETH (roughly, minus gas)
2. Confirm in Provider Dashboard that SLA is gone

## Accounts Reference

| Account | Address | Balance | Role |
|---------|---------|---------|------|
| #0 | 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 | 10000 ETH | Client |
| #1 | 0x70997970C51812e339D9B73b0245ad59c1ddd64c | 10000 ETH | Provider |
| #2 | 0x3C44CdDdB6a900c6671B362144b6B3c42a36b09e | 10000 ETH | Provider 2 |
| #3+ | ... | 10000 ETH | Various |

*All accounts pre-funded by Hardhat with 10000 ETH each*

## Troubleshooting

### Issue: "MetaMask can't connect"
**Solution**: 
- Make sure Hardhat node running on http://127.0.0.1:8545
- Switch MetaMask to "Hardhat LocalHost" network
- Try reconnecting: Settings → Advanced → Clear activity data

### Issue: "Contract not found"
**Solution**:
- Verify VITE_CONTRACT_ADDRESS in `/frontend/.env`
- Contract should be deployed to: `0x0165878A594ca255338adfa4d48449f69242Eb8F`
- Restart frontend: `npm run dev:frontend`

### Issue: "Transaction reverted"
**Solution**:
- Check account is #1 (provider) when accepting
- Check SLA status is CREATED (0) before accepting
- Ensure sufficient gas (usually auto-estimated)

### Issue: "Pending SLAs not showing"
**Solution**:
- Refresh page (Cmd+R)
- Check browser console (F12) for errors
- Check MetaMask has correct account selected
- Verify contract address matches

## Success Indicators

✅ **Accept Success**:
- Toast message shows transaction hash
- SLA moves to Active section
- Backend logs show event recorded
- Database updated with new status
- MetaMask shows "Contract Interaction" in activity

✅ **Decline Success**:
- Toast message shows transaction hash
- SLA disappears from Pending
- Client balance increases (~10 ETH)
- Backend logs show PROVIDER_DECLINED event
- Database shows DECLINED status

## Next Tests

Once accept/decline works:

1. **Deposit Client Funds** - Test depositClientFunds()
2. **Deposit Provider Stake** - Test depositProviderStake()
3. **Update Metrics** - Test updateMetric() from oracle
4. **Check Breach** - Test SLA status changes to BREACHED
5. **Settle SLA** - Test fund distribution

## Command Reference

```bash
# View contract deployment
npx hardhat run scripts/deploy.js --network localhost

# Connect to Hardhat console
npx hardhat console --network localhost

# Check account balance
> const balance = await ethers.provider.getBalance("0xf39Fd...")
> ethers.formatEther(balance)

# Send test transaction
> const signer = await ethers.getSigner()
> const tx = await signer.sendTransaction({ to: "0x...", value: ethers.parseEther("1") })
> await tx.wait()

# Exit console
.exit
```

## Logs to Monitor

**Terminal 1 (Hardhat)**:
- Watch for: "Contract deployed to:" 
- Watch for: Transaction mining logs

**Terminal 2 (Backend)**:
```
Recording event for SLA 0x...: PROVIDER_ACCEPTED
Event: {
  slaAddress: '0x...',
  eventType: 'PROVIDER_ACCEPTED',
  ...
}
```

**Browser Console (F12)**:
- Watch for: "acceptSLA() called"
- Watch for: "Transaction hash:"
- Watch for: Error messages in red

## Screenshot Checkpoints

After each major step, verify:

1. ✓ Provider Dashboard shows Pending SLA
2. ✓ Dialog opens with correct terms
3. ✓ MetaMask popup appears
4. ✓ Transaction hash in toast message
5. ✓ SLA moves to Active section
6. ✓ No error messages in console

## Support

If tests fail:
1. Check all three services running
2. Verify MetaMask connected to localhost:8545
3. Check browser console for JavaScript errors
4. Check backend logs for database errors
5. Restart all services and try again
