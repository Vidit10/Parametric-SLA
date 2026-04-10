import { create } from "zustand";
import { persist } from "zustand/middleware";

const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      role: null, // 'admin', 'client', 'provider'
      token: null,
      walletAddress: null, // Ethereum wallet address
      balance: null, // User's ETH balance
      isWalletConnected: false,

      // Traditional email/password login
      login: (userData, userRole, authToken) =>
        set({
          user: userData,
          isAuthenticated: true,
          role: userRole,
          token: authToken,
          walletAddress: userData.walletAddress || null,
        }),

      // Web3 wallet login
      loginWithWallet: (walletAddress, derivedRole, userData = {}) =>
        set({
          walletAddress: walletAddress,
          isWalletConnected: true,
          isAuthenticated: true,
          role: derivedRole,
          user: {
            id: walletAddress,
            address: walletAddress,
            email: null,
            name: walletAddress.slice(0, 6) + "..." + walletAddress.slice(-4),
            ...userData,
          },
          token: userData.token || `wallet_${walletAddress}`,
        }),

      // Update wallet info
      setWalletInfo: (walletAddress, balance) =>
        set({
          walletAddress,
          balance,
          isWalletConnected: true,
        }),

      // Update balance
      setBalance: (balance) => set({ balance }),

      // Update role (if contract analysis determines different role)
      setRole: (role) => set({ role }),

      // Update user data
      updateUser: (userData) =>
        set((state) => ({
          user: { ...state.user, ...userData },
        })),

      // Disconnect wallet
      disconnectWallet: () =>
        set({
          walletAddress: null,
          isWalletConnected: false,
          balance: null,
        }),

      // Full logout
      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
          role: null,
          token: null,
          walletAddress: null,
          balance: null,
          isWalletConnected: false,
        }),
    }),
    {
      name: "auth-storage",
    },
  ),
);

export default useAuthStore;
