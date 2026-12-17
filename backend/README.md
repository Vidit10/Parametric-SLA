# Backend

Node.js service providing the REST API, WebSocket server and oracle for the Parametric SLA DApp.

## Components

- `src/server.js` - Express API and WebSocket server (port 3001 by default)
- `src/index.js` - standalone oracle process
- `src/oracle.js` - monitors active SLAs, submits metric readings and triggers deadline settlement
- `src/contractInteraction.js` - ethers.js wrapper used by the oracle
- `src/blockchain.js` - shared provider, signer, contract factories and ABIs
- `src/db.js` - JSON file database (`data/db.json`)
- `src/routes/` - REST endpoints
- `src/middleware/` - JWT authentication and error handling
- `src/websocket.js` - real-time subscriptions and broadcasts

## Running

```bash
npm install
cp .env.example .env    # configure RPC_URL, ORACLE_PRIVATE_KEY, SLA_FACTORY_ADDRESS, JWT_SECRET
npm run server          # REST API + WebSocket
npm run dev             # oracle process
npm run dev:all         # both in one process (used by the Docker image)
npm test                # node --test suites
```

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `RPC_URL` | `http://127.0.0.1:7545` | JSON-RPC endpoint |
| `CHAIN_ID` | `1337` | Chain id (informational) |
| `ORACLE_PRIVATE_KEY` | - | Oracle signer; must be the `SLAFactory` deployer |
| `SLA_FACTORY_ADDRESS` | - | Deployed `SLAFactory` address |
| `ORACLE_ENABLED` | `true` | Set to `false` to disable the oracle loop |
| `ORACLE_INTERVAL` | `30000` | Metric submission interval (ms) |
| `DEADLINE_CHECK_INTERVAL` | `60000` | Deadline check interval (ms) |
| `API_PORT` | `3001` | REST/WebSocket port |
| `CORS_ORIGIN` | `*` | Allowed origins (comma separated) |
| `JWT_SECRET` | dev default | Token signing secret; change for shared deployments |
| `ADMIN_ADDRESSES` | - | Comma-separated admin wallet addresses |
| `LOG_LEVEL` | `info` | Winston log level |

## API

All endpoints except `/health`, `/api/auth/*` and the metric read endpoints require a `Bearer` token
obtained from `/api/auth/wallet-login`.

### Authentication

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/auth/wallet-message/:address` | Issue a single-use login challenge (5 minute TTL) |
| POST | `/api/auth/wallet-login` | Verify the signature and issue a JWT |
| POST | `/api/auth/verify` | Validate a token |
| POST | `/api/auth/refresh` | Issue a new token |

### SLAs

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/sla/list` | SLAs for the authenticated wallet |
| GET | `/api/sla/list-all` | All SLAs (admin) |
| POST | `/api/sla` | Persist an SLA created on-chain |
| POST | `/api/sla/resolve-address` | Resolve a pending record to its contract address |
| POST | `/api/sla/events` | Record a lifecycle event and update status |
| GET | `/api/sla/:slaId` | SLA details with metrics and compliance |
| GET | `/api/sla/:slaId/history` | Event history |
| POST | `/api/sla/:slaId/check-deadline` | Trigger deadline settlement |
| POST | `/api/sla/:slaId/check-breach` | Trigger breach settlement |
| POST | `/api/sla/:slaId/admin-settle` | Admin settlement (admin) |
| GET | `/api/sla/:slaId/settlement` | Settlement overview |
| DELETE | `/api/sla/:slaId` | Delete an unaccepted SLA (creator only) |

### Metrics

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/metrics/submit` | Submit a reading on-chain (authenticated) |
| POST | `/api/metrics/batch` | Submit up to 100 readings (authenticated) |
| GET | `/api/metrics/:slaAddress` | Recent readings |
| GET | `/api/metrics/:slaAddress/range` | Readings in a time range |
| GET | `/api/metrics/:slaAddress/summary` | Hourly compliance summary |
| GET | `/api/metrics/:slaAddress/status` | Current status and recent activity |

### Oracle

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/oracle/status` | Signer address, balance and SLA counts |
| GET | `/api/oracle/config` | Effective configuration |
| GET | `/api/oracle/balance` | Oracle wallet balance |

### ESP32 devices

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/esp32/register` | Register a device (SLA party, authenticated) |
| POST | `/api/esp32/data` | Submit a reading (`X-API-Key`) |
| POST | `/api/esp32/batch` | Submit buffered readings (`X-API-Key`) |
| GET | `/api/esp32/status/:deviceId` | Device status |

## WebSocket

Connect to `ws://<host>:<port>` and send JSON messages:

- `{ "type": "SUBSCRIBE_SLA", "slaAddress": "0x...", "userId": "..." }`
- `{ "type": "UNSUBSCRIBE_SLA", "slaAddress": "0x..." }`
- `{ "type": "PING" }`

Broadcast message types: `METRIC_UPDATE`, `SLA_STATUS_CHANGED`, `SLA_BREACH`.

## Storage

Data is stored in `backend/data/db.json` with atomic writes and auto-increment counters. The file is
created automatically if missing. Set `DB_FILE_PATH` to use a different location (used by the tests).

## Oracle behaviour

- Every `ORACLE_INTERVAL` ms the oracle refreshes the list of active SLAs and submits one reading per
  active SLA, recording it in the database.
- Every `DEADLINE_CHECK_INTERVAL` ms it settles active SLAs whose period has elapsed.
- Readings are simulated around the SLA threshold for demonstration. Replace `generateMetricValue` in
  `src/oracle.js` with real data sources (see `src/dataProvider.js`).

## Docker

```bash
docker build -t parametric-sla-backend .
docker run -p 3001:3001 --env-file .env parametric-sla-backend
```
