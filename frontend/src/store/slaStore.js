import { create } from "zustand";

const useSLAStore = create((set) => ({
  slas: [],
  loading: false,
  error: null,
  userAccount: null,

  setSLAs: (slas) => set({ slas }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setUserAccount: (account) => set({ userAccount: account }),

  addSLA: (sla) =>
    set((state) => ({
      slas: [...state.slas, sla],
    })),

  updateSLA: (id, updates) =>
    set((state) => ({
      slas: state.slas.map((sla) =>
        sla.id === id ? { ...sla, ...updates } : sla,
      ),
    })),

  clearError: () => set({ error: null }),
}));

export default useSLAStore;
