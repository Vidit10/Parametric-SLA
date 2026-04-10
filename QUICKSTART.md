# Complete Setup & Run Guide + Documentation Structure

> **From Zero to Running - Everything You Need**

This guide covers setting up the entire Parametric SLA DApp from scratch, including smart contracts, backend, frontend, and optional ESP32 IoT integration.

---

## Documentation Structure

The project documentation is organized as follows:

### Root Directory (2 Files)
- **README.md** - Project overview, architecture, quick reference, and feature summary
- **QUICKSTART.md** - This file: complete setup guide with ESP32 integration

### Component Folders (1 README Each)
- **frontend/README.md** - React UI, features, structure, development, and deployment
- **backend/README.md** - API endpoints, Oracle, WebSocket, database, and configuration  
- **contracts/README.md** - Smart contracts, state machine, testing, and deployment

---

## Quick Navigation

**New to project?** → Read README.md first (5 min), then follow this guide

**Want to setup?** → Follow the "Setup" section below

**Need ESP32?** → Jump to "ESP32 IoT Integration" section

**Working on frontend?** → Read frontend/README.md

**Working on backend?** → Read backend/README.md

**Working on contracts?** → Read contracts/README.md

---

## Prerequisites

Install these first:

- **Node.js v16+**: [nodejs.org](https://nodejs.org/)
- **Git**: [git-scm.com](https://git-scm.com/)
- **npm**: Comes with Node.js
- **MetaMask**: [metamask.io](https://metamask.io/)

Verify installation:

```bash
node --version    # v16 or higher
npm --version     # v8 or higher
git --version
```

---

## Database Architecture (JSON-Based)

This project uses **JSON file-based persistence** for development:

- **Location**: `backend/data/db.json`
- **Format**: Structured JSON with all SLA data, metrics, and events
- **Seed Data**: Pre-loaded with 1 example SLA for testing
- **No setup required**: Works immediately without database server
- **Production**: Can be switched to PostgreSQL via environment config

### Data Structure

```json
{
  "counters": { "metrics": 2, "events": 2 },
  "sla_records": [ /* all SLAs */ ],
  "metrics_data": [ /* collected metrics */ ],
  "sla_events": [ /* history logs */ ]
}
```

### Seed Data Included

When you first run the backend, it includes:
- **1 Example SLA**: Uptime monitoring (95% threshold)
- **2 Metrics**: Sample data points showing compliance
- **2 Events**: Creation and notification logs

This lets you test the full flow immediately without creating anything manually.

---

## Authentication System

The system uses **MetaMask wallet authentication** with role inference:

### Login Flow

1. **Connect Wallet** → Select MetaMask account
2. **Get Message** → Backend returns message to sign
3. **Sign Message** → Approve in MetaMask (no gas cost)
4. **Backend Verification** → Confirms signature authenticity
5. **Role Inference** → System checks if wallet is client/provider in any SLA
6. **JWT Token** → Receive authentication token
7. **Automatic Redirect** → Go to SLA list page

### Role Identification

The backend automatically identifies your role by checking SLA participation:

| Role | Condition | Badge in UI |
|------|-----------|------------|
| **customer** | Wallet is a client in any SLA | "You are customer" |
| **company** | Wallet is a provider in any SLA | "You are company" |
| **company-customer** | Wallet is both client and provider | Shows both |
| **administrator** | Wallet in `ADMIN_ADDRESSES` env var | Full system access |

### Seed Account Roles

For testing, the included seed data defines:

| Account | Address | Role | Private Key |
|---------|---------|------|-------------|
| #0 | 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 | Customer | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| #1 | 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 | Company | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |

→ Log in with Account #0 to see the example SLA as the client
→ Log in with Account #1 to see it as the provider
```bash
node --version
npm --version
git --version
```

---

## Quick Setup (5 Minutes)

### Step 1: Clone & Install

```bash
cd ~/Documents/GitHub
git clone https://github.com/Vidit10/Parametric-SLA.git
cd Parametric-SLA
npm run setup
```

**What this does:**
- Installs Node packages for root, frontend, backend, and contracts
- Sets up all dependencies
- Time: 2-3 minutes

---

### Step 2: Compile & Deploy Smart Contracts

Use **Ganache Desktop (manual)** + Hardhat deploy:

```bash
# 1) Start Ganache Desktop yourself (outside this repo)
#    RPC URL: http://127.0.0.1:7545
#    Chain ID: 1337

# 2) Deploy using Hardhat to Ganache Desktop
cd contracts
npx hardhat compile
npm run deploy:ganache
```

Use this when you want to visualize transactions and accounts in Ganache UI while still using Hardhat compile/deploy tooling.

Before deploy, set your Ganache account private key in `contracts/.env`:

```bash
cd contracts
cp .env.example .env
# Edit .env and set GANACHE_PRIVATE_KEY from Ganache Desktop account list
```

---

### Step 3: Start All Services (Use 4 Terminals)

Open terminals in the `Parametric-SLA` directory:

#### **Terminal 1: Frontend** (Port 3000/3002)
```bash
npm run dev:frontend
```
- React development server
- Opens on http://localhost:3000 (or next available port)
- Hot reloads on file changes

#### **Terminal 2: Smart Contracts (one-time deploy)**
```bash
cd contracts
npm run deploy:ganache
```
- Deploys contracts to your already running Ganache Desktop RPC (`http://127.0.0.1:7545`)
- Run once after Ganache starts, and again only if you reset Ganache state

#### **Terminal 3: Backend API Server** (Port 3001)
```bash
cd backend
npm run server
```
- Express.js REST API server
- Serves `/api/auth`, `/api/sla`, `/api/metrics` endpoints
- Uses JSON database at `backend/data/db.json`

#### **Terminal 4: Oracle Service** (Monitoring)
```bash
cd backend
npm run dev
```
- Background Oracle process
- Monitors SLA contracts
- Submits metric updates
- Processes events

---

### Step 4: Configure MetaMask (One-Time)

#### Add Ganache Network

1. Open MetaMask browser extension
2. Click **network dropdown** (top-left) → **"Add Network"**
3. Enter these details:
  - **Network Name**: `Local Ganache`
  - **RPC URL**: `http://127.0.0.1:7545`
  - **Chain ID**: `1337` (or what your Ganache Desktop shows)
  - **Currency Symbol**: `ETH`
  - **Block Explorer**: (leave blank)
4. Click **"Save"**

#### Import Test Accounts

**Account #0 - Client:**
1. In MetaMask, click **account icon** → **"Import Account"**
2. Choose **"Private Key"** method
3. Paste Ganache Desktop account private key (from Ganache UI)
   ```
  0x...from your Ganache Desktop account...
   ```
4. Click **"Import"** → Name it `Test Client`

**Account #1 - Provider:**
1. Repeat the import process
2. Paste another Ganache Desktop account private key
   ```
  0x...another Ganache Desktop account key...
   ```
3. Name it `Test Provider`

**Account #2 - Extra (Optional):**
```
0x...optional third Ganache Desktop account key...
```

---

## Running the Application

### Open in Browser

Once all 4 terminals are running:

```
http://localhost:3000
```

### First Login

1. **Connect Wallet** → Select MetaMask account (Account #0)
2. **Sign Message** → Approve in MetaMask popup (no gas cost)
3. **Automatic Redirect** → See SLA list page
4. **Role Badge** → "You are customer" (because Account #0 is the client in seed SLA)

### Test with Seed Data

The system pre-loads 1 example SLA for testing:

1. **View Seed SLA**
   - Address: `0x0000...0001`
   - Metric: Uptime (95% threshold)
   - Status: CREATED
   - Shows your role based on account

2. **Click "View More"**
   - Opens modal with event history
   - Shows timestamps and event types
   - Example: SLA_CREATED, PROVIDER_NOTIFIED

3. **Switch Accounts**
   - In MetaMask, select Account #1
   - Refresh or reload page
   - Role badge changes to "You are company"
   - Same SLA visible (you're the provider)

---

## Verification Checklist

Before proceeding, verify:

- [ ] Ganache Desktop is running without errors
- [ ] 3 terminals running without errors (frontend, backend API, oracle)
- [ ] Frontend accessible at http://localhost:3000 (or 3002)
- [ ] Backend API responding at http://localhost:3001/health
- [ ] Ganache RPC available at http://127.0.0.1:7545
- [ ] MetaMask connected to Local Ganache network
- [ ] Can see seed SLA in the list
- [ ] "View More" opens history modal with 2 events

---

## Testing the Seed SLA

The system comes with 1 example SLA already in the database. Here's how to test it:

### As Client (Account #0: 0x...ef)

1. Open http://localhost:3000
2. Click **"Connect Wallet"**
3. Select MetaMask Account #0
4. Click **"Sign Message"** (in MetaMask popup)
5. You should see:
   - Role badge: **"You are customer"**
   - 1 SLA in list: **"uptime"** metric with 95% threshold
   - Payment: 5 ETH, Provider stake: 2 ETH
6. Click **"View More"** to see history:
   - Event 1: SLA_CREATED (2026-04-10T00:00:00Z)
   - Event 2: PROVIDER_NOTIFIED (2026-04-10T00:05:00Z)

### As Provider (Account #1: 0x...cd)

1. In MetaMask, **switch to Account #1**
2. Refresh the page (or just click the list again)
3. You should see:
   - Role badge: **"You are company"**
   - Same 1 SLA in list (because you're the provider)
   - Same event history

---

## Create a New SLA Workflow

### As Client (Account #0)

1. Click **"Create New SLA"** button
2. Fill in:
   - **Metric Name**: "Uptime %"
   - **Threshold**: 99.5%
   - **Duration**: 30 days
   - **Payment Amount**: 10 ETH
   - **Provider Address**: Account #1 (0x70997970C51812dc3A010C7d01b50e0d17dc79C8)
3. Click **"Create SLA"**
4. Approve MetaMask transaction
5. Wait for confirmation → New SLA appears in list
6. Client payment is auto-deposited into SLA escrow during creation

### As Provider (Account #1)

1. Refresh page (or switch to Account #1 in MetaMask)
2. You'll see both SLAs now:
   - Original seed SLA (as provider)
   - New SLA (pending acceptance)
3. For the new SLA, click **"Accept"** or **"Decline"**
4. If accepting, approve MetaMask transaction
5. Provider stake is deposited as part of acceptance/funding flow

### SLA Becomes Active

- Both have funded contract
- Status changes to ACTIVE
- Metrics can now be monitored
- Backend Oracle tracks compliance

---

## Escrow-Correct Settlement Rules (Final)

- Settlement payouts are executed from SLA contract escrow.
- Admin/deployer/oracle wallet is not used as an external payout source.
- If admin settlement fails, it indicates contract preconditions or signer/arbitrator alignment issues.

### Required signer alignment

- `ORACLE_PRIVATE_KEY` (backend) must correspond to the signer expected by your contract settlement path.
- For latest deployments, redeploy and use the current contract/factory artifacts and addresses.

### After any contract changes

```bash
cd contracts
npm run deploy:ganache
```

Then update:

- `frontend/.env` → `VITE_CONTRACT_ADDRESS=<new SLAFactory address>`
- `backend/.env` → `SLA_FACTORY_ADDRESS=<new SLAFactory address>` and correct `ORACLE_PRIVATE_KEY`

---

## Testing Metrics Submission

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

## ESP32 IoT Integration (Optional)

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

## Common Troubleshooting

### Issue: MetaMask won't connect

**Solution:**
- Make sure you're on "Local Ganache" network in MetaMask
- Check that Ganache Desktop is running and RPC is `http://127.0.0.1:7545`
- Try refreshing the page

### Issue: Contract address not found

**Solution:**
1. Make sure Ganache Desktop is running
2. Redeploy contracts: `cd contracts && npm run deploy:ganache`
3. Get address from deploy output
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

## Common Commands

```bash
# Check if ports are in use
lsof -i :3000    # Frontend
lsof -i :3001    # Backend
lsof -i :7545    # Ganache

# View logs
tail -f backend/logs/oracle.log

# Clean installation (if issues)
rm -rf node_modules
rm package-lock.json
npm run setup

# Reset Ganache state
# In Ganache Desktop: restart workspace / quickstart chain, then redeploy contracts

# View smart contract deployment info
cat contracts/deployments.json
```

---

## Resources

- [Hardhat Documentation](https://hardhat.org/)
- [Ethers.js Docs](https://docs.ethers.org/)
- [Solidity Docs](https://docs.soliditylang.org/)
- [React Docs](https://react.dev/)
