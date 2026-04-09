# Complete Feature Implementation Guide

## Overview
This guide covers the implementation of 5 major features for the Parametric SLA DApp:
1. ✅ Fixed 404 on My SLAs page (completed)
2. Provider accept/decline dashboard (in progress)
3. PostgreSQL database for immutable logs
4. Live SLA metrics monitoring page
5. ESP32 integration with ML classification

---

## Feature 1: Fixed 404 Page ✅

**Status:** COMPLETED

### What was done:
- Created `/frontend/src/pages/SLAList.jsx` - component to display user's SLAs
- Created `/frontend/src/pages/ProviderDashboard.jsx` - provider dashboard for managing SLA offers
- Created `/frontend/src/pages/SLAMetrics.jsx` - real-time metrics monitoring page
- Updated `App.jsx` with new routes
- Updated Navbar with navigation links

### Routes added:
```
/sla-list              - View all SLAs (replaces /my-slas)
/provider-dashboard    - Provider's pending SLA offers
/sla/:slaAddress/metrics - Real-time metrics for specific SLA
```

---

## Feature 2: Database Setup (PostgreSQL)

### Prerequisites:
```bash
# Install PostgreSQL
sudo apt-get install postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database user
sudo -u postgres createuser parametric_sla
sudo -u postgres psql -c "ALTER USER parametric_sla WITH PASSWORD 'your_secure_password';"

# Create database
sudo -u postgres createdb -O parametric_sla parametric_sla
```

### Initialize Schema:
```bash
# Option 1: Using psql directly
psql -U parametric_sla -d parametric_sla -f backend/db/schema.sql

# Option 2: From Node.js (recommended for development)
node -e "
const fs = require('fs');
const { Client } = require('pg');
const schema = fs.readFileSync('./backend/db/schema.sql', 'utf8');
const client = new Client({
  user: 'parametric_sla',
  password: process.env.DB_PASSWORD,
  host: 'localhost',
  port: 5432,
  database: 'parametric_sla'
});
client.connect().then(() => 
  client.query(schema).then(() => {
    console.log('Schema initialized');
    client.end();
  })
);
"
```

### Environment Configuration:
Update `.env` in backend:
```
DB_USER=parametric_sla
DB_PASSWORD=your_secure_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=parametric_sla
API_PORT=3001
```

### Install Dependencies:
```bash
cd backend
npm install pg express-cors dotenv axios
```

---

## Feature 3: Backend API Server Setup

### Install Missing Dependencies:
```bash
cd backend
npm install cors
```

### Start Server:
```bash
# Terminal 1: Smart Contracts (Hardhat Node)
npm run dev:contracts

# Terminal 2: Oracle + API Server (Backend)
npm run dev:backend

# Terminal 3: Frontend
npm run dev:frontend
```

### New Endpoints:

**ESP32 Device Management:**
```
POST   /api/esp32/register          - Register new ESP32 device
POST   /api/esp32/data              - Submit sensor data
POST   /api/esp32/batch             - Submit batch of metrics
GET    /api/esp32/status/:device_id - Check device status
```

**Metrics Retrieval:**
```
GET    /api/metrics/:slaAddress              - Get recent metrics
GET    /api/metrics/:slaAddress/range        - Get metrics in time range
GET    /api/metrics/:slaAddress/summary      - Get hourly compliance summary
GET    /api/metrics/:slaAddress/status       - Get SLA real-time status
```

---

## Feature 4: ESP32 Integration

### Device Registration:
```bash
# Register an ESP32 device
curl -X POST http://localhost:3001/api/esp32/register \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": "ESP32_UPTIME_001",
    "device_name": "Uptime Monitor",
    "sla_address": "0x...",
    "location": "Data Center US-East"
  }'

# Response: { "api_key": "esp32_1234abcd_xxxx..." }
```

### Submit Sensor Data:
```bash
curl -X POST http://localhost:3001/api/esp32/data \
  -H "Content-Type: application/json" \
  -H "X-API-Key: esp32_1234abcd_xxxx..." \
  -d '{
    "sensor_type": "uptime_percentage",
    "value": 99.8,
    "unit": "%",
    "timestamp": 1703001600000,
    "raw_data": {
      "uptime_seconds": 8640000,
      "total_seconds": 8650000
    }
  }'
```

### ESP32 Arduino Code Example:
```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = "YOUR_SSID";
const char* password = "YOUR_PASSWORD";
const char* apiKey = "esp32_xxxx_yyyy";  // From registration
const char* serverUrl = "http://YOUR_SERVER:3001/api/esp32/data";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.println("Connecting to WiFi...");
  }
  Serial.println("Connected!");
}

void loop() {
  // Read sensor
  float sensorValue = readSensor();  // Your sensor reading logic
  
  // Create JSON payload
  DynamicJsonDocument doc(256);
  doc["sensor_type"] = "api_latency";
  doc["value"] = sensorValue;
  doc["unit"] = "ms";
  doc["timestamp"] = millis();
  
  // Serialize to string
  String payload;
  serializeJson(doc, payload);
  
  // Send HTTP POST
  HTTPClient http;
  http.begin(serverUrl);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-Key", apiKey);
  
  int httpCode = http.POST(payload);
  
  if (httpCode == 200) {
    Serial.println("Data submitted successfully");
  } else {
    Serial.printf("Error: %d\n", httpCode);
  }
  
  http.end();
  delay(60000);  // Send every 60 seconds
}

float readSensor() {
  // TODO: Implement your sensor reading logic
  return analogRead(A0) / 4.096;  // Example
}
```

---

## Feature 5: ML Classification for Error Rates

### Simple Decision Tree Classifier:
```python
# backend/ml/classifier.py
from sklearn.tree import DecisionTreeClassifier
import numpy as np

class ErrorRateClassifier:
    def __init__(self):
        self.model = DecisionTreeClassifier(max_depth=3)
        self.is_trained = False
    
    def train(self, error_rates, classifications):
        """
        Train on collected data
        error_rates: list of error percentages (0-100)
        classifications: list of labels ('GREEN', 'YELLOW', 'RED')
        """
        X = np.array(error_rates).reshape(-1, 1)
        y = np.array(classifications)
        
        self.model.fit(X, y)
        self.is_trained = True
    
    def classify(self, error_rate):
        """Classify error rate: GREEN (<2%), YELLOW (2-5%), RED (>5%)"""
        if not self.is_trained:
            return self._default_classify(error_rate)
        
        return self.model.predict([[error_rate]])[0]
    
    def _default_classify(self, error_rate):
        """Default classification without training"""
        if error_rate <= 2:
            return 'GREEN'
        elif error_rate <= 5:
            return 'YELLOW'
        else:
            return 'RED'
```

### Real-time Classification Process:
```javascript
// backend/src/classificationService.js
class ClassificationService {
  async classifyErrorRate(slaAddress, metrics) {
    // Calculate error rate from metrics
    const totalMetrics = metrics.length;
    const failedMetrics = metrics.filter(m => !m.passes_threshold).length;
    const errorRate = (failedMetrics / totalMetrics) * 100;
    
    // Get classification from Python ML model
    const classification = await this.callMLModel(errorRate);
    
    // Store for training
    await db.recordTrainingData(
      slaAddress,
      errorRate,
      errorRate,
      classification
    );
    
    return {
      error_rate: errorRate,
      classification: classification,
      color_code: this.getColorCode(classification),
      timestamp: new Date().toISOString()
    };
  }
  
  getColorCode(classification) {
    const colorMap = {
      'GREEN': '#10b981',   // Green
      'YELLOW': '#f59e0b',  // Amber
      'RED': '#ef4444'      // Red
    };
    return colorMap[classification] || '#999999';
  }
}
```

---

## Testing the Full Flow

### 1. Start All Services:
```bash
# Terminal 1
npm run dev:contracts

# Terminal 2
npm run dev:backend

# Terminal 3
npm run dev:frontend
```

### 2. Register an ESP32 Device:
```bash
curl -X POST http://localhost:3001/api/esp32/register \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": "TEST_DEVICE_001",
    "device_name": "Test ESP32",
    "sla_address": "0x5555555555555555555555555555555555555555",
    "location": "Test Lab"
  }'
```

### 3. Submit Test Data:
```bash
curl -X POST http://localhost:3001/api/esp32/data \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_API_KEY_HERE" \
  -d '{
    "sensor_type": "test_metric",
    "value": 150,
    "unit": "ms",
    "timestamp": '$(date +%s000)'
  }'
```

### 4. Check Metrics via API:
```bash
curl http://localhost:3001/api/metrics/0x5555555555555555555555555555555555555555
```

### 5. View in Frontend:
- Navigate to http://localhost:3000
- Go to "My SLAs" to see SLAList
- Click "View Details & Metrics" to see SLAMetrics page

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                   Frontend (React)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  SLAList     │  │  ProviderDB  │  │ SLAMetrics   │     │
│  │  Component   │  │  Component   │  │  Component   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└───────────────────────┬──────────────────────────────────────┘
                        │ API Calls
┌───────────────────────▼──────────────────────────────────────┐
│              Backend API (Node.js Express)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ ESP32 Routes │  │ Metrics API  │  │ Oracle Svc   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└───────────────────────┬──────────────────────────────────────┘
                        │ Queries/Inserts
┌───────────────────────▼──────────────────────────────────────┐
│                PostgreSQL Database                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ SLA Records  │  │ Metrics Data │  │ Compliance   │      │
│  │ Devices      │  │ Events Log   │  │ ML Training  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                        ▲
                        │
┌───────────────────────┴──────────────────────────────────────┐
│                  Smart Contracts (Solidity)                  │
│           SLAFactory → Creates SLA Contracts                │
└──────────────────────────────────────────────────────────────┘
                        ▲
                        │
┌───────────────────────┴──────────────────────────────────────┐
│                    ESP32 Devices (IoT)                       │
│  Sensor 1  →  Sensor 2  →  Sensor 3  →  Batch Upload      │
└──────────────────────────────────────────────────────────────┘
```

---

## Troubleshooting

### Database Connection Error:
```bash
# Check PostgreSQL service
sudo systemctl status postgresql

# Check credentials
psql -U parametric_sla -d parametric_sla

# Check .env file is loaded
echo $DB_USER
```

### ESP32 API Key Issues:
```bash
# Device registration returns no API key
# Solution: Check SLA_ADDRESS exists and is valid format (0x...)

# API Key authentication fails
# Solution: Include header: X-API-Key: your_api_key_here
```

### Metrics Not Appearing:
```bash
# Check database has data
psql -U parametric_sla -d parametric_sla -c "SELECT COUNT(*) FROM metrics_data;"

# Check API endpoint returns data
curl http://localhost:3001/api/metrics/0x.../status
```

---

## Next Steps

1. **Provider Accept/Decline Smart Contract Functions**: Add `acceptSLA()` and `declineSLA()` functions to `SLAContract.sol`
2. **Real-time WebSocket Updates**: Add Socket.io for live metrics updates to frontend
3. **ML Model Training**: Collect training data and train classification model
4. **Automated Compliance Checks**: Create hourly aggregation job for compliance summary
5. **Production Deployment**: Set up Docker containers and production database

---

## Quick Reference Commands

```bash
# Restart services
npm run setup              # Full setup
npm run dev:all           # All services (if available)

# Database management
psql -U parametric_sla -d parametric_sla  # Connect to DB
\dt                                        # List tables
SELECT * FROM sla_records;                # View SLA records

# Backend debugging
curl http://localhost:3001/health         # Check server health
curl -s http://localhost:3001/api/metrics/0x.../status | jq  # Pretty print

# Frontend debugging
npm run dev:frontend -- --host             # Expose to network
```
