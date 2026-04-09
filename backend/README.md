# Backend - Oracle Service & API Server

Node.js Express server that provides REST API, WebSocket updates, and Oracle functionality for monitoring and updating SLAs.

## 🎯 Overview

The backend handles:

- **REST API**: 6+ endpoints for SLA and metrics management
- **WebSocket Server**: Real-time updates to connected clients
- **Oracle Logic**: Monitors SLAs and submits metrics to contracts
- **Database**: PostgreSQL storage for events, metrics, and audit logs
- **ESP32 Integration**: Device registration and sensor data collection
- **Authentication**: API key validation and request authorization

## 🚀 Quick Start

### Install & Run

```bash
cd backend
npm install
npm run dev
```

Starts on `http://localhost:3001`

### Environment Setup

Create `.env`:

```
RPC_URL=http://localhost:8545
ORACLE_PRIVATE_KEY=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
SLA_FACTORY_ADDRESS=0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
ORACLE_ENABLED=true
ORACLE_INTERVAL=30000
DATABASE_URL=postgresql://user:password@localhost:5432/sla_db
PORT=3001
```

## 📁 Project Structure

```
src/
├── index.js              # Entry point, server setup
├── server.js             # Express app configuration
├── oracle.js             # Oracle monitoring logic
├── websocket.js          # WebSocket server & message handling
├── logger.js             # Logging configuration
│
├── routes/              # API endpoints
│   ├── metricsRoutes.js      # POST/GET metrics endpoints
│   ├── slaRoutes.js          # SLA management endpoints
│   ├── authRoutes.js         # Authentication endpoints
│   ├── oracleRoutes.js       # Oracle status endpoints
│   └── esp32Routes.js        # ESP32 device endpoints (optional)
│
├── middleware/          # Express middleware
│   ├── authMiddleware.js     # API key validation
│   ├── errorHandler.js       # Global error handling
│   └── corsMiddleware.js     # CORS configuration
│
├── utils/              # Utility functions
│   ├── logger.js       # Logging utility
│   ├── validators.js   # Input validation
│   └── helpers.js      # Common helpers
│
├── db/                 # Database
│   ├── schema.sql      # Database schema
│   └── connection.js   # PostgreSQL connection
│
└── config/            # Configuration
    └── oracle.config.js # Oracle settings
```

## 🔗 API Endpoints

### Metrics

```
POST   /api/metrics/submit          # Submit single metric
POST   /api/metrics/batch           # Batch submit metrics
GET    /api/metrics/:address        # Get SLA metrics
GET    /api/metrics/:address/compliance  # Compliance statistics
```

### SLA Management

```
POST   /api/sla/:slaId/check-deadline    # Check SLA deadline
GET    /api/sla/:slaId/settlement        # Get settlement details
GET    /api/sla/history/:slaId           # Get SLA history
```

### Oracle

```
GET    /api/oracle/status           # Get Oracle status
POST   /api/oracle/start            # Start Oracle service
POST   /api/oracle/stop             # Stop Oracle service
```

### ESP32 (Optional)

```
POST   /api/esp32/register          # Register new device
POST   /api/esp32/data              # Submit sensor data
POST   /api/esp32/batch             # Batch submit metrics
GET    /api/esp32/status/:deviceId  # Check device status
```

## 🛠️ Key Features

### Real-time Updates (WebSocket)

Messages sent to connected clients:

```
METRIC_UPDATE
├── slaId: string
├── value: number
└── timestamp: ISO string

STATUS_CHANGE
├── slaId: string
├── status: string (BREACHED, SUCCESS, etc)
└── timestamp: ISO string

BREACH_ALERT
├── slaId: string
├── breachType: string
└── details: object
```

### Oracle Monitoring

- Monitors active SLAs every 30 seconds
- Fetches metric data (simulated or real)
- Submits to blockchain via smart contract
- Listens for contract events
- Updates frontend via WebSocket

### Metrics Submission

- Single metric: `POST /api/metrics/submit`
- Batch (up to 100): `POST /api/metrics/batch`
- Validates against threshold
- Records in database
- Broadcasts via WebSocket

### Database Storage

Tables:
- `sla_contracts` - SLA metadata
- `metrics_data` - All metric readings
- `sla_events` - Audit trail
- `esp32_devices` - IoT device registry

## 📊 Example Usage

### Submit Single Metric

```bash
curl -X POST http://localhost:3001/api/metrics/submit \
  -H "Content-Type: application/json" \
  -d '{
    "slaAddress":"0x123...",
    "metricValue":98.5
  }'
```

### Batch Submit Metrics

```bash
curl -X POST http://localhost:3001/api/metrics/batch \
  -H "Content-Type: application/json" \
  -d '{
    "slaAddress":"0x123...",
    "metrics":[95.2, 97.8, 99.1, 98.3]
  }'
```

### Get SLA Metrics

```bash
curl http://localhost:3001/api/metrics/0x123...
```

Response:
```json
{
  "slaAddress": "0x123...",
  "metrics": [
    {"value": 98.5, "timestamp": "2024-01-15T10:30:00Z"},
    {"value": 97.2, "timestamp": "2024-01-15T10:31:00Z"}
  ],
  "compliance": 98.35,
  "status": "ACTIVE"
}
```

## 🔐 Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `RPC_URL` | http://localhost:8545 | Ethereum RPC endpoint |
| `ORACLE_PRIVATE_KEY` | - | Oracle account private key |
| `SLA_FACTORY_ADDRESS` | - | Deployed SLAFactory address |
| `ORACLE_ENABLED` | true | Enable/disable Oracle |
| `ORACLE_INTERVAL` | 30000 | Metric check interval (ms) |
| `DATABASE_URL` | - | PostgreSQL connection string |
| `PORT` | 3001 | Server port |
| `LOG_LEVEL` | info | Logging level |

### Oracle Configuration

In `config/oracle.config.js`:

```javascript
module.exports = {
  interval: process.env.ORACLE_INTERVAL || 30000,
  retryAttempts: 3,
  retryDelay: 5000,
  metricsPerSubmission: 5,
  gasPrice: ethers.utils.parseUnits("20", "gwei")
};
```

## 🗄️ Database Setup

Create PostgreSQL database:

```bash
createdb sla_db
psql sla_db < backend/db/schema.sql
```

Schema includes tables for:
- SLA contracts
- Metrics data
- Events/audit log
- ESP32 devices
- User accounts

## 📝 Logging

Logs written to `backend/logs/`:

- `oracle.log` - All messages
- `oracle-error.log` - Errors only

View logs:

```bash
tail -f backend/logs/oracle.log
```

## 🧪 Testing

### Manual Testing

1. **Create SLA** via frontend
2. **Check Oracle** monitoring:
   ```bash
   curl http://localhost:3001/api/oracle/status
   ```
3. **Submit Metric**:
   ```bash
   curl -X POST http://localhost:3001/api/metrics/submit ...
   ```
4. **Check Dashboard** for real-time update

### Unit Tests

```bash
npm run test
npm run test:coverage
```

## 🐛 Debugging

### Enable Debug Logs

```bash
DEBUG=* npm run dev
```

### Monitor WebSocket

Connect test client:

```javascript
const ws = new WebSocket('ws://localhost:3001');
ws.onmessage = (event) => {
  console.log('Message:', JSON.parse(event.data));
};
```

### Check Database

```bash
psql sla_db
SELECT * FROM metrics_data LIMIT 10;
SELECT * FROM sla_events ORDER BY created_at DESC;
```

## 🚀 Deployment

### Docker

```bash
docker build -t sla-backend .
docker run -p 3001:3001 \
  -e RPC_URL=... \
  -e ORACLE_PRIVATE_KEY=... \
  sla-backend
```

### Cloud (Heroku, AWS, etc)

1. Set environment variables
2. Deploy source code
3. PostgreSQL database (managed)
4. Monitor logs and metrics

## 📚 Learn More

- [Express.js Docs](https://expressjs.com/)
- [Ethers.js Docs](https://docs.ethers.org/)
- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
