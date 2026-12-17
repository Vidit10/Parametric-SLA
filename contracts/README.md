# Smart Contracts

Hardhat project containing the Solidity contracts for the Parametric SLA DApp.

## Contracts

### SLAContract.sol

Escrow contract for a single SLA.

- **State machine**: `CREATED -> FUNDED -> ACTIVE -> BREACHED | SUCCESS | DISPUTED -> RESOLVED`, plus
  `DECLINED` when the provider declines the offer.
- **Escrow**: the client deposits `clientPayment`, the provider deposits `providerStake`. Both are held
  by the contract until settlement.
- **Metrics**: only the arbitrator (the factory owner / oracle signer) can call `updateMetric`. A value
  below `threshold` counts as a breach.
- **Settlement**: `BREACH_THRESHOLD` (3) consecutive breaches settle in favour of the client; the
  deadline settles in favour of the provider. Settlement is single-execution and guarded against
  reentrancy.
- **Disputes**: either party can call `initiateSLADispute` while the SLA is active; the arbitrator
  resolves it with `resolveDispute` or `adminSettle`.
- **Emergency controls**: `emergencyPause` (client, provider or arbitrator) and `emergencyResume`
  (client or arbitrator).

Key functions:

| Function | Caller | Purpose |
| --- | --- | --- |
| `depositClientFunds()` | Client | Deposit the service payment |
| `depositProviderStake()` | Provider | Deposit the stake |
| `acceptSLA()` | Provider | Accept and deposit the stake in one transaction |
| `declineSLA()` | Provider | Decline and refund the client |
| `updateMetric(uint256)` | Arbitrator | Submit a metric reading |
| `checkBreach()` | Anyone | Settle as breached if the breach threshold is met |
| `checkDeadline()` | Anyone | Settle as successful once the period has elapsed |
| `initiateSLADispute(string)` | Client or provider | Open a dispute |
| `resolveDispute(bool)` | Arbitrator | Resolve a pending dispute |
| `adminSettle(bool, string)` | Arbitrator | Override settlement for an active or disputed SLA |
| `emergencyPause()` / `emergencyResume()` | Parties / arbitrator | Pause or resume metric updates |

### SLAFactory.sol

Deploys `SLAContract` instances, records the caller as client and the factory owner as arbitrator, and
indexes SLAs per participant (`userSLAs`). `createSLA` validates the provider address, metric, duration
and escrow amounts.

## Commands

```bash
npm install
npm run compile          # compile contracts
npm run test             # run the contract test suite
npm run node             # local Hardhat node on port 8545
npm run deploy:ganache   # deploy to Ganache Desktop (127.0.0.1:7545)
npm run deploy:localhost # deploy to a local Hardhat node
npm run deploy:sepolia   # deploy to Sepolia
npm run deploy:amoy      # deploy to Polygon Amoy
npm run export:abi       # copy ABIs into frontend/src/contracts
```

## Configuration

Copy `.env.example` to `.env` and fill in the values for the network you are targeting. See the root
README for the full variable reference.

## Deployment output

`scripts/deploy.js` prints the deployed `SLAFactory` address and writes `contracts/deployments.json`
(git-ignored). Update `frontend/.env` (`VITE_CONTRACT_ADDRESS`) and `backend/.env`
(`SLA_FACTORY_ADDRESS`) with the address.

## Tests

`test/SLAContract.test.js` covers factory validation, funding flows, access control on metric
submission, breach and deadline settlement, dispute resolution, admin settlement, pause controls and
arbitrator locking.
