# Implementation Plan: Advanced SLA Features

## Overview
This document outlines the implementation of 5 major features for the Parametric SLA DApp.

## Phase 1: Fix Routing & Basic Flow (TODAY)

### 1.1 Fix 404 - Add "My SLAs" Page
**Status**: Ready to implement
**Files to create**:
- `frontend/src/pages/SLAList.jsx` - Show all SLAs
- `frontend/src/pages/ProviderDashboard.jsx` - Provider view

**What it does**:
- Client sees: SLAs they created, status, actions
- Provider sees: Pending SLAs to accept/decline, active SLAs

### 1.2 Provider Accept/Decline Flow
**Status**: Needs smart contract updates
**Changes needed**:
- Add `acceptSLA()` function to contract
- Add `declineSLA()` function to contract
- Provider dashboard shows pending SLAs
- One-click accept/decline

---

## Phase 2: Database Integration (15-20 mins)

### 2.1 PostgreSQL Setup
**Install locally**:
```bash
# macOS
brew install postgresql

# Ubuntu
sudo apt-get install postgresql postgresql-contrib

# Start service
pg_ctl -D /usr/local/var/postgres start
```

**Create database**:
```sql
CREATE DATABASE parametric_sla;
```

### 2.2 Backend Database Models
**Files to create**:
- `backend/src/db/db.js` - Connection pool
- `backend/src/models/SLA.js` - SLA model
- `backend/src/models/Metrics.js` - Metrics storage
- `backend/src/models/ESP32Data.js` - Sensor data

**Tables needed**:
```sql
-- SLAs
CREATE TABLE slas (
  id SERIAL PRIMARY KEY,
  contract_address VARCHAR(255) UNIQUE,
  client_address VARCHAR(255),
  provider_address VARCHAR(255),
  metric_type VARCHAR(100),
  threshold DECIMAL,
  duration INTEGER,
  data_frequency INTEGER (seconds),
  status VARCHAR(50),
  created_at TIMESTAMP,
  started_at TIMESTAMP,
  ended_at TIMESTAMP
);

-- Metrics Data
CREATE TABLE metrics (
  id SERIAL PRIMARY KEY,
  sla_id INTEGER REFERENCES slas(id),
  metric_value DECIMAL,
  timestamp TIMESTAMP,
  is_compliant BOOLEAN
);

-- ESP32 Raw Data
CREATE TABLE esp32_data (
  id SERIAL PRIMARY KEY,
  sla_id INTEGER REFERENCES slas(id),
  temperature DECIMAL,
  humidity DECIMAL,
  timestamp TIMESTAMP,
  error_rate DECIMAL,
  classification VARCHAR(50)
);
```

---

## Phase 3: Live Data & Monitoring (20-30 mins)

### 3.1 SLA Status Page
**File**: `frontend/src/pages/SLADetails.jsx`
**Features**:
- Real-time metric display
- Live graph of metrics
- Status indicator (green/yellow/red)
- Data frequency info

### 3.2 Backend Metrics Endpoint
**Endpoint**: `GET /api/slas/:slaId/metrics`
**Response**:
```json
{
  "slaId": 1,
  "status": "ACTIVE",
  "currentMetric": 98.5,
  "threshold": 95,
  "compliance": true,
  "dataFrequency": 15,
  "lastUpdate": "2026-04-09T11:30:00Z",
  "historicalData": [...]
}
```

---

## Phase 4: ESP32 Integration (30-45 mins)

### 4.1 ESP32 API Endpoint
**POST** `/api/esp32/data`
**Body**:
```json
{
  "slaId": 1,
  "temperature": 28.5,
  "humidity": 65.2,
  "timestamp": "2026-04-09T11:30:00Z"
}
```

**Validation**:
- Store in `esp32_data` table
- Calculate error rate
- Classify as "NORMAL" or "ERROR"
- Update SLA metrics

### 4.2 Backend Processing
**File**: `backend/src/handlers/esp32Handler.js`
**Logic**:
1. Receive ESP32 data
2. Calculate error rate against threshold (2% baseline)
3. Classify: 
   - 0-2% = GREEN
   - 3-5% = YELLOW
   - >5% = RED
4. Emit WebSocket event to frontend
5. Update contract via Oracle

---

## Phase 5: ML Model for Classification (30-45 mins)

### 5.1 Simple Classification Model
**Type**: Decision Tree or Random Forest
**Features**:
- Temperature
- Humidity
- Time of day
- Historical patterns

**Training data**: Mock/synthetic
**Output**: "NORMAL" or "ERROR"

**Files**:
- `backend/src/ml/classifier.py` - Python ML model
- `backend/src/ml/train.py` - Training script
- `backend/src/services/mlService.js` - Node.js wrapper

### 5.2 Real-time Classification
**Process**:
1. ESP32 sends data
2. Backend receives data
3. ML model classifies
4. Result sent to frontend
5. Frontend updates UI with color

---

## Implementation Order

1. **Create SLA List & Provider Dashboard** (10 mins)
2. **Add Smart Contract Functions** (15 mins)
3. **Set up PostgreSQL** (10 mins)
4. **Create Database Models** (15 mins)
5. **Build Metrics Page** (20 mins)
6. **Implement ESP32 Endpoint** (15 mins)
7. **Build ML Model** (30 mins)
8. **Create ESP32 Monitoring Dashboard** (30 mins)

**Total Time**: ~2-3 hours

---

## What You Need to Provide

1. **ESP32 JSON Format** - Exact fields and structure
2. **SLA Frequency Options** - Dropdown values (e.g., 5s, 10s, 15s, 30s)
3. **ESP32 Setup** - How will it connect? (IP, port, auth?)
4. **ML Training Data** - Sample data for training (20-100 examples)

---

## Demo Flow

1. Create SLA with ESP32 data source + 15s frequency
2. Go to "SLA Details" page
3. Show live data coming in
4. Show color classification (green/yellow/red)
5. Explain ML classification logic
6. Show historical data graph

