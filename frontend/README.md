# Frontend - React DApp UI

React-based user interface for creating, accepting, and monitoring SLAs with real-time metrics tracking.

## 🎯 Overview

The frontend is a single-page React application that provides:

- **SLA Creation**: Multi-step wizard for creating new SLAs
- **SLA Management**: Accept/decline provider offers
- **Real-time Monitoring**: Dashboard with live metrics and status
- **WebSocket Updates**: Instant notifications on metrics/breaches
- **MetaMask Integration**: Connect and sign transactions
- **Role-based UI**: Client, Provider, and Admin views

## 🚀 Quick Start

### Install & Run

```bash
cd frontend
npm install
npm run dev
```

Starts on `http://localhost:3000`

### Environment Setup

Create `.env.local`:

```
VITE_CONTRACT_ADDRESS=0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
VITE_RPC_URL=http://127.0.0.1:8545
```

Get the contract address from smart contract deployment.

## 📁 Project Structure

```
src/
├── pages/                 # Page components
│   ├── Login.jsx         # Authentication (Email/MetaMask)
│   ├── Dashboard.jsx     # Main dashboard
│   ├── CreateSLA.jsx     # SLA creation form
│   ├── ProviderAccept.jsx # Provider acceptance interface
│   ├── AdminDashboard.jsx # Admin analytics
│   └── SLAMetrics.jsx    # Real-time metrics display
│
├── components/           # Reusable components
│   ├── Navbar.jsx        # Navigation
│   ├── SLAList.jsx       # SLA listing with filtering
│   ├── ProviderAccept.jsx # Accept/decline interface
│   ├── EventListener.jsx # Contract event monitor
│   └── ProtectedRoute.jsx # Auth guard
│
├── services/            # External APIs
│   ├── contractService.js   # Ethers.js smart contract interactions
│   └── walletService.js     # MetaMask wallet connection
│
├── hooks/              # Custom React hooks
│   └── useWebSocket.js # WebSocket connection hook
│
├── store/             # State management (Zustand)
│   ├── authStore.js   # Authentication state
│   └── slaStore.js    # SLA data state
│
├── utils/            # Utility functions
│   ├── helpers.js    # Common helper functions
│   └── toast.js      # Toast notifications
│
├── App.jsx           # Main app component
└── main.jsx          # Entry point
```

## 🔑 Key Features

### Authentication
- **Email/Password Login** - Works offline, stored in localStorage
- **MetaMask Wallet** - Connect and auto-detect role
- **Demo Accounts** - Instant access for testing
- **Protected Routes** - Role-based access control

### SLA Management
- **Create**: Multi-step form with validation
- **Accept/Decline**: Provider response interface
- **Monitor**: Real-time status and metrics
- **Settle**: View settlement details and history

### Real-time Updates
- **WebSocket Connection**: Automatic connection to backend
- **Live Metrics**: Metric updates broadcast instantly
- **Status Changes**: SLA state changes reflected immediately
- **Breach Alerts**: Instant notifications on threshold violations
- **Fallback Polling**: 5-second polling if WebSocket unavailable

### Data Visualization
- **Metrics Charts**: Line charts showing metric history
- **Statistics**: Min, max, average, compliance percentage
- **Status Indicators**: Color-coded state badges
- **Compliance Dashboard**: Overall compliance metrics

## 🛠️ Build & Deploy

### Development

```bash
npm run dev
```

Hot module reloading enabled.

### Production Build

```bash
npm run build
```

Output in `dist/` folder.

### Preview Build

```bash
npm run preview
```

Test production build locally.

## 📦 Dependencies

- **React** - UI framework
- **Vite** - Build tool
- **Ethers.js v6** - Blockchain interaction
- **Material-UI** - Component library
- **Zustand** - State management
- **Recharts** - Charts and graphs
- **Axios** - HTTP client

## 🔗 API Integration

### Contract Service
```javascript
// In src/services/contractService.js
- connectContract()      // Connect to SLA contract
- createSLA(params)      // Create new SLA
- acceptSLA(slaId)       // Provider accepts
- declineSLA(slaId)      // Provider declines
- getMetrics(slaId)      // Fetch SLA metrics
- settleSLA(slaId)       // Trigger settlement
```

### Backend APIs
```
GET  /api/sla/:id/settlement    # Get settlement details
POST /api/metrics/submit        # Submit metric
GET  /api/metrics/:address      # Get metrics for SLA
```

## 🌐 WebSocket Connection

Automatic WebSocket connection in `useWebSocket` hook:

```javascript
const { subscribe, unsubscribe, isConnected } = useWebSocket();

// Subscribe to SLA updates
subscribe('sla-id', (data) => {
  // Handle metric/status updates
});
```

Messages:
- `METRIC_UPDATE` - New metric value
- `STATUS_CHANGE` - SLA state changed
- `BREACH_ALERT` - Threshold violation
- `SETTLEMENT_COMPLETE` - Settlement finished

## 💾 State Management (Zustand)

### Auth Store
```javascript
// Authentication state
isAuthenticated
user
role
token
walletAddress
balance
```

### SLA Store
```javascript
// SLA data
slas              // Array of all SLAs
selectedSLA       // Currently viewing
metrics           // Metric history
events            // Event log
```

## 🧪 Testing

The frontend can be tested manually:

1. Create multiple SLAs with different thresholds
2. Accept/decline as provider
3. Submit metrics via backend API
4. Verify real-time updates on dashboard
5. Check breach detection and alerts
6. Test settlement flow

## 🐛 Debugging

### Browser Console
- Check for JavaScript errors (F12)
- Monitor network requests (Network tab)
- Inspect React components (React DevTools)

### MetaMask
- Verify you're on LocalHost Hardhat network
- Check account balance has funds
- Review transaction details before signing

## 📚 Learn More

- [React Docs](https://react.dev/)
- [Ethers.js Docs](https://docs.ethers.org/)
- [Vite Docs](https://vitejs.dev/)
- [Material-UI Docs](https://mui.com/)

## 🚀 Deployment

For production deployment:

1. Build: `npm run build`
2. Upload `dist/` to hosting (Vercel, Netlify, etc.)
3. Set environment variables on hosting
4. Point DNS to deployed URL
5. Update contract addresses if needed
