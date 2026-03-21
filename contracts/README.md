# Smart Contracts

Solidity smart contracts for the Parametric SLA DApp using Hardhat.

## Contracts

### SLAContract.sol

Main contract that handles:

- SLA state management
- Client fund deposits (escrow)
- Provider stake deposits
- Metric updates from Oracle
- Condition evaluation
- Fund settlement on breach or success

**State Machine:**

```
CREATED → FUNDED → ACTIVE → (BREACHED | SUCCESS)
```

**Key Functions:**

- `depositClientFunds()` - Client deposits payment
- `depositProviderStake()` - Provider deposits collateral
- `updateMetric(uint256 _value)` - Oracle submits metrics
- `evaluateCondition()` - Check if SLA is violated
- `checkDeadline()` - Settle SLA on success
- `settleSLABreach()` - Distribute funds on breach
- `settleSLASuccess()` - Distribute funds on success

### SLAFactory.sol

Factory contract for creating new SLA instances:

- `createSLA(...)` - Deploy new SLA contract
- `getDeployedSLAs()` - Get all created SLAs
- `getSLACount()` - Get total SLA count

## Setup

```bash
npm install
```

## Compilation

```bash
npm run compile
```

Or using Hardhat directly:

```bash
npx hardhat compile
```

## Testing

```bash
npm run test
```

## Local Node

```bash
npm run node
```

Starts a Hardhat node on `http://localhost:8545`.

## Deployment

### To local Hardhat node:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

### Configuration

Create `.env` file:

```
PRIVATE_KEY=your_private_key
RPC_URL=http://localhost:8545
```

## Contract ABI Export

After deployment, ABIs are automatically generated in `artifacts/contracts/`.

Copy to frontend:

```bash
cp artifacts/contracts/SLAFactory.sol/SLAFactory.json ../frontend/src/contracts/abi/
cp artifacts/contracts/SLAContract.sol/SLAContract.json ../frontend/src/contracts/abi/
```

## Gas Estimation

Approximate gas costs:

- SLA Creation: ~150,000 gas
- Metric Update: ~50,000 gas
- Fund Settlement: ~80,000 gas

## Security Notes

- Use OpenZeppelin contracts for production (not included in template)
- Consider adding access control (only Oracle can call updateMetric)
- Add reentrancy guards for fund transfers
- Implement events for off-chain verification
