# Data Flow & Architecture Diagrams

## 1. End-to-End Data Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          USER INTERACTIONS                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  CLIENT                                  PROVIDER                            │
│  ┌─────────────────────┐                ┌─────────────────────┐             │
│  │ 1. Create SLA Form  │                │ 1. View Pending     │             │
│  │ - Metric name       │                │    SLAs             │             │
│  │ - Threshold         │                │ 2. Accept/Decline   │             │
│  │ - Payment amount    │                │ 3. View Metrics     │             │
│  │ - Provider address  │                │ 4. Monitor Status   │             │
│  └────────────┬────────┘                └────────────┬────────┘             │
│               │                                      │                       │
│               ├──────────────────┬───────────────────┤                       │
│               │                  │                   │                       │
└───────────────┼──────────────────┼───────────────────┼───────────────────────┘
                │                  │                   │
┌───────────────▼──────────────────▼───────────────────▼───────────────────────┐
│                         FRONTEND (React) LAYER                               │
├───────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────┐   │
│  │ CreateSLA.jsx        │  │ ProviderDashboard    │  │ SLAMetrics.jsx   │   │
│  │ - Form validation    │  │ - Pending SLAs       │  │ - Stats display  │   │
│  │ - User input         │  │ - Accept/Decline UI  │  │ - History graph  │   │
│  │ - Contract call      │  │ - SLA list view      │  │ - Real-time data │   │
│  └─────────────┬────────┘  └─────────────┬────────┘  └────────────┬─────┘   │
│                │                         │                        │         │
│                └─────────────────────────┴────────────────────────┘         │
│                                │                                             │
│                     API Calls (fetch/axios)                                 │
└────────────────────────────────┼────────────────────────────────────────────┘
                                 │
┌────────────────────────────────▼────────────────────────────────────────────┐
│                    SMART CONTRACTS (Ethereum/Hardhat)                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────┐                 ┌──────────────────────┐          │
│  │ SLAFactory           │                 │ SLAContract          │          │
│  │ - createSLA()        │───────creates───│ - acceptSLA()        │          │
│  │ - emit SLACreated    │                 │ - declineSLA()       │          │
│  │ - store SLA list     │                 │ - updateMetric()     │          │
│  │                      │                 │ - settle conditions  │          │
│  └──────────────────────┘                 └─────────────┬────────┘          │
│                                                         │                    │
│                                            Event: MetricsUpdated            │
│                                            Event: SLASettled                │
└─────────────────────────────────────────────────────────┼────────────────────┘
                                                          │
┌─────────────────────────────────────────────────────────▼────────────────────┐
│                    BACKEND API SERVER (Node.js + Express)                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─ API Routes ─────────────────────────────────────────────────────────┐   │
│  │                                                                      │   │
│  │  GET  /api/metrics/:slaAddress              ← Fetch metrics       │   │
│  │  POST /api/esp32/register                   ← Register device     │   │
│  │  POST /api/esp32/data                       ← Submit sensor data  │   │
│  │  GET  /api/esp32/status/:deviceId           ← Check device       │   │
│  │  POST /api/esp32/batch                      ← Batch submission   │   │
│  │                                                                      │   │
│  └──────────────────────────────┬───────────────────────────────────────┘   │
│                                 │                                            │
│                    Database Operations                                       │
└─────────────────────────────────┼────────────────────────────────────────────┘
                                  │
┌─────────────────────────────────▼────────────────────────────────────────────┐
│                     PostgreSQL DATABASE (Storage Layer)                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐          │
│  │ sla_records      │  │ metrics_data     │  │ esp32_devices    │          │
│  │ - SLA contract   │  │ - Raw readings   │  │ - Device ID      │          │
│  │ - Participants   │  │ - Pass/Fail      │  │ - API Key        │          │
│  │ - Terms          │  │ - Source (ESP32) │  │ - Status         │          │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘          │
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐          │
│  │ sla_events       │  │ compliance_sum   │  │ ml_training_data │          │
│  │ - Event type     │  │ - Hourly stats   │  │ - Error rates    │          │
│  │ - Timestamp      │  │ - Pass %, avg    │  │ - Classifications│          │
│  │ - Actor          │  │ - Min/max values │  │ - Training flag  │          │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘          │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. ESP32 Data Collection Pipeline

```
ESP32 DEVICE                              BACKEND PROCESSING
┌──────────────┐                         ┌──────────────────────────────┐
│ Sensor       │                         │ API Server                   │
│ (temp/API/   │                         │ /api/esp32/data              │
│  uptime/     │     HTTP POST           │                              │
│  latency)    ├────────────────────────▶│ 1. Verify API Key            │
│              │   {sensor_type,         │ 2. Validate payload          │
│              │    value,               │ 3. Parse data                │
│              │    unit,                │ 4. Compare with threshold    │
│              │    timestamp}           │ 5. Determine pass/fail       │
│              │                         │ 6. Record metrics_data       │
│              │◀────────────────────────├─ 7. Record training_data     │
│              │ { success: true,        │ 8. Update device heartbeat   │
│              │   passes_threshold:     │ 9. Log event in sla_events   │
│              │   true }                │ 10. Return status            │
└──────────────┘                         └──────────────┬───────────────┘
                                                        │
                                    ┌───────────────────┼───────────────────┐
                                    │                   │                   │
                            ┌───────▼─────┐   ┌───────▼─────┐   ┌───────▼─────┐
                            │ Store in DB │   │ Calculate  │   │ Train ML    │
                            │ metrics_data│   │ hourly     │   │ classifier  │
                            │             │   │ compliance │   │             │
                            │ Raw data:   │   │            │   │ Green/      │
                            │ sensor type │   │ INSERT to  │   │ Yellow/     │
                            │ device_id   │   │ compliance_│   │ Red         │
                            │ timestamp   │   │ summary    │   │             │
                            └─────────────┘   └────────────┘   └─────────────┘
```

---

## 3. Frontend State Management & Data Flow

```
USER ACTION                    FRONTEND COMPONENTS              BACKEND
┌────────────────┐             ┌─────────────────────┐          ┌──────────┐
│ Click          │             │ SLAMetrics.jsx      │          │ Database │
│ "View Metrics" │─────────┐   │                     │          │          │
└────────────────┘         │   │ 1. useEffect        │          └──────────┘
                           │   │    - Load on mount  │                │
                           │   │    - Poll every 3s  │─ API Call ────┤
                           │   │                     │  GET /api/    │
                           │   │ 2. calculateStats() │  metrics/:id  │
                           │   │    - avg, min, max  │                │
                           │   │    - pass/fail rate │◀─ Response ──┤
                           │   │                     │                │
                           │   │ 3. render() display │                │
                           │   │    - Key metrics    │                │
                           │   │    - Charts         │                │
                           │   │    - History table  │                │
                           │   │                     │                │
                           └──▶│ 4. State updates    │                │
                               │    every 3 seconds  │                │
                               └─────────────────────┘                │
                                                      (continuous polling)
```

---

## 4. Database Query Performance Paths

```
COMMON QUERIES

1. Get Recent Metrics (most frequent):
   SELECT * FROM metrics_data 
   WHERE sla_address = ? 
   ORDER BY metric_timestamp DESC 
   LIMIT 100
   
   Index: idx_metrics_sla_timestamp ─▶ O(log n) lookup

2. Hourly Compliance Summary:
   SELECT * FROM compliance_summary 
   WHERE sla_address = ? AND hour_start = ?
   
   Index: idx_compliance_sla_hour ─▶ O(log n) lookup

3. Event Audit Trail:
   SELECT * FROM sla_events 
   WHERE sla_address = ? 
   ORDER BY event_timestamp DESC
   
   Index: idx_events_sla_type ─▶ O(log n) lookup

4. Device Status Check:
   SELECT * FROM esp32_devices 
   WHERE api_key = ?
   
   Index: idx_api_key ─▶ O(1) lookup (unique)
```

---

## 5. Real-time Metrics Update Cycle

```
TIME PROGRESSION (3 second cycle in frontend)

T=0s
  Frontend renders current state
  Shows metrics from last API call
  
T=0.1s
  useEffect triggered
  API call: GET /api/metrics/0x123.../status
  Request sent to backend
  
T=0.5s
  Backend receives request
  Queries 5 most recent metrics
  Queries hourly summary
  Queries 5 most recent events
  Assembles response JSON
  
T=1s
  Response returned to frontend
  Frontend updates state with new data
  calculateStats() recalculates
  Component re-renders with new values
  
T=1-3s
  User views updated metrics
  Real-time compliance indicator updates
  History table refreshes
  
T=3s
  Cycle repeats
  
  
KEY PERFORMANCE INDICATORS:
- Response time: <100ms (with indexes)
- Database query time: <50ms
- Frontend render time: <50ms
- Total round trip: ~150ms
- Memory usage: <50MB
```

---

## 6. Provider Acceptance Flow

```
PENDING STATE ─────────────────────────► ACTIVE STATE

ProviderDashboard.jsx
┌────────────────────────────┐
│ Pending SLA Card           │
│ ┌──────────────────────┐   │
│ │ Metric: Uptime %     │   │
│ │ Threshold: 95%       │   │
│ │ Payment: 10 ETH      │   │
│ │ Your Stake: 5 ETH    │   │
│ │                      │   │
│ │ [Review] button      │   │
│ └────────────┬─────────┘   │
│              │ onClick     │
└──────────────┼─────────────┘
               │
         Opens Dialog
         ┌────────────────────────────┐
         │ SLA Details Dialog          │
         │ ┌──────────────────────┐   │
         │ │ All information      │   │
         │ │ Risk warning         │   │
         │ │ [Decline] [Accept]   │   │
         │ └────┬──────────┬──────┘   │
         │      │          │         │
         │      │          └─────┐   │
         │      │                │   │
         └──────┼────────────────┼───┘
                │                │
    onClick     │                │ onClick
                │                │
         ┌──────▼─┐       ┌──────▼────┐
         │ Decline │       │ Accept    │
         └──────┬──┘       └──────┬────┘
                │                │
                │    Contract    │
                │    call:       │
                │ declineSLA()   │ acceptSLA()
                │  Send 0 ETH    │ Send 5 ETH
                │                │
    Remove from ┘       ┌────────▼────────┐
    Pending list        │ Stake locked    │
                        │ Status: ACTIVE  │
                        │ Move to Active  │
                        │ list            │
                        └─────────────────┘
```

---

## 7. Smart Contract Integration Points

```
SMART CONTRACT EVENTS ←────→ FRONTEND STATE UPDATES

SLAContract events:
│
├─ SLACreated(address indexed slaAddress, address client, address provider)
│  └─▶ Frontend updates SLAList
│     New SLA appears in table
│     Status: PENDING
│
├─ ProviderAccepted(address indexed slaAddress, uint256 stake)
│  └─▶ Frontend updates ProviderDashboard
│     Move SLA from Pending to Active
│     Display stake amount
│
├─ MetricsUpdated(address indexed slaAddress, uint256 value, bool passes)
│  └─▶ Frontend updates SLAMetrics
│     Update recent metrics list
│     Recalculate compliance %
│     Update pass/fail indicators
│
└─ SLASettled(address indexed slaAddress, string status, uint256 payout)
   └─▶ Frontend updates both dashboards
      Move to settled list
      Display settlement status
      Show payout amount
```

---

## 8. Error Handling & Recovery Flow

```
ERROR SCENARIOS:

1. Database Connection Lost
   Backend ──────────────────────────────► Frontend
   500 Error Response                    Show error alert
   "Database unavailable"                Retry button
   
2. ESP32 Device Not Found
   API validates API key ────────────────► Device registration
   404 Error                             Suggest re-registering
   "Device not found"
   
3. Invalid Threshold Breach
   Metric received: 250 (threshold: 200)
   ├─ Store in database
   ├─ passes_threshold = false
   ├─ Record training data
   ├─ Calculate error rate
   ├─ Classify error rate (RED)
   └─ Update frontend indicator
   
4. Network Timeout
   Frontend ──────────┐
   API call timeout   │
   (>5 seconds)       │
   ├─ Retry logic     │
   ├─ Exponential     │
   │  backoff         │
   └─▶ Show pending   │
       state to user  │
```

---

## Summary: Key Data Points

| Layer | Component | Data Type | Frequency | Volume |
|-------|-----------|-----------|-----------|--------|
| Frontend | SLAMetrics | JSON | Every 3s | ~1KB |
| Backend API | GET /metrics/:id | JSON | Continuous | ~10KB/req |
| Database | metrics_data | Rows | Every submission | 1 row/metric |
| ESP32 | Sensor reading | Number | Device dependent | 1 value/reading |
| UI Update | State change | Object | Every 3s | ~5KB |

**Total Data Flow:**
- Per SLA: ~1KB every 3 seconds from frontend
- Per ESP32: ~0.5KB per reading (device dependent)
- Database: ~1MB per 1000 metrics with raw data
