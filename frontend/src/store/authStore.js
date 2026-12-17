import { create } from "zustand";
import { persist } from "zustand/middleware";

const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      role: null, // 'admin' | 'client' | 'provider'
      identity: null, // 'administrator' | 'customer' | 'company' | 'company-customer'
      token: null,
      walletAddress: null,
      balance: null,
      isWalletConnected: false,

      loginWithWallet: (walletAddress, derivedRole, userData = {}) =>
        set({
          walletAddress,
          isWalletConnected: true,
          isAuthenticated: true,
          role: derivedRole,
          identity: userData.identity || null,
          token: userData.token || null,
          balance: userData.balance ?? null,
          user: {
            id: walletAddress,
            address: walletAddress,
            name: `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`,
            ...userData,
          },
        }),

      setWalletInfo: (walletAddress, balance) =>
        set({ walletAddress, balance, isWalletConnected: true }),

      setBalance: (balance) => set({ balance }),

      setRole: (role) => set({ role }),

      updateUser: (userData) =>
        set((state) => ({ user: { ...state.user, ...userData } })),

      disconnectWallet: () =>
        set({ walletAddress: null, isWalletConnected: false, balance: null }),

      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
          role: null,
          identity: null,
          token: null,
          walletAddress: null,
          balance: null,
          isWalletConnected: false,
        }),
    }),
    { name: "auth-storage" },
  ),
);

export default useAuthStore;
