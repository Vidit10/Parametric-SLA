# Smart Contracts - Solidity SLA Logic

Hardhat-based smart contracts for managing Parametric SLAs on the Ethereum blockchain.

## 🎯 Overview

The smart contracts implement:

- **SLAContract**: Individual SLA instance with state machine, escrow, metrics, and settlement
- **SLAFactory**: Factory pattern to deploy new SLA contracts
- **State Machine**: CREATED → FUNDED → ACTIVE → BREACHED/SUCCESS → SETTLED
- **Escrow Management**: Multi-signature fund management with conditional release

## 🚀 Quick Start

### Install & Compile

```bash
cd contracts
npm install
npx hardhat compile
```

### Run Local Node

```bash
npm run node
```

Starts Hardhat node on `http://localhost:8545`

### Deploy Contracts

```bash
npx hardhat run scripts/deploy.js --network localhost
```

## 📁 Project Structure

```
contracts/
├── contracts/
│   ├── SLAContract.sol      # Main SLA contract
│   └── SLAFactory.sol       # Factory for creating SLAs
│
├── scripts/
│   ├── deploy.js            # Deployment script
│   └── interact.js          # Contract interaction examples
│
├── test/
│   └── SLAContract.test.js  # Unit tests
│
├── artifacts/               # Compiled contracts (generated)
├── hardhat.config.js        # Hardhat configuration
└── .env                     # Environment variables
```

## 🔐 Smart Contract Design

### SLAContract.sol

Main contract managing individual SLAs.

**State Variables:**

```solidity
enum SLAStatus { CREATED, FUNDED, ACTIVE, BREACHED, SUCCESS, SETTLED }

struct SLA {
    address client;
    address provider;
    uint256 clientFunds;
    uint256 providerStake;
    string metric;
    uint256 threshold;
    uint256 duration;
    uint256 createdAt;
    uint256 lastMetric;
    SLAStatus status;
}
```

**Key Functions:**

| Function | Role | Purpose |
|----------|------|---------|
| `acceptSLA()` | Provider | Accept SLA offer, provider deposits stake |
| `declineSLA()` | Provider | Decline SLA, client gets refund |
| `depositClientFunds()` | Client | Deposit payment into escrow |
| `updateMetric(uint256 _value)` | Oracle | Submit latest metric value |
| `checkBreach()` | Public | Evaluate if metric violates threshold |
| `checkDeadline()` | Public | Check if SLA duration expired |
| `settleSLABreach()` | Contract | Distribute funds on breach |
| `settleSLASuccess()` | Contract | Distribute funds on success |

**State Transitions:**

```
CREATED
    ↓ (provider accepts)
FUNDED (both deposit)
    ↓ (deposits verified)
ACTIVE (monitoring metrics)
    ├→ BREACHED (metric below threshold)
    │   ↓
    │   SETTLED (funds distributed)
    │
    └→ SUCCESS (duration passed, no breach)
        ↓
        SETTLED (funds distributed)
```

### SLAFactory.sol

Factory pattern for creating new SLA contracts.

**Functions:**

```solidity
function createSLA(
    address provider,
    string memory metric,
    uint256 threshold,
    uint256 duration,
    uint256 clientPayment
) public returns (address)
    // Deploys new SLAContract instance

function getDeployedSLAs() public view returns (address[])
    // Get all SLAs created by caller

function getSLACount() public view returns (uint256)
    // Get total SLA count
```

## 🧪 Testing

### Run All Tests

```bash
npm run test
```

### Run Specific Test

```bash
npx hardhat test --grep "test_name"
```

### Test Coverage

```bash
npm run test:coverage
```

### Manual Testing in Hardhat Console

```bash
npx hardhat console --network localhost
```

Then in console:

```javascript
const SLAFactory = await ethers.getContractFactory("SLAFactory");
const factory = await SLAFactory.deploy();
await factory.deployed();
console.log("Factory deployed to:", factory.address);
```

## 📦 Deployment

### To Local Hardhat

```bash
npx hardhat run scripts/deploy.js --network localhost
```

Output:
```
✅ SLAFactory deployed to: 0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
✅ Sample SLA created at: 0x...
```

### To Testnet (Sepolia)

Configure in `hardhat.config.js`:

```javascript
sepolia: {
  url: process.env.RPC_URL,
  accounts: [process.env.PRIVATE_KEY]
}
```

Then:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### To Mainnet

⚠️ **Use extreme caution!** Test thoroughly first.

```bash
npx hardhat run scripts/deploy.js --network mainnet
```

## 🔧 Configuration

### hardhat.config.js

Key settings:

```javascript
module.exports = {
  solidity: "0.8.20",
  networks: {
    localhost: {
      url: "http://127.0.0.1:8545"
    },
    hardhat: {
      chainId: 31337
    }
  }
};
```

### Environment Variables (.env)

```
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
RPC_URL=http://localhost:8545
```

## 📤 Export ABIs

After compilation, copy ABIs to frontend:

```bash
cp artifacts/contracts/SLAFactory.sol/SLAFactory.json ../frontend/src/contracts/abi/
cp artifacts/contracts/SLAContract.sol/SLAContract.json ../frontend/src/contracts/abi/
```

Frontend uses these for Ethers.js interactions.

## 🔍 Contract Interactions

### Using Ethers.js

```javascript
const provider = new ethers.providers.JsonRpcProvider("http://localhost:8545");
const signer = provider.getSigner();

const factory = new ethers.Contract(
  factoryAddress,
  SLAFactoryABI,
  signer
);

// Create SLA
const tx = await factory.createSLA(
  providerAddress,
  "Uptime %",
  9950,  // 99.5%
  2592000,  // 30 days in seconds
  ethers.utils.parseEther("100")  // 100 tokens
);

const receipt = await tx.wait();
console.log("SLA created at:", receipt.events[0].args.slaAddress);
```

## 🐛 Debugging

### View Contract State

```bash
npx hardhat console --network localhost
```

```javascript
const sla = await ethers.getContractAt("SLAContract", "0x...");
const status = await sla.getStatus();
console.log("Status:", status);
```

### Listen for Events

```javascript
factory.on("SLACreated", (slaAddress, client, provider, event) => {
  console.log("New SLA created:", slaAddress);
});
```

### Test Specific Scenario

```bash
npx hardhat test --grep "should detect breach"
```

## 📊 Gas Estimates

Approximate gas usage:

| Function | Gas |
|----------|-----|
| Deploy Factory | 450,000 |
| Create SLA | 850,000 |
| Accept SLA | 60,000 |
| Update Metric | 55,000 |
| Settle SLA | 100,000 |

## 🚀 Production Checklist

- [ ] Contracts audited by security firm
- [ ] All tests passing
- [ ] Deployed to testnet first
- [ ] Verified on block explorer
- [ ] Environment variables secured
- [ ] Admin functions protected
- [ ] Emergency pause/resume working
- [ ] Event emission verified
- [ ] Documentation complete
- [ ] Mainnet deployment ready

## 📚 Learn More

- [Solidity Docs](https://docs.soliditylang.org/)
- [Hardhat Docs](https://hardhat.org/)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Ethereum Development](https://ethereum.org/en/developers/)

## 🔒 Security

- Contracts use Solidity 0.8.20 (SafeMath built-in)
- Checks-Effects-Interactions pattern
- ReentrancyGuard for critical functions
- Access control via modifiers
- Input validation on all functions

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
