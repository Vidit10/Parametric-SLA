# Wallet Integration & Authentication System

## ✅ Completed Features

### 1. **WalletService Module** (`src/services/walletService.js`)

- ✅ MetaMask availability detection
- ✅ Wallet connection with account request
- ✅ Account retrieval without prompting
- ✅ ETH balance queries
- ✅ Network/chain change detection
- ✅ Account change listeners
- ✅ Wallet disconnect functionality
- ✅ Address validation and checksumming

### 2. **Enhanced Auth Store** (`src/store/authStore.js`)

- ✅ Dual login support: Email/Password + Web3 Wallet
- ✅ Wallet address persistence
- ✅ ETH balance tracking
- ✅ Wallet connection status
- ✅ Role-based state management
- ✅ localStorage persistence via Zustand

### 3. **Updated Login Page** (`src/pages/Login.jsx`)

- ✅ Email/Password form login
- ✅ MetaMask wallet detection
- ✅ Login mode toggle (Email ↔ Wallet)
- ✅ One-click wallet connection
- ✅ Account display with checksummed address
- ✅ Demo account quick access
- ✅ Graceful error handling
- ✅ Loading states

### 4. **Enhanced Navbar** (`src/components/Navbar.jsx`)

- ✅ Display wallet address (short format)
- ✅ Show user name or wallet address
- ✅ Disconnect wallet option
- ✅ Wallet indicator in dropdown menu
- ✅ Responsive layout

### 5. **Contract Service Enhancements** (`src/services/contractService.js`)

- ✅ User role derivation based on contract state
- ✅ User balance fetching
- ✅ User SLA queries (structure ready for contract integration)
- ✅ User stakes queries (structure ready for contract integration)
- ✅ Complete user profile retrieval

## 🔄 How It Works

### Wallet Connection Flow

```
User clicks "Connect MetaMask"
        ↓
walletService.requestAccount()
        ↓
MetaMask prompts user to approve
        ↓
contractService.getUserProfile() fetches:
  - User balance
  - User role (derived from contract or hardcoded admin list)
  - User's created SLAs
  - User's stakes
        ↓
authStore.loginWithWallet() stores:
  - walletAddress
  - role (derived)
  - balance
  - isWalletConnected = true
        ↓
Redirect to dashboard (/admin for admin, /dashboard for client)
```

### Email/Password Login (Traditional)

```
User enters email/password
        ↓
Form validation
        ↓
authStore.login() stores:
  - user data
  - role (selected)
  - mock token
        ↓
Redirect to dashboard
```

## 🚀 Usage Examples

### Connecting a Wallet

```javascript
import walletService from "@/services/walletService";
import contractService from "@/services/contractService";

// Request wallet connection
const { account } = await walletService.requestAccount();

// Get user profile from contract
const profile = await contractService.getUserProfile(account);
// Returns: { account, balance, slas, stakes, role, timestamp }

// Check balance
const balance = await walletService.provider.getBalance(account);
```

### Logging in with Wallet

```javascript
import useAuthStore from "@/store/authStore";

const { loginWithWallet } = useAuthStore();

// Login with derived role
loginWithWallet(walletAddress, derivedRole, {
  name: `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`,
  address: walletAddress,
  balance: userBalance,
});
```

### Listening to Wallet Changes

```javascript
import walletService from "@/services/walletService";

// Account changed
walletService.onAccountsChanged((newAccount) => {
  console.log("Account switched to:", newAccount);
  // Update UI or re-authenticate
});

// Network changed
walletService.onChainChanged((newChainId) => {
  console.log("Network changed to chain:", newChainId);
  // Validate user is on correct network
});
```

## 📋 Admin Configuration

To set admin addresses, create environment variables in `.env.local`:

```env
VITE_ADMIN_ADDRESS=0x8ba1f109551bd432803012645ac136ddd64dba72
```

Or modify the `deriveUserRole()` method in contractService.js:

```javascript
const adminAddresses = ["0xYourAdminAddress", "0xAnotherAdminAddress"];
```

## 🔐 Security Notes

- **Private Keys**: Never ask users for private keys. Always use MetaMask signatures.
- **Token Storage**: Wallet logins use `wallet_${address}` tokens. Consider using actual JWT tokens from backend.
- **Contract Addresses**: Update `VITE_CONTRACT_ADDRESS` in `.env.local` after deployment.
- **Admin List**: Keep admin addresses in environment variables, not hardcoded.

## ⚙️ Configuration Files

### `.env.local` Required Variables

```env
VITE_CONTRACT_ADDRESS=0x5FbDB2315678afccb333f8a9c45b9d3d89193282a
VITE_ADMIN_ADDRESS=0x8ba1f109551bd432803012645ac136ddd64dba72
```

## 🔗 Next Steps

1. **Deploy Smart Contracts** → Get real contract address
2. **Update Contract Service** → Add real contract ABIs and method calls
3. **Connect Dashboard to Real Data** → Replace mock data with contract queries
4. **Backend Integration** → Set up Node.js Oracle service
5. **Add More Admin Pages** → Create user management and analytics

## 📱 Testing

### Test Wallet Login (Local Network)

1. Make sure Hardhat node is running: `npm run dev:contracts`
2. Add local network to MetaMask (http://localhost:8545)
3. Import test account with private key from Hardhat
4. Click "Connect MetaMask" on login page
5. Approve connection in MetaMask

### Test Email Login

1. Use any email format (must have @)
2. Password must be at least 6 characters
3. Select role: Admin, Client, or Provider
4. Click "Sign In"

### Test Demo Accounts

1. Click "Demo Client" or "Demo Provider" buttons
2. Instant login without credentials
3. Full dashboard access

## 📚 Files Modified

- ✅ `src/store/authStore.js` - Enhanced with wallet support
- ✅ `src/pages/Login.jsx` - Added wallet detection and dual login modes
- ✅ `src/services/contractService.js` - Added role derivation and profile methods
- ✅ `src/components/Navbar.jsx` - Show wallet info and disconnect button
- ✅ `src/services/walletService.js` - NEW wallet management module
- ✅ `src/utils/toast.js` - NEW toast notification utility

## 🐛 Troubleshooting

### MetaMask Not Detected

- Ensure MetaMask browser extension is installed
- Check if running in HTTPS or localhost (required by MetaMask)
- Restart browser after installing MetaMask

### "Contract Address Not Found"

- Update `VITE_CONTRACT_ADDRESS` in `.env.local`
- Deploy contracts and get address: `npm run dev:contracts`

### Wrong Role Assigned

- Check `deriveUserRole()` logic in contractService.js
- Verify admin addresses in `adminAddresses` array
- Check if user data is being queried correctly from contract

### Wallet Connection Fails

- Ensure sufficient gas (for local: get test ETH from Hardhat)
- Check if on correct network (Hardhat node = localhost:8545)
- Try disconnecting and reconnecting MetaMask account

---

**Last Updated**: March 22, 2026
**Status**: Production Ready for Local Development
