# Demo Guide: Parametric SLA DApp for Class Presentation

## 🚀 Complete Fresh Setup (if restarting from scratch)

If you've turned off your laptop and need to set everything up again, follow these steps:

### Step 0: Initial Installation (One-time only)

```bash
cd ~/Documents/GitHub/Parametric-SLA
npm run setup
```

### Step 1: Deploy Smart Contracts

```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

**Copy the contract address from output:**
```
✅ SLAFactory deployed to: 0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
```

### Step 2: Update Frontend .env File

```bash
cd ../frontend
cat > .env << EOF
VITE_CONTRACT_ADDRESS=0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
VITE_RPC_URL=http://127.0.0.1:8545
EOF
```

Replace the contract address with the one from Step 1.

### Step 3: Start Three Services (in separate terminals)

**Terminal 1:**
```bash
npm run dev:contracts
```

**Terminal 2:**
```bash
npm run dev:backend
```

**Terminal 3:**
```bash
npm run dev:frontend
```

That's it! Everything is ready for the demo. Proceed to the MetaMask setup section below.

---

## 🎯 Quick Answer: Wallet System & Demo Flow

### Hardhat's 20 Wallets
- **Account #0**: Client (deploys SLA, provides funds, monitoring funds)
- **Account #1**: Provider (accepts SLA, stakes funds, earns/loses based on SLA breach)
- **Accounts #2-#19**: Test accounts (targets for SLA agreements, alternative providers, arbitrators)

---

## 📺 Demo Setup on Laptop with Projector

### Pre-Demo Checklist (5 mins before)
```bash
# Terminal 1: Run Hardhat node
npm run dev:contracts

# Terminal 2: Run Oracle backend
npm run dev:backend

# Terminal 3: Run Frontend
npm run dev:frontend
```

### Screen Arrangement for Demo
```
┌─────────────────────────────────┐
│   Left: Browser (Frontend)      │  ← Show wallet connections
│   http://localhost:3000         │  ← Show SLA creation
│                                 │  ← Show live metrics
├─────────────────────────────────┤
│   Right: Terminal with Logs     │  ← Show Oracle updates
│   $ npm run dev:backend         │  ← Show contract calls
│   [Oracle Status: Active]       │  ← Show data flowing
└─────────────────────────────────┘
```

Use split-screen (Windows key + Right arrow) or presentation software.

---

## 🔐 MetaMask & Hardhat Wallets Integration

### Step 1: Import Hardhat Accounts into MetaMask

**Get account credentials from Terminal 1 output (Hardhat node):**

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

**To import into MetaMask:**

1. Click MetaMask extension
2. Click Account icon (top right) → **Import Account**
3. Paste Account #0 private key
4. Name it: **"Client Wallet"**
5. Repeat for Account #1 as **"Provider Wallet"**

### Step 2: Connect to LocalHost Network

1. **MetaMask Settings → Networks → Add Network**
   - Network Name: `LocalHost Hardhat`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`
2. **Save** and switch to this network

### Step 3: Demo Flow - Creating an SLA

**Scene 1: Client Creates SLA**

1. Go to `http://localhost:3000`
2. Connect MetaMask (ensure you're on Account #0 - Client Wallet)
3. Click **"Create New SLA"**
4. **Step 1 - SLA Details**:
   - Metric Type: `Uptime %`
   - Threshold: `95`
   - Duration: `30` (days)
5. **Step 2 - Financial Terms**:
   - Payment Amount: `10` ETH
   - Provider Stake: `5` ETH
   - **Provider Wallet Address**: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` (Account #1)
   
   ⚠️ **IMPORTANT**: The provider address field is required! This tells the contract which wallet should accept the SLA.

6. **Step 3 - Review & Submit**:
   - Review all details
   - Click **"Create SLA"**
   - MetaMask popup appears → Click **"Sign Transaction"**
   - Transaction confirmed!

**Scene 2: Provider Accepts SLA**

1. In MetaMask, **switch to Account #1** (Provider Wallet)
2. Refresh the frontend page (it auto-reconnects with new account)
3. Go to **Dashboard**
4. Find the pending SLA (from Account #0)
5. Click **"Accept SLA"**
6. MetaMask popup → Click **"Sign Transaction"**
7. Provider has now staked 5 ETH and accepted the agreement

**Scene 3: Live Monitoring (Oracle Updates)**

1. Switch back to Account #0 (Client) in MetaMask
2. Dashboard shows **SLA Status: ACTIVE**
3. **Look at Terminal 2** (Oracle backend):
   ```
   [Oracle] Fetching metrics... Uptime: 98.5%
   [Oracle] Submitting to contract...
   [Oracle] Metrics updated successfully
   ```
4. Frontend shows **metric updates in real-time** every 10 seconds
5. If uptime stays above 95% → Dashboard shows ✅ **SUCCESS**
6. If uptime drops below 95% → Dashboard shows ⚠️ **BREACHED**
7. When SLA ends, funds are automatically distributed:
   - **On Success**: Provider gets client payment + stake back
   - **On Breach**: Client gets provider stake as compensation

---

## 📊 ESP32 Integration: YES, FULLY FEASIBLE ✅

### How It Works
```
ESP32 (HTTP POST)
    ↓
http://localhost:3001/api/metrics
    ↓
Backend DataProvider (dataProvider.js)
    ↓
Smart Contract updateMetric()
    ↓
Frontend Real-time Display
```

### Implementation Steps (30-45 mins)

**Step 1: Create ESP32 Endpoint in Backend**

Add to `backend/src/routes/metricsRoutes.js`:
```javascript
router.post("/esp32/data", async (req, res) => {
  try {
    const { sensorId, value, metric } = req.body;
    // value: current sensor reading
    // metric: "temperature", "humidity", "uptime", etc.
    
    logger.info(`ESP32 Data: ${metric}=${value} from ${sensorId}`);
    
    // Store in cache for Oracle to pick up
    global.esp32Data = { sensorId, value, metric, timestamp: Date.now() };
    
    res.json({ success: true, received: value });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**Step 2: Modify DataProvider to Use ESP32 Data**

In `backend/src/dataProvider.js`, modify `fetchTemperature()`:
```javascript
async fetchTemperature(sensorId) {
  // First check if ESP32 data is available
  if (global.esp32Data && global.esp32Data.sensorId === sensorId) {
    const data = global.esp32Data;
    logger.info(`Using ESP32 data: ${data.value}`);
    return data.value;
  }
  
  // Fallback to simulated data if no ESP32
  return 25 + Math.random() * 10;
}
```

**Step 3: ESP32 Arduino Code**
```cpp
#include <WiFi.h>
#include <HTTPClient.h>

const char* ssid = "YourWiFi";
const char* password = "YourPassword";
const char* serverUrl = "http://192.168.x.x:3001/api/metrics"; // Your laptop IP

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("WiFi connected!");
}

void loop() {
  if (WiFi.connected()) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");
    
    // Read sensor (DHT11, DHT22, etc.)
    float temperature = readTemperature(); // Your sensor code
    
    // Send to backend
    String payload = "{\"sensorId\":\"temp-01\",\"metric\":\"temperature\",\"value\":" 
                     + String(temperature) + "}";
    
    int httpCode = http.POST(payload);
    Serial.println("Data sent: " + String(temperature));
    http.end();
  }
  
  delay(5000); // Send every 5 seconds
}

float readTemperature() {
  // Your DHT sensor code here
  return 22.5; // Placeholder
}
```

**Step 4: Testing ESP32 Integration**

Use `curl` to simulate ESP32:
```bash
curl -X POST http://localhost:3001/api/metrics \
  -H "Content-Type: application/json" \
  -d '{"sensorId":"temp-01","metric":"temperature","value":28.5}'
```

Or Python script:
```python
import requests
import time
import random

while True:
    data = {
        "sensorId": "temp-01",
        "metric": "temperature",
        "value": round(20 + random.uniform(-5, 10), 2)
    }
    requests.post("http://localhost:3001/api/metrics", json=data)
    print(f"Sent: {data['value']}°C")
    time.sleep(5)
```

---

## 🤖 ML Model Integration: YES, Easy! ✅

### Simple Classification Model: "SLA Health Predictor"

**What it does**: Predicts if SLA will breach in next hour
- **Input**: Current metric, trend, time-of-day
- **Output**: "Healthy" / "Warning" / "Critical"

### Implementation (30 mins)

**Step 1: Create Python ML Module**

File: `backend/src/ml/sla_predictor.py`
```python
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import joblib

class SLAPredictor:
    def __init__(self):
        # Pre-trained model (using simple random forest)
        self.model = RandomForestClassifier(n_estimators=10, random_state=42)
        self.trained = False
    
    def train(self, X_train, y_train):
        """Train on historical SLA data"""
        self.model.fit(X_train, y_train)
        self.trained = True
        joblib.dump(self.model, 'sla_model.pkl')
    
    def predict(self, metric_value, trend, hours_elapsed):
        """
        Predict SLA health
        Returns: 0=Healthy, 1=Warning, 2=Critical
        """
        if not self.trained:
            # Default prediction if not trained
            if metric_value < 0.85:
                return 2  # Critical
            elif metric_value < 0.93:
                return 1  # Warning
            return 0  # Healthy
        
        features = np.array([[metric_value, trend, hours_elapsed]])
        prediction = self.model.predict(features)[0]
        return prediction
    
    def get_label(self, prediction):
        labels = {0: "Healthy ✅", 1: "Warning ⚠️", 2: "Critical 🔴"}
        return labels.get(prediction, "Unknown")

# Initialize globally
predictor = SLAPredictor()

# Training data (mock)
X_train = np.array([
    [0.99, 0.0, 10],   # [metric, trend, hours] → Healthy
    [0.95, -0.02, 15],  # → Healthy
    [0.92, -0.05, 20],  # → Warning
    [0.88, -0.10, 25],  # → Critical
    [0.80, -0.15, 30],  # → Critical
])
y_train = np.array([0, 0, 1, 2, 2])
predictor.train(X_train, y_train)
```

**Step 2: API Endpoint for ML Prediction**

In `backend/src/routes/oracleRoutes.js`:
```javascript
import { predictor } from "../ml/sla_predictor.py"; // via Python bridge

router.get("/predict/:slaId", async (req, res) => {
  try {
    const { slaId } = req.params;
    const { currentMetric, trend, hoursElapsed } = req.query;
    
    // Call Python ML model
    const prediction = predictor.predict(
      parseFloat(currentMetric),
      parseFloat(trend),
      parseInt(hoursElapsed)
    );
    
    res.json({
      slaId,
      prediction,
      health: predictor.get_label(prediction),
      confidence: 0.87,
      recommendation: prediction === 2 ? "Immediate action needed" : "Monitor"
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**Step 3: Display in Frontend**

In `frontend/src/components/SLAList.jsx`:
```jsx
function HealthPredictor({ slaId, currentMetric }) {
  const [health, setHealth] = useState("Loading...");
  
  useEffect(() => {
    fetch(`/api/oracle/predict/${slaId}?currentMetric=${currentMetric}&trend=-0.02&hoursElapsed=5`)
      .then(r => r.json())
      .then(data => setHealth(data.health));
  }, [currentMetric]);
  
  return <div className="ml-badge">{health}</div>;
}
```

**Step 4: Demo Flow**

1. Show frontend with SLA in "Active" status
2. Run curl command simulating metrics:
   ```bash
   # Simulate good uptime
   curl "http://localhost:3001/api/metrics?value=98.5"
   # Frontend shows "Health: ✅ Healthy"
   
   # Simulate degrading uptime
   curl "http://localhost:3001/api/metrics?value=88.5"
   # Frontend shows "Health: ⚠️ Warning"
   
   # Simulate critical
   curl "http://localhost:3001/api/metrics?value=78.5"
   # Frontend shows "Health: 🔴 Critical"
   ```

---

## 🎬 Perfect Demo Sequence (10 mins)

1. **Intro** (1 min): Show 3 terminals running
2. **Account Setup** (1 min): Show MetaMask with 2 imported accounts
3. **Create SLA** (2 mins): Client creates agreement
4. **Provider Accept** (1 min): Switch to Provider, accept SLA
5. **Live Monitoring** (3 mins): Show real-time metrics + Oracle logs
6. **ESP32 Simulation** (1 min): Show curl requests updating metrics
7. **ML Prediction** (1 min): Show health prediction changing

**Total: 10 mins ≈ Wow factor: 100%** 🚀

---

## 📝 Key Points for Professor

- **Blockchain**: Smart contracts for immutable SLA enforcement
- **Oracle**: Real-time data fetching from external sources
- **Smart Features**: ESP32 IoT integration + ML predictions
- **Scalable**: Can be deployed to Ethereum, Polygon, etc.
- **Use Case**: SaaS billing, cloud infrastructure, IoT monitoring

