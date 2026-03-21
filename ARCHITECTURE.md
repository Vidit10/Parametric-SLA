# ARCHITECTURE DOCUMENTATION

## 📐 System Architecture Overview

Complete technical architecture of Parametric SLA DApp.

---

## 🏛️ High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interface                           │
│                     (React Frontend @ 3000)                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Admin Dashboard │ Client Portal │ Provider Portal        │   │
│  │ - Statistics    │ - SLA List    │ - Pending SLAs         │   │
│  │ - Analytics     │ - Create SLA  │ - Accept SLA           │   │
│  │ - Management    │ - Monitor     │ - Performance          │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────┬───────────────────────────────────────────────┘
                  │
         ┌────────┴────────┐
         │                 │
┌────────▼──────────┐  ┌───▼──────────────┐
│   REST API -v1    │  │  Real-time WS    │
│ (Express @ 5000)  │  │  (Optional)      │
│                   │  │                  │
│ • /api/auth       │  │ • Events         │
│ • /api/sla        │  │ • Notifications  │
│ • /api/metrics    │  │                  │
│ • /api/oracle     │  │                  │
└────────┬──────────┘  └──────────────────┘
         │
         │ JSON-RPC (HTTP/WS)
         │
    ┌────▼──────────────────────────────────┐
    │      Ethereum Blockchain              │
    │   (Hardhat/Sepolia/Mainnet)          │
    │                                       │
    │  ┌───────────────────────────────┐   │
    │  │    SLAFactory Contract        │   │
    │  │ • createSLA()                 │   │
    │  │ • getDeployedSLAs()           │   │
    │  │ • Events: SLADeployed         │   │
    │  └───────────────────────────────┘   │
    │                                       │
    │  ┌───────────────────────────────┐   │
    │  │    SLAContract (instances)    │   │
    │  │ • depositClientFunds()        │   │
    │  │ • depositProviderStake()      │   │
    │  │ • updateMetric()              │   │
    │  │ • initiateDispute()           │   │
    │  │ • Events: State/Fund changes  │   │
    │  └───────────────────────────────┘   │
    │                                       │
    └────────┬───────────────────────────────┘
             │
    ┌────────▼──────────────────┐
    │  Oracle Service           │
    │  (Node.js Process)       │
    │                          │
    │ • Monitor SLAs          │
    │ • Fetch Metrics         │
    │ • Submit Data           │
    │ • Listen to Events      │
    └────────┬─────────────────┘
             │
    ┌────────▼──────────────────┐
    │  External Data Sources   │
    │                          │
    │ • APIs (uptime, etc)    │
    │ • IoT Sensors           │
    │ • Market Data           │
    │ • Weather Services      │
    └──────────────────────────┘
```

---

## 🗂️ Directory Structure & Responsibilities

```
Parametric-SLA/
│
├── frontend/                          # React Application
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx              # Authentication (Email/Wallet)
│   │   │   ├── AdminDashboard.jsx     # Analytics & Management
│   │   │   ├── ClientDashboard.jsx    # SLA Management
│   │   │   └── CreateSLA.jsx          # Form for new SLAs
│   │   │
│   │   ├── components/
│   │   │   ├── Navbar.jsx             # Navigation (Role-aware)
│   │   │   ├── ProtectedRoute.jsx     # Auth Guard
│   │   │   ├── MetricChart.jsx        # Recharts Visualization
│   │   │   └── SLAForm.jsx            # Form Components
│   │   │
│   │   ├── services/
│   │   │   ├── walletService.js       # MetaMask Integration
│   │   │   ├── contractService.js     # Smart Contract Calls
│   │   │   └── apiService.js          # REST API Client
│   │   │
│   │   ├── store/
│   │   │   ├── authStore.js           # Zustand (Auth State)
│   │   │   └── slaStore.js            # SLA State Management
│   │   │
│   │   ├── utils/
│   │   │   ├── toast.js               # Notifications
│   │   │   ├── formatters.js          # Data Formatting
│   │   │   └── validators.js          # Input Validation
│   │   │
│   │   ├── App.jsx                    # Main App & Routing
│   │   ├── index.css                  # Global Styles
│   │   └── main.jsx                   # Entry Point
│   │
│   ├── .env.local                     # ⚙️ Configuration
│   ├── package.json                   # Dependencies
│   └── vite.config.js                 # Build Config
│
├── backend/                           # Node.js API Server
│   ├── src/
│   │   ├── routes/
│   │   │   ├── authRoutes.js          # Login/Token endpoints
│   │   │   ├── slaRoutes.js           # SLA CRUD operations
│   │   │   ├── metricsRoutes.js       # Metrics queries
│   │   │   └── oracleRoutes.js        # Oracle interface
│   │   │
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js      # JWT Verification
│   │   │   └── errorHandler.js        # Error Processing
│   │   │
│   │   ├── services/
│   │   │   ├── contractService.js     # Contract Interaction
│   │   │   ├── metricsService.js      # Metrics Business Logic
│   │   │   └── authService.js         # Authentication Logic
│   │   │
│   │   ├── utils/
│   │   │   ├── logger.js              # Winston Logging
│   │   │   └── validators.js          # Data Validation
│   │   │
│   │   ├── oracle/
│   │   │   ├── oracleService.js       # Main Oracle Logic
│   │   │   ├── dataProvider.js        # Data Fetching
│   │   │   └── eventListener.js       # Event Monitoring
│   │   │
│   │   └── index.js                   # Express App Setup
│   │
│   ├── logs/                          # Log Files
│   ├── .env.local                     # ⚙️ Configuration
│   ├── package.json                   # Dependencies
│   └── README.md                      # Backend Documentation
│
├── contracts/                         # Smart Contracts
│   ├── contracts/
│   │   ├── SLAFactory.sol             # Factory Pattern
│   │   └── SLAContract.sol            # Individual SLA Logic
│   │
│   ├── test/
│   │   └── SLA.test.js                # Contract Tests
│   │
│   ├── scripts/
│   │   └── deploy.js                  # Deployment Script
│   │
│   ├── .env.local                     # ⚙️ Configuration
│   ├── hardhat.config.js              # Hardhat Config
│   └── package.json                   # Dependencies
│
├── Documentation/
│   ├── README.md                      # Main Overview
│   ├── GETTING_STARTED.md             # Quick Start
│   ├── DEPLOYMENT.md                  # Deploy Instructions
│   ├── API.md                         # API Reference
│   ├── ARCHITECTURE.md                # This File
│   └── TROUBLESHOOTING.md             # Common Issues
│
├── Scripts/
│   ├── setup.sh                       # Initial Setup
│   ├── run-all.sh                     # Run All Services
│   ├── deploy.sh                      # Deploy Contracts
│   ├── run-hardhat.sh                 # Hardhat Node Only
│   ├── run-backend.sh                 # Backend Only
│   └── run-frontend.sh                # Frontend Only
│
└── Configuration Files
    ├── package.json                   # Root Dependencies
    ├── .gitignore                     # Git Ignore Rules
    └── .env.example                   # Example Config
```

---

## 🔄 Data Flow Diagrams

### 1. User Authentication Flow

```
┌─────────────────────┐
│   User Interface    │
│   (React)           │
└──────────┬──────────┘
           │
     ┌─────▼──────┐
     │ Choose:    │
     │ • Email    │
     │ • Wallet   │
     │ • Demo     │
     └──┬──────┬──┬────┐
        │      │  │    │
   ┌────▼─┐  ┌─▼──────┼───┐  ┌─────────┐
   │Email │  │Wallet  │Demo│  │Backend  │
   │Login │  │Login   │    │  │API      │
   └────┬─┘  └─┬──────┼───┘  │         │
        │      │      │      │         │
        └──────┼──────┴──────▶ /auth/login
               │             │ /auth/wallet-login
               │             │ /auth/demo
               │             │
               │         ┌───▼────────────┐
               │         │ Verify:        │
               │         │ • Credentials  │
               │         │ • Signature    │
               │         │ • DB Record    │
               │         └───┬────────────┘
               │             │
        ┌──────┴─────────────▼──────┐
        │   Generate JWT Token      │
        └──────┬─────────────────────┘
               │
        ┌──────▼──────────────────┐
        │  localStorage.token     │
        │  localStorage.user      │
        └──────┬──────────────────┘
               │
        ┌──────▼──────────────────┐
        │  Redirect by Role:      │
        │  • Admin → /admin       │
        │  • Client → /dashboard  │
        │  • Provider → /provider │
        └──────────────────────────┘
```

### 2. SLA Creation Flow

```
┌──────────────────────────┐
│ Client fills SLA form    │
│ • Provider address       │
│ • Metric name            │
│ • Threshold              │
│ • Duration               │
│ • Client Payment         │
│ • Provider Stake         │
└────────────┬─────────────┘
             │
      ┌──────▼──────────────────┐
      │ Frontend Validation     │
      │ • Check address format  │
      │ • Validate amounts      │
      │ • Check required fields │
      └──────┬─────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ Call contractService.createSLA()│
      │ • Get contract instance        │
      │ • Build transaction            │
      │ • Send to Ethers.js            │
      └──────┬──────────────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ Smart Contract Execution        │
      │ (SLAFactory.createSLA())        │
      │                                 │
      │ • Validate inputs              │
      │ • Deploy new SLAContract       │
      │ • Emit SLACreated event        │
      │ • Return contract address      │
      └──────┬──────────────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ Frontend receives address       │
      │ • Update UI                    │
      │ • Save to localStorage         │
      │ • Show success message         │
      │ • Redirect to SLA details      │
      └──────────────────────────────────┘
```

### 3. Metric Submission Flow

```
┌──────────────────────────┐
│ Oracle Service Triggered │
│ (Every 5 minutes)        │
└────────────┬─────────────┘
             │
      ┌──────▼──────────────────┐
      │ Fetch External Data     │
      │ • Call API              │
      │ • Read Sensor           │
      │ • Query Database        │
      └──────┬──────────────────┘
             │
      ┌──────▼──────────────────┐
      │ Validate Data           │
      │ • Check bounds          │
      │ • Verify freshness      │
      │ • Error handling        │
      └──────┬──────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ Submit to API                   │
      │ POST /api/oracle/submit-metric  │
      │ {slaId, metric, value}          │
      └──────┬──────────────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ Backend Processes Submission    │
      │ • Auth verification            │
      │ • Validate SLA exists          │
      │ • Check SLA is active          │
      │ • Call contract.updateMetric() │
      └──────┬──────────────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ Smart Contract Processing      │
      │ (SLAContract.updateMetric())    │
      │                                 │
      │ • Record metric in history     │
      │ • Update performance stats     │
      │ • Check if breach             │
      │ • Auto-settle if needed       │
      │ • Emit MetricUpdated event    │
      └──────┬──────────────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ Frontend Listens for Events    │
      │ (via event polling/websocket)  │
      │                                 │
      │ • Update metric display        │
      │ • Refresh charts               │
      │ • Show notifications           │
      │ • Update compliance rate       │
      └──────────────────────────────────┘
```

---

## 🔗 Component Interactions

### Frontend Components

```
App.jsx (Main)
│
├── ProtectedRoute
│   ├── AdminDashboard
│   │   ├── StatisticsCards
│   │   ├── AnalyticsCharts
│   │   │   ├── LineChart (Performance Trends)
│   │   │   ├── PieChart (SLA Distribution)
│   │   │   ├── BarChart (Breaches)
│   │   │   └── AreaChart (Metrics)
│   │   └── ManagementTable
│   │
│   ├── ClientDashboard
│   │   ├── SLAList
│   │   │   └── SLACard
│   │   │       ├── Status Badge
│   │   │       ├── Quick Stats
│   │   │       └── Action Buttons
│   │   ├── CreateSLAForm
│   │   │   ├── ProviderInput
│   │   │   ├── MetricInput
│   │   │   ├── ThresholdInput
│   │   │   ├── DurationInput
│   │   │   └── PaymentInput
│   │   └── AnalyticsPanel
│   │
│   └── ProviderDashboard
│       ├── PendingSLAs
│       └── ActiveSLAs
│
└── Login (No Protection)
    ├── EmailForm
    │   ├── EmailInput
    │   ├── PasswordInput
    │   └── RoleSelector
    │
    ├── WalletMode
    │   ├── MetaMaskDetector
    │   └── ConnectButton
    │
    └── DemoLogin
        └── QuickAccessButtons

Navbar (Across all pages)
├── Logo
├── Navigation Links (Role-based)
└── User Menu
    ├── Profile
    ├── Settings
    └── Logout/Disconnect
```

### State Management

```
Zustand Stores
│
├── authStore
│   ├── user
│   ├── token
│   ├── role
│   ├── walletAddress
│   ├── balance
│   ├── isWalletConnected
│   │
│   ├── login()
│   ├── logout()
│   ├── loginWithWallet()
│   ├── disconnectWallet()
│   ├── setWalletInfo()
│   └── Methods auto-sync to localStorage
│
├── slaStore
│   ├── slas[]
│   ├── selectedSLA
│   ├── metrics[]
│   │
│   ├── fetchSLAs()
│   ├── createSLA()
│   ├── updateSLA()
│   └── addMetric()
│
└── uiStore
    ├── loading
    ├── error
    ├── notification
    │
    ├── setLoading()
    ├── setError()
    └── showNotification()
```

---

## 🛠️ Service Layer Architecture

### Frontend Services

```
walletService.js
├── isWalletAvailable()
├── initializeProvider()
├── requestAccount()
├── getAccount()
├── getBalance()
├── getSigner()
├── onAccountsChanged()
├── onChainChanged()
├── getChecksumAddress()
└── isValidAddress()

contractService.js
├── getSLAFactoryContract()
├── getSLAContract(address)
├── createSLA(params)
├── depositClientFunds(slaAddress, amount)
├── depositProviderStake(slaAddress, amount)
├── updateMetric(slaAddress, value)
├── getSLADetails(slaAddress)
├── getUserSLAs(address)
├── deriveUserRole(address)
└── getUserProfile(address)

apiService.js
├── POST /api/auth/login
├── POST /api/auth/wallet-login
├── GET /api/sla/list
├── POST /api/sla/create
├── GET /api/metrics/:slaId
├── GET /api/metrics/:slaId/analytics
└── GET /api/oracle/status
```

### Backend Services

```
authService.js
├── generateToken()
├── verifyToken()
├── hashPassword()
├── comparePassword()
├── decodeWalletSignature()
└── createSession()

contractService.js
├── initializeProvider()
├── getSigner()
├── getSLAFactory()
├── createSLA()
├── getMetricHistory()
├── getPerformanceMetrics()
└── submitMetric()

metricsService.js
├── recordMetric()
├── calculateCompliance()
├── detectBreach()
├── generateAnalytics()
└── exportCSV()

oracleService.js
├── startMonitoring()
├── fetchData()
├── validateData()
├── submitToContract()
└── handleEvents()
```

---

## 📡 API Endpoints Structure

```
/health
    └── GET - Health check

/api/auth
    ├── POST /login - Email login
    ├── POST /wallet-login - Wallet login
    ├── POST /verify - Verify token
    ├── POST /refresh - Refresh token
    └── GET /wallet-message/:address - Get signature message

/api/sla
    ├── GET /list - List user SLAs
    ├── GET /:slaId - Get SLA details
    ├── POST /create - Create new SLA
    ├── GET /:slaId/history - Get SLA history
    └── POST /:slaId/dispute - Initiate dispute

/api/metrics
    ├── GET /:slaId - Get metrics
    ├── GET /:slaId/summary - Get metrics summary
    ├── GET /:slaId/analytics - Get analytics
    └── GET /:slaId/export - Export as CSV

/api/oracle
    ├── POST /submit-metric - Submit metric (Oracle)
    ├── GET /status - Oracle status
    ├── GET /config - Oracle configuration
    ├── GET /history - Submission history
    ├── GET /datasource - Data source status
```

---

## 🔐 Security Architecture

```
Frontend Security Layer
├── Input Validation
│   ├── Address format check
│   ├── Amount validation
│   └── Required field check
├── MetaMask Integration
│   ├── Signature verification
│   ├── Account validation
│   └── Network check
└── localStorage Security
    ├── Token encryption (optional)
    ├── Session timeout
    └── Cookie flags

Backend Security Layer
├── JWT Authentication
│   ├── Token generation
│   ├── Token verification
│   └── Token expiration
├── Request Validation
│   ├── Input sanitization
│   ├── Rate limiting
│   └── CORS validation
└── Access Control
    ├── Role-based access
    ├── Resource ownership
    └── Admin checks

Blockchain Security Layer
├── Smart Contract Validations
│   ├── Address validation
│   ├── Amount checks
│   └── State verification
├── Event Auditing
│   ├── All transactions logged
│   ├── Complete history
│   └── Immutable records
└── Escrow Management
    ├── Automated funds holding
    ├── Condition-based distribution
    └── Dispute resolution
```

---

## 📊 State Management Flow

```
User Action (Click, Form Submit)
    ↓
Handler Function (onClick, onSubmit)
    ↓
Validation Logic
    ↓
Service Call (walletService, contractService, API)
    ↓
Async Operation (Promise)
    ↓
Zustand Store Update
    ├── authStore.updateUser()
    ├── slaStore.addSLA()
    └── uiStore.setLoading()
    ↓
Component Re-render (React Hook)
    ↓
UI Update (Display new data)
    ↓
localStorage Sync (Zustand persist)
```

---

## 🔄 Event System

### Smart Contract Events

```
SLAContract emits:
├── SLACreated(client, provider, metric, threshold)
├── ClientFunded(client, amount)
├── ProviderFunded(provider, amount)
├── MetricUpdated(value, timestamp)
├── MetricHistoryRecorded(value, breached)
├── SLABreached(reason, timestamp)
├── SLASucceeded()
├── FundsDistributed(recipient, amount, reason)
├── DisputeInitiated(initiator, reason)
├── DisputeResolved(winner, resolution)
├── EmergencyPaused(pauser)
└── EmergencyResumed(resumer)

Frontend Listeners:
├── Contract Event Polling (5s intervals)
├── WebSocket (Optional real-time)
└── localStorage Sync triggers immediate update
```

---

## 📦 Data Models

### SLA Object

```javascript
{
  id: "sla-001",
  client: "0xabc...def",
  provider: "0x1234...5678",
  metric: "uptime",
  threshold: 99.5,
  status: "ACTIVE",         // CREATED|FUNDED|ACTIVE|BREACHED|SUCCESS
  currentMetricValue: 99.8,
  avgMetricValue: 99.6,
  totalBreaches: 2,
  breachRate: 5.5,
  clientPayment: "10",
  providerStake: "5",
  duration: 2592000,
  startTime: 1710960000,
  createdAt: "2024-03-22T10:00:00Z"
}
```

### Metric Record

```javascript
{
  timestamp: 1710996600000,
  value: 99.8,
  breached: false,
  status: "OK"
}
```

### Performance Metrics

```javascript
{
  availability: 94.67,
  reliability: 98.5,
  responseTime: 245,
  errorRate: 1.5,
  complianceRate: 94.67
}
```

---

## 🧪 Testing Architecture

```
Frontend Tests
├── Unit Tests
│   ├── Component tests (React Testing Library)
│   ├── Service tests (walletService, contractService)
│   └── Store tests (authStore, slaStore)
├── Integration Tests
│   ├── Auth flow
│   ├── SLA creation
│   └── Metric submission
└── E2E Tests (Cypress)
    ├── Full user journey
    ├── Wallet connection
    └── Dashboard functionality

Backend Tests
├── Unit Tests
│   ├── Route handlers
│   ├── Middleware
│   └── Services
├── Integration Tests
│   ├── API endpoints
│   ├── Database/Contract interaction
│   └── Authentication flow
└── Load Tests
    ├── Concurrent users
    ├── Request throughput
    └── Response times

Contract Tests
├── Unit Tests
│   ├── Individual functions
│   ├── State changes
│   └── Events
├── Integration Tests
│   ├── Factory + Individual contracts
│   ├── Fund management
│   └── Dispute resolution
└── Security Tests
    ├── Access control
    ├── Integer overflow
    └── Reentrancy
```

---

## 🚀 Deployment Architecture

```
Development
├── Local Hardhat (localhost:8545)
├── Local Backend (localhost:5000)
├── Local Frontend (localhost:3000)
└── localStorage (Browser)

Testnet
├── Sepolia Hardhat
├── Heroku/AWS Backend
├── Vercel Frontend
└── Testnet RPC (Infura)

Mainnet
├── Ethereum Mainnet
├── Production AWS/DigitalOcean
├── Vercel/Netlify Frontend
└── Mainnet RPC (Infura)
```

---

## 📈 Scalability Considerations

### Current Limitations

- Single RPC endpoint
- No caching layer
- No database (could add MongoDB)
- Synchronous metric submission

### Scalability Improvements

```
Short-term:
├── Add Redis caching
├── Implement database
├── Add request queuing
└── Implement pagination

Medium-term:
├── Multi-node blockchain setup
├── Load balancers
├── CDN for static assets
└── Distributed oracle network

Long-term:
├── Layer 2 scaling (Polygon, Optimism)
├── IPFS for data storage
├── GraphQL API
└── Microservices architecture
```

---

**Architecture Last Updated**: March 22, 2024  
**Version**: 1.0.0
