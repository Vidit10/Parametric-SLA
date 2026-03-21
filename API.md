# REST API DOCUMENTATION

Complete reference for the Parametric SLA DApp backend API.

## 📍 Base URL

**Development**: `http://localhost:5000`  
**Production**: `https://api.parametric-sla.com`

## 🔒 Authentication

All endpoints (except health/auth) require JWT token in header:

```
Authorization: Bearer eyJhbGc...token...here
```

### Get Token

#### 1. Email Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "role": "client"
}
```

**Response (200)**

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "email": "user@example.com",
    "role": "client",
    "id": "user@example.com"
  }
}
```

#### 2. Wallet Login

```http
GET /api/auth/wallet-message/:address
```

**Response (200)**

```json
{
  "message": "Sign this message to login to Parametric SLA DApp\n\nAddress: 0x1234...\nTimestamp: 2024-03-22T10:30:00Z\nNonce: abc123",
  "timestamp": "2024-03-22T10:30:00Z"
}
```

Then sign message and submit:

```http
POST /api/auth/wallet-login
Content-Type: application/json

{
  "address": "0x1234...5678",
  "signature": "0xsignature...",
  "message": "Sign this message..."
}
```

**Response (200)**

```json
{
  "success": true,
  "token": "eyJhbGc...",
  "user": {
    "address": "0x1234...5678",
    "role": "client"
  }
}
```

#### 3. Verify Token

```http
POST /api/auth/verify
Content-Type: application/json

{
  "token": "eyJhbGc..."
}
```

**Response (200)**

```json
{
  "success": true,
  "user": {
    "email": "user@example.com",
    "role": "client"
  }
}
```

#### 4. Refresh Token

```http
POST /api/auth/refresh
Content-Type: application/json

{
  "token": "eyJhbGc..."
}
```

**Response (200)**

```json
{
  "success": true,
  "token": "eyJhbGc...newtoken..."
}
```

---

## 📋 SLA Endpoints

### List User's SLAs

```http
GET /api/sla/list
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "count": 3,
  "slas": [
    {
      "id": "sla-001",
      "client": "0xabc...def",
      "provider": "0x1234...5678",
      "metric": "uptime",
      "threshold": 99.5,
      "status": "ACTIVE",
      "clientPayment": "10",
      "providerStake": "5",
      "createdAt": "2024-03-22T10:00:00Z"
    }
  ]
}
```

### Get SLA Details

```http
GET /api/sla/:slaId
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "sla": {
    "id": "sla-001",
    "client": "0xabc...def",
    "provider": "0x1234...5678",
    "metric": "uptime",
    "threshold": 99.5,
    "status": "ACTIVE",
    "currentMetricValue": 99.8,
    "avgMetricValue": 99.6,
    "totalBreaches": 2,
    "breachRate": 5.5,
    "metrics": [
      {
        "timestamp": 1710996600000,
        "value": 99.8,
        "breached": false
      }
    ]
  }
}
```

### Create SLA

```http
POST /api/sla/create
Authorization: Bearer <token>
Content-Type: application/json

{
  "provider": "0x1234...5678",
  "metric": "uptime",
  "threshold": 99.5,
  "duration": 2592000,
  "clientPayment": "10",
  "providerStake": "5"
}
```

**Response (200)**

```json
{
  "success": true,
  "message": "SLA created successfully",
  "sla": {
    "id": "sla-new-1710996600000",
    "client": "0xuser...address",
    "provider": "0x1234...5678",
    "metric": "uptime",
    "threshold": 99.5,
    "duration": 2592000,
    "clientPayment": "10",
    "providerStake": "5",
    "status": "CREATED",
    "createdAt": "2024-03-22T10:30:00Z"
  }
}
```

**Errors**

```json
{
  "error": "Missing required fields"
}
```

### Get SLA History

```http
GET /api/sla/:slaId/history
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "count": 4,
  "history": [
    {
      "timestamp": 1710996600000,
      "event": "SLA_CREATED",
      "details": "SLA contract created"
    },
    {
      "timestamp": 1710997800000,
      "event": "CLIENT_FUNDED",
      "details": "Client deposited 10 ETH"
    },
    {
      "timestamp": 1710999000000,
      "event": "PROVIDER_FUNDED",
      "details": "Provider staked 5 ETH"
    },
    {
      "timestamp": 1711000200000,
      "event": "SLA_ACTIVE",
      "details": "SLA is now active"
    }
  ]
}
```

### Initiate Dispute

```http
POST /api/sla/:slaId/dispute
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Provider didn't meet uptime requirements"
}
```

**Response (200)**

```json
{
  "success": true,
  "message": "Dispute initiated successfully",
  "disputeId": "dispute-1710996600000",
  "status": "PENDING"
}
```

---

## 📊 Metrics Endpoints

### Get Metrics

```http
GET /api/metrics/:slaId?limit=100&offset=0
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "slaId": "sla-001",
  "count": 4,
  "limit": 100,
  "offset": 0,
  "metrics": [
    {
      "timestamp": 1710996000000,
      "value": 99.5,
      "breached": false,
      "status": "OK"
    },
    {
      "timestamp": 1710996300000,
      "value": 98.2,
      "breached": true,
      "status": "BELOW_THRESHOLD"
    },
    {
      "timestamp": 1710996600000,
      "value": 99.8,
      "breached": false,
      "status": "OK"
    },
    {
      "timestamp": 1710996900000,
      "value": 99.7,
      "breached": false,
      "status": "OK"
    }
  ]
}
```

### Get Metrics Summary

```http
GET /api/metrics/:slaId/summary
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "summary": {
    "slaId": "sla-001",
    "totalMetrics": 150,
    "metricsAboveThreshold": 142,
    "metricsBelowThreshold": 8,
    "complianceRate": 94.67,
    "avgMetricValue": 99.45,
    "minMetricValue": 98.2,
    "maxMetricValue": 99.9,
    "breachCount": 8,
    "breachRate": 5.33,
    "lastUpdated": "2024-03-22T10:30:00Z"
  }
}
```

### Get Analytics

```http
GET /api/metrics/:slaId/analytics?period=7d
Authorization: Bearer <token>
```

**Query Parameters**

- `period`: `7d`, `30d`, `90d`, `360d` (default: `7d`)

**Response (200)**

```json
{
  "success": true,
  "analytics": {
    "slaId": "sla-001",
    "period": "7d",
    "timeframe": {
      "start": "2024-03-15T10:30:00Z",
      "end": "2024-03-22T10:30:00Z"
    },
    "performanceMetrics": {
      "availability": 94.67,
      "reliability": 98.5,
      "responseTime": 245,
      "errorRate": 1.5
    },
    "trends": [
      { "day": "Mon", "compliance": 92.5 },
      { "day": "Tue", "compliance": 94.2 },
      { "day": "Wed", "compliance": 95.1 },
      { "day": "Thu", "compliance": 93.8 },
      { "day": "Fri", "compliance": 96.2 },
      { "day": "Sat", "compliance": 95.5 },
      { "day": "Sun", "compliance": 94.67 }
    ],
    "overallScore": 94.67,
    "status": "HEALTHY"
  }
}
```

### Export Metrics

```http
GET /api/metrics/:slaId/export
Authorization: Bearer <token>
```

**Response (200) - CSV Format**

```csv
timestamp,value,breached,status
1710996000000,99.5,false,OK
1710996300000,98.2,true,BELOW_THRESHOLD
1710996600000,99.8,false,OK
1710996900000,99.7,false,OK
```

---

## 🤖 Oracle Endpoints

### Submit Metric (Oracle Only)

```http
POST /api/oracle/submit-metric
Authorization: Bearer <oracle-token>
Content-Type: application/json

{
  "slaId": "sla-001",
  "metric": "uptime",
  "value": 99.8
}
```

**Response (200)**

```json
{
  "success": true,
  "message": "Metric submitted successfully",
  "submission": {
    "slaId": "sla-001",
    "metric": "uptime",
    "value": 99.8,
    "timestamp": "2024-03-22T10:30:00Z",
    "confirmed": true
  }
}
```

### Get Oracle Status

```http
GET /api/oracle/status
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "status": {
    "oracleId": "default-oracle",
    "status": "RUNNING",
    "uptime": 3600,
    "metricsSubmittedToday": 245,
    "gasUsedToday": "2.5",
    "monitoredSLAs": 12,
    "activeMonitoring": true,
    "nextCheckIn": "2024-03-22T10:35:00Z"
  }
}
```

### Get Oracle Configuration

```http
GET /api/oracle/config
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "config": {
    "updateInterval": "300000",
    "dataProvider": "api",
    "network": "localhost",
    "chainId": 31337,
    "gasLimit": 300000,
    "maxRetries": 3,
    "logLevel": "info"
  }
}
```

### Get Submission History

```http
GET /api/oracle/history?limit=50&offset=0
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "limit": 50,
  "offset": 0,
  "count": 3,
  "history": [
    {
      "id": "sub-001",
      "timestamp": 1710996000000,
      "metric": "uptime",
      "value": 99.8,
      "slaId": "sla-001",
      "gasUsed": "0.0015",
      "status": "SUCCESS"
    }
  ]
}
```

### Get Data Source Status

```http
GET /api/oracle/datasource
Authorization: Bearer <token>
```

**Response (200)**

```json
{
  "success": true,
  "datasources": [
    {
      "name": "API Provider",
      "status": "HEALTHY",
      "lastChecked": "2024-03-22T10:29:00Z",
      "uptime": 99.95,
      "responseTime": 120
    }
  ],
  "overallStatus": "HEALTHY"
}
```

---

## ✅ Health Check

### Get Health Status

```http
GET /health
```

**Response (200)**

```json
{
  "status": "running",
  "timestamp": "2024-03-22T10:30:00Z",
  "uptime": 3600,
  "environment": "development"
}
```

---

## 🔴 Error Responses

### 400 Bad Request

```json
{
  "error": "Missing required fields",
  "details": "email, password are required"
}
```

### 401 Unauthorized

```json
{
  "error": "Invalid or expired token"
}
```

### 403 Forbidden

```json
{
  "error": "Admin access required"
}
```

### 404 Not Found

```json
{
  "error": "SLA not found"
}
```

### 500 Internal Server Error

```json
{
  "error": "Internal server error",
  "details": "Error message (development only)"
}
```

---

## 📊 Status Codes

| Code | Meaning      | Description              |
| ---- | ------------ | ------------------------ |
| 200  | OK           | Request successful       |
| 400  | Bad Request  | Invalid input            |
| 401  | Unauthorized | Missing/invalid token    |
| 403  | Forbidden    | Insufficient permissions |
| 404  | Not Found    | Resource not found       |
| 500  | Server Error | Backend error            |

---

## 🧪 Sample cURL Requests

### Email Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "role": "client"
  }'
```

### Get SLAs (with auth)

```bash
curl -X GET http://localhost:5000/api/sla/list \
  -H "Authorization: Bearer eyJhbGc..."
```

### Submit Metric

```bash
curl -X POST http://localhost:5000/api/oracle/submit-metric \
  -H "Authorization: Bearer eyJhbGc..." \
  -H "Content-Type: application/json" \
  -d '{
    "slaId": "sla-001",
    "metric": "uptime",
    "value": 99.8
  }'
```

---

## 📚 Rate Limiting

**Current**: No rate limiting (add as needed)

**Recommended Production Limits**:

- Public endpoints: 100 req/min
- Auth: 10 req/min per IP
- API: 1000 req/min per token

---

## 🔐 Security Headers

All responses include:

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
```

---

**Last Updated**: March 22, 2024  
**API Version**: 1.0.0
