# Parametric SLA Backend - Oracle Service

Node.js Oracle service that monitors SLA contracts and updates metrics.

## Setup

```bash
npm install
```

## Configuration

Copy `.env.example` to `.env` and fill in values:

```
RPC_URL=http://localhost:8545
ORACLE_PRIVATE_KEY=your_private_key
SLA_FACTORY_ADDRESS=deployed_factory_address
ORACLE_ENABLED=true
```

## Running

```bash
npm run dev
```

## Features

- **Blockchain Connection**: Connects to local/remote Ethereum node
- **SLA Monitoring**: Watches all active SLA contracts
- **Metric Fetching**: Simulates fetching uptime, temperature, latency metrics
- **Contract Updates**: Periodically submits metrics to smart contracts
- **Event Listening**: Monitors and responds to contract events
- **Logging**: Winston logger with file and console output

## Architecture

### Key Components

1. **oracle.js**: Main orchestrator
2. **dataProvider.js**: Fetches external data
3. **contractInteraction.js**: Handles blockchain operations
4. **logger.js**: Logging configuration

## Workflow

```
Oracle.start()
  ├─ Initialize blockchain connection
  ├─ Get all active SLAs
  └─ For each SLA:
      ├─ Set up metric fetching task (every 30s)
      ├─ Watch contract events
      └─ Handle SLA updates/breaches
```

## Logs

Logs are written to `logs/` directory:

- `oracle.log` - All messages
- `oracle-error.log` - Errors only
