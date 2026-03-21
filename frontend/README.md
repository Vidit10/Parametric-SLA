# Frontend Development

## Setup

```bash
npm install
```

## Running

```bash
npm run dev
```

The frontend will start on `http://localhost:3000`.

## Key Features

- SLA creation form
- Real-time SLA monitoring dashboard
- Provider acceptance interface
- Event listeners for contract updates
- Wallet connection (MetaMask)

## Components

### Pages

- **Dashboard**: Main SLA overview
- **CreateSLA**: Form to create new SLA

### Components

- **SLAList**: Display all SLAs
- **ProviderAccept**: Provider acceptance interface
- **EventListener**: Real-time contract event monitoring

### Services

- **contractService**: Ethers.js integration with smart contracts

### Store

- **slaStore**: Zustand state management

## Environment Variables

Create `.env.local`:

```
REACT_APP_CONTRACT_ADDRESS=0x...
REACT_APP_RPC_URL=http://localhost:8545
```

## Building

```bash
npm run build
```
