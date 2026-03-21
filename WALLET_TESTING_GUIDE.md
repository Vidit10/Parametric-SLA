# Quick Start Guide - Wallet Integration Testing

## 🚀 Start Development Server

```bash
# Frontend (Port 3000)
cd frontend
npm run dev
```

The app will open at `http://localhost:3000` with the login page.

## 🧪 Test Scenarios

### Scenario 1: Email/Password Login (Quick Test)

1. Go to login page
2. Enter any email (must contain @)
3. Enter password (min 6 characters)
4. Select role: Admin, Client, or Provider
5. Click "Sign In"
6. ✅ Redirected to dashboard

**Demo Credentials:**

- Email: `test@example.com`
- Password: `password123`
- Role: Client

### Scenario 2: Demo Account Access (Fastest)

1. Go to login page
2. Click "Demo Client" or "Demo Provider"
3. ✅ Instant login, no credentials needed

### Scenario 3: Wallet Login (With MetaMask)

**Prerequisites:**

- MetaMask browser extension installed
- Test account with some test ETH (for local development)

**Steps:**

1. Go to login page
2. **MetaMask should be detected automatically** when page loads
3. Click icon on top of login form to switch to "Wallet" mode
4. Click "Connect MetaMask"
5. MetaMask popup appears
6. Approve connection
7. ✅ Wallet address shown, click "Continue with Wallet"
8. Redirected to dashboard with wallet-based role

**If MetaMask Not Detected:**

- Ensure extension is installed: https://chrome.google.com/webstore
- Reload page
- Or use Email login instead

## 📊 Check Auth State

After logging in, open **Browser DevTools → Application → Local Storage**

Look for `auth-storage` entry:

```json
{
  "user": { "email": "...", "name": "..." },
  "isAuthenticated": true,
  "role": "client",
  "token": "...",
  "walletAddress": null or "0x...",
  "balance": null or "0.123",
  "isWalletConnected": false or true
}
```

## 🔌 Wallet Features

### Display Wallet Info

- Navbar shows user's wallet address (if connected)
- Format: `0x1234...abcd` (first 6 + last 4 chars)

### Disconnect Wallet

1. Click avatar in top-right corner
2. Should see wallet address in dropdown
3. Click "Disconnect Wallet & Logout"
4. ✅ Redirected to login, auth cleared

## 🔄 Testing Wallet Role Assignment

**Current Logic:**

- Wallet address is checked against admin list
- Default role: `client` (if not admin)
- Derived from empty contract for now

**To Test as Admin:**

1. Update `VITE_ADMIN_ADDRESS` in `.env.local`
2. Use that wallet address to login
3. ✅ Should be redirected to `/admin` dashboard

```env
# .env.local example
VITE_CONTRACT_ADDRESS=0x5FbDB2315678afccb333f8a9c45b9d3d89193282a
VITE_ADMIN_ADDRESS=0x8ba1f109551bd432803012645ac136ddd64dba72
```

## 🎨 Login Page Features

### Login Mode Toggle

- Appears when MetaMask is detected
- Switch between "Email" and "Wallet" modes
- Smooth transition with different UI per mode

### Email Mode

```
Select Role (Client/Provider/Admin)
    ↓
Enter Email
    ↓
Enter Password
    ↓
Click Sign In
```

### Wallet Mode

```
Connect MetaMask Button
    ↓
MetaMask Popup (browser asks user permission)
    ↓
Wallet displays user's Ethereum address
    ↓
Click "Continue with Wallet"
```

### Error Handling

- Invalid email format: "Please enter a valid email"
- Short password: "Password must be at least 6 characters"
- Wallet not available: Show helpful error with fallback to email
- Wallet connection fails: Display error, option to retry

## 📱 Navigate After Login

### Admin Dashboard

- URL: `/admin`
- View: Analytics, SLA counts, trends chart, user management
- Only accessible if role = 'admin'

### Client/Provider Dashboard

- URL: `/dashboard`
- View: Quick stats, active SLAs, action buttons, SLA cards
- Accessible if role = 'client' or 'provider'

### Protected Routes

- Any unauthenticated user → redirected to `/login`
- Wrong role → redirected to `/unauthorized` (can add this page)

## 🧹 Reset Auth State

To fully clear and test again:

**Option 1: Clear localStorage**

```javascript
// In browser console
localStorage.removeItem("auth-storage");
location.reload();
```

**Option 2: New Incognito Window**

- No cached auth state
- Fresh login test

**Option 3: Different Browser/Device**

- Complete fresh state
- Test on different MetaMask accounts

## 🔐 What's Mocked vs Real

### Currently Mocked 🎭

- Backend API calls
- Contract role derivation (hardcoded admin list only)
- User SLA queries (return empty array)
- User stakes queries (return empty array)
- Authentication tokens

### Made Real ✅

- MetaMask wallet detection
- Wallet connection request
- Account retrieval
- localStorage persistence
- Route protection
- Role-based navigation
- UI state management

### Next to Connect (Roadmap 📋)

1. Real Smart Contract calls
2. Node.js backend API
3. Signature verification
4. Real token handling
5. Contract event listeners

## 💡 Pro Tips

1. **Monitor Network Tab** - See what API calls are made
2. **Check Console** - Helpful error messages if something fails
3. **Use Redux DevTools** - View Zustand store state in real-time (install extension)
4. **MetaMask Network** - Ensure you're on the correct blockchain (Hardhat = localhost)

## 🆘 Troubleshooting

| Problem                    | Solution                                |
| -------------------------- | --------------------------------------- |
| MetaMask not detected      | Install extension, reload page          |
| Wallet connection fails    | Check if MetaMask is unlocked           |
| Role not derived correctly | Update VITE_ADMIN_ADDRESS in .env.local |
| Auth state not persisting  | Check localStorage in DevTools          |
| Redirected to /login       | Session expired, login again            |
| Can't access /admin        | Current user doesn't have admin role    |

## ✨ Next Testing Phase

After wallet integration is stable:

1. **Deploy Contracts** ← Get real contract address
2. **Test SLA Creation** ← Via /create-sla form
3. **Query Real Data** ← Connect dashboards to contract
4. **Backend Integration** ← Real authentication tokens
5. **End-to-End Testing** ← Full workflow

---

**Happy Testing! 🚀** Let me know if you hit any issues or want to modify the login flow.
