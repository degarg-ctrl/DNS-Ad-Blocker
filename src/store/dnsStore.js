// src/store/dnsStore.js
import { create } from 'zustand';
import { statsAPI, blacklistAPI, settingsAPI } from '../api/client';

export const useDNSStore = create((set, get) => ({
  // State
  stats:          null,
  history:        [],
  logs:           [],
  blacklist:      [],
  isBlocking:     true,
  blocklistSize:  0,
  loading:        { stats: false, logs: false, blacklist: false },
  error:          null,

  // Settings
  fetchSettings: async () => {
    try {
      const { data: res } = await settingsAPI.get();
      if (res.data) {
        set({
          isBlocking: res.data.blockingEnabled ?? true,
          blocklistSize: res.data.blocklistSize ?? 0,
        });
      }
    } catch {}
  },

  toggleBlocking: async () => {
    const prev = get().isBlocking;
    set({ isBlocking: !prev }); // optimistic
    try {
      const { data: res } = await settingsAPI.toggle();
      if (res.data) {
        set({ isBlocking: res.data.blockingEnabled });
      }
    } catch {
      set({ isBlocking: prev, error: 'Toggle failed — check server connection' });
    }
  },

  // Stats
  fetchStats: async () => {
    set((s) => ({ loading: { ...s.loading, stats: true }, error: null }));
    try {
      const [statsRes, historyRes] = await Promise.all([
        statsAPI.getStats(),
        statsAPI.getHistory(),
      ]);
      set((s) => ({
        stats:   statsRes.data?.data ?? null,
        history: historyRes.data?.data ?? [],
        loading: { ...s.loading, stats: false },
      }));
    } catch {
      set((s) => ({ error: 'Could not load stats', loading: { ...s.loading, stats: false } }));
    }
  },

  // Logs
  fetchLogs: async () => {
    set((s) => ({ loading: { ...s.loading, logs: true } }));
    try {
      const { data: res } = await statsAPI.getLogs();
      set((s) => ({
        logs: res.data ?? [],
        loading: { ...s.loading, logs: false },
      }));
    } catch {
      set((s) => ({ error: 'Could not load logs', loading: { ...s.loading, logs: false } }));
    }
  },

  // Blacklist
  fetchBlacklist: async () => {
    set((s) => ({ loading: { ...s.loading, blacklist: true } }));
    try {
      const { data: res } = await blacklistAPI.getAll();
      set((s) => ({
        blacklist: res.data ?? [],
        loading: { ...s.loading, blacklist: false },
      }));
    } catch {
      set((s) => ({ error: 'Could not load blacklist', loading: { ...s.loading, blacklist: false } }));
    }
  },

  addToBlacklist: async (domain, note) => {
    try {
      const { data: res } = await blacklistAPI.add(domain, note);
      if (res.data) {
        set((s) => ({ blacklist: [res.data, ...s.blacklist] }));
      }
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'Failed to add domain';
      return { success: false, error: message };
    }
  },

  removeFromBlacklist: async (id) => {
    const prev = get().blacklist;
    set((s) => ({ blacklist: s.blacklist.filter((b) => b._id !== id) }));
    try {
      await blacklistAPI.remove(id);
    } catch {
      set({ blacklist: prev, error: 'Failed to remove domain' });
    }
  },

  clearError: () => set({ error: null }),
}));
