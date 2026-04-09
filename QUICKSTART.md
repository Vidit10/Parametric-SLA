# Complete Setup & Run Guide + Documentation Structure

> **From Zero to Running - Everything You Need**

This guide covers setting up the entire Parametric SLA DApp from scratch, including smart contracts, backend, frontend, and optional ESP32 IoT integration.

---

## 📚 Documentation Structure

The project documentation is organized as follows:

### Root Directory (2 Files)
- **README.md** - Project overview, architecture, quick reference, and feature summary
- **QUICKSTART.md** - This file: complete setup guide with ESP32 integration

### Component Folders (1 README Each)
- **frontend/README.md** - React UI, features, structure, development, and deployment
- **backend/README.md** - API endpoints, Oracle, WebSocket, database, and configuration  
- **contracts/README.md** - Smart contracts, state machine, testing, and deployment

### Additional Resources
- **submissionResources/** - LaTeX report template and Mermaid diagrams for submission
- **.archived_docs/** - All legacy documentation (30+ files) preserved for reference

---

## 🎯 Quick Navigation

**New to project?** → Read README.md first (5 min), then follow this guide

**Want to setup?** → Follow the "Setup" section below

**Need ESP32?** → Jump to "ESP32 IoT Integration" section

**Working on frontend?** → Read frontend/README.md

**Working on backend?** → Read backend/README.md

**Working on contracts?** → Read contracts/README.md

---

## 📋 Prerequisites

Install these first:

- **Node.js v16+**: [nodejs.org](https://nodejs.org/)
- **Git**: [git-scm.com](https://git-scm.com/)
- **npm**: Comes with Node.js
- **MetaMask**: [metamask.io](https://metamask.io/)
- **PostgreSQL** (optional, for production): [postgresql.org](https://www.postgresql.org/)

Verify installation:
```bash
node --version
npm --version
git --version
```

---

## 🚀 Setup (First Time Only)

### Step 1: Navigate to Project

```bash
cd ~/Documents/GitHub/Parametric-SLA
```

### Step 2: Install Dependencies

```bash
npm run setup
```

This installs packages for:
- Root project
- Frontend (React)
- Backend (Node.js)
- Contracts (Hardhat)

**Time: 2-3 minutes**

---

## 🔐 MetaMask Setup (One-Time)

### 1. Add Custom Network

1. Open MetaMask
2. Click network dropdown (top left) → **"Add Network"**
3. Enter:
   - **Network Name**: `LocalHost Hardhat`
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337`
   - **Currency**: `ETH`
4. Click **"Save"**

### 2. Import Test Accounts

**For Client Account:**

1. Click MetaMask account icon → **"Import Account"**
2. Paste the Account #0 private key from Terminal 1:
   ```
   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```
3. Name it: `Test Client`

**For Provider Account:**

1. Same process, use Account #1 private key:
   ```
   0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
   ```
2. Name it: `Test Provider`

---

## 🌐 Access the Application

Open in your browser:

```
http://localhost:3000
```

### First Steps

1. **Connect MetaMask** (Make sure you're on "LocalHost Hardhat" network)
2. **Login** with your test account
3. **Explore**:
   - Click "Create SLA" to create new SLA
   - Switch to Provider account to accept it
   - Monitor metrics on dashboard
   - Check real-time updates

---

## 🔄 Complete SLA Workflow

### As Client (Account #0)

1. Go to **Create SLA**
2. Fill in:
   - **Metric**: "Uptime %"
   - **Threshold**: 99.5
   - **Duration**: 30 days
   - **Payment**: 100
   - **Provider Address**: Account #1 (0x70997970C51812e339D9B73b0245603...)
3. Click **Create SLA**
4. Approve MetaMask transaction
5. Wait for confirmation

### As Provider (Account #1)

1. Switch to Provider account in MetaMask
2. Go back to frontend (or refresh)
3. You'll see a pending SLA request
4. Click **Accept** or **Decline**
5. Approve MetaMask transaction
6. If accepted, deposit stake in follow-up transaction

### Back as Client

1. Deposit funds in the escrow

### SLA Becomes Active

- Both have funded contract
- Metrics can now be submitted
- Oracle monitors for breaches
- Real-time updates on dashboard

---

## 📊 Testing Metrics Submission

### Option 1: Using curl

```bash
# Submit a single metric
curl -X POST http://localhost:3001/api/metrics/submit \
  -H "Content-Type: application/json" \
  -d '{"slaAddress":"0xYOUR_SLA_ADDRESS","metricValue":98.5}'

# Batch submit multiple metrics
curl -X POST http://localhost:3001/api/metrics/batch \
  -H "Content-Type: application/json" \
  -d '{
    "slaAddress":"0xYOUR_SLA_ADDRESS",
    "metrics":[95.2, 97.8, 99.1]
  }'
```

### Option 2: Using Backend UI

The backend has a metrics submission interface at:
```
http://localhost:3001/api/metrics
```

---

## 🎛️ ESP32 IoT Integration (Optional)

If you have an ESP32 device and want to send real-world sensor data:

### Step 1: Install Arduino IDE

Download from [arduino.cc](https://www.arduino.cc/)

### Step 2: Add ESP32 Board

1. Open Arduino IDE
2. Go to **Preferences** → **Additional Boards Manager URLs**
3. Add: `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json`
4. Tools → Board Manager → Search "ESP32" → Install

### Step 3: Upload Code to ESP32

Use this template code (save as `esp32_sla_client.ino`):

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <DHT.h>

// ===== CONFIGURATION =====
const char* SSID = "YOUR_WIFI_SSID";
const char* PASSWORD = "YOUR_WIFI_PASSWORD";
const char* API_URL = "http://YOUR_COMPUTER_IP:3001/api/esp32/data";
const char* API_KEY = "your-api-key-here";

#define DHT_PIN 4
#define DHT_TYPE DHT22
DHT dht(DHT_PIN, DHT_TYPE);

// ===== SETUP =====
void setup() {
  Serial.begin(115200);
  dht.begin();
  connectToWiFi();
}

// ===== MAIN LOOP =====
void loop() {
  // Read sensor
  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();
  
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("Failed to read from DHT sensor!");
    delay(2000);
    return;
  }
  
  // Send to backend
  if (WiFi.status() == WL_CONNECTED) {
    sendMetric(temperature);
  } else {
    connectToWiFi();
  }
  
  // Wait before next reading
  delay(30000); // 30 seconds
}

// ===== HELPER FUNCTIONS =====
void connectToWiFi() {
  Serial.print("Connecting to WiFi: ");
  Serial.println(SSID);
  
  WiFi.mode(WIFI_STA);
  WiFi.begin(SSID, PASSWORD);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi connected!");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nFailed to connect to WiFi");
  }
}

void sendMetric(float value) {
  HTTPClient http;
  
  http.begin(API_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-Key", API_KEY);
  
  String payload = "{\"metricValue\":" + String(value) + ",\"sensorType\":\"temperature\"}";
  
  int httpCode = http.POST(payload);
  
  if (httpCode > 0) {
    String response = http.getString();
    Serial.print("HTTP Response: ");
    Serial.println(response);
  } else {
    Serial.print("HTTP Error: ");
    Serial.println(httpCode);
  }
  
  http.end();
}
```

### Step 4: Configure ESP32 Code

Before uploading, update these:

```cpp
const char* SSID = "YOUR_WIFI_SSID";              // Your WiFi network
const char* PASSWORD = "YOUR_WIFI_PASSWORD";      // Your WiFi password
const char* API_URL = "http://192.168.1.100:3001/api/esp32/data";  // Your PC's IP on local network
const char* API_KEY = "your-api-key-here";        // Get from backend
```

**To find your computer's IP:**
```bash
# On Linux/Mac
ifconfig | grep "inet "

# On Windows
ipconfig | findstr "IPv4"
```

### Step 5: Connect ESP32 to Computer

1. Connect ESP32 via USB cable
2. In Arduino IDE: Tools → Port → Select COM port
3. Click **Upload**
4. Wait for upload to complete

### Step 6: Verify Data Flow

1. Open Arduino Serial Monitor (Tools → Serial Monitor)
2. Should see WiFi connection and HTTP requests
3. Check backend logs:
   ```bash
   # In Terminal 2, watch for metric submissions
   ```
4. Check frontend dashboard - metrics should appear in real-time

### Step 7: Configure SLA for ESP32

When creating an SLA:

1. Set **Metric Type**: "Temperature"
2. Set **Threshold**: Based on your sensor readings
3. Link **ESP32 Device**: Select the registered device
4. Save

Now metrics flow: ESP32 → Backend → Smart Contract → Frontend

---

## 🔄 Troubleshooting

### Issue: MetaMask won't connect

**Solution:**
- Make sure you're on "LocalHost Hardhat" network in MetaMask
- Check that Hardhat node is running (Terminal 1)
- Try refreshing the page

### Issue: Contract address not found

**Solution:**
1. Make sure you deployed contracts: `npm run dev:contracts`
2. Get address from Terminal 1 output
3. It's shown as `SLAFactory deployed to: 0x...`

### Issue: Port 3000 already in use

**Solution:**
```bash
# Kill process on port 3000
lsof -i :3000
kill -9 <PID>

# Or use different port
npm run dev:frontend -- --port 3001
```

### Issue: ESP32 won't connect to WiFi

**Solution:**
- Double-check SSID and password (case-sensitive)
- Make sure ESP32 is within WiFi range
- Check Serial Monitor for connection errors
- Restart ESP32 by pressing reset button

### Issue: ESP32 metrics not appearing in backend

**Solution:**
- Verify API_URL is correct (use your computer's local IP, not localhost)
- Check backend is running: http://localhost:3001
- Monitor backend logs for POST requests
- Verify API key is correct

### Issue: "npm: command not found"

**Solution:**
- Install Node.js from [nodejs.org](https://nodejs.org/)
- Close and reopen terminal
- Verify: `node --version`

---

## 📝 Useful Commands

```bash
# Check if ports are in use
lsof -i :3000    # Frontend
lsof -i :3001    # Backend
lsof -i :8545    # Blockchain

# View logs
tail -f backend/logs/oracle.log

# Clean installation (if issues)
rm -rf node_modules
rm package-lock.json
npm run setup

# Reset Hardhat node (delete all state)
# Just kill Terminal 1 and restart

# View smart contract deployment info
cat contracts/deployments.json
```

---

## 🎓 Next Steps

1. **Read the docs**:
   - `README.md` - Project overview
   - `ARCHITECTURE.md` - System design
   - `API.md` - All endpoints

2. **Explore code**:
   - `frontend/README.md` - React structure
   - `backend/README.md` - API implementation
   - `contracts/README.md` - Smart contract design

3. **Advanced features**:
   - Custom metrics
   - Multiple SLAs
   - Analytics dashboard
   - Production deployment

---

## 📞 Support

If something goes wrong:

1. **Check logs**:
   ```bash
   # Frontend
   Check browser console (F12)
   
   # Backend
   tail -f backend/logs/oracle.log
   
   # Contracts
   Check Terminal 1 output
   ```

2. **Verify services running**:
   - Blockchain: http://localhost:8545/
   - Backend: http://localhost:3001/
   - Frontend: http://localhost:3000/

3. **Review troubleshooting** section above

4. **Check README files** in each folder

---

**You're all set! 🎉** Go to http://localhost:3000 and create your first SLA!
    ↓
Oracle Backend (Node.js)
    ↓ (Fetch Data)
    ↓
External APIs / Sensors
    ↓
Oracle Submit Metric
    ↓
Smart Contract Update
    ↓ (Emit Event)
    ↓
Frontend Listen & Update
```

## Security Notes

⚠️ **Development Only**

- Uses test private keys (NEVER use in production)
- Hardhat node doesn't persist data
- No authentication/authorization
- Contracts are examples, not audited

## Next Steps

1. **Understand Smart Contracts**: Read `contracts/contracts/SLAContract.sol`
2. **Study Oracle Logic**: Review `backend/src/oracle.js`
3. **Explore Frontend**: Check `frontend/src/pages/Dashboard.jsx`
4. **Run Tests**: Execute `npm run test`
5. **Deploy to Testnet**: Use Sepolia or Goerli (requires gas)

## Resources

- [Hardhat Documentation](https://hardhat.org/)
- [Ethers.js Docs](https://docs.ethers.org/)
- [Solidity Docs](https://docs.soliditylang.org/)
- [React Docs](https://react.dev/)

## Support

Check logs in:

- **Frontend**: Browser DevTools (F12)
- **Backend**: `backend/logs/oracle.log`
- **Contracts**: Hardhat console output in Terminal 1

## License

MIT
