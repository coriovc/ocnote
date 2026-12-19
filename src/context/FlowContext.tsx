import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Client, FlowState, Reminder, SyncStatus, UserProfile } from '../types/flow';
import { createSampleState } from '../data/sampleData';

const STORAGE_KEY = 'flow_app_state_v1';
const SYNC_KEY_STORAGE = 'ocnote_sync_key_v1';
const DEFAULT_SYNC_KEY = 'victor-main';
const API_ENDPOINT = './api/sync.php';

export const getClientPending = (client: Client): number => {
  const totalJobs = client.jobs.reduce((sum, job) => sum + job.amount, 0);
  const totalPayments = client.payments.reduce((sum, p) => sum + p.amount, 0);
  return Math.max(0, Number((totalJobs - totalPayments).toFixed(2)));
};

export const formatMoney = (amount: number, currency: string): string => {
  const formatted = Number.isInteger(amount)
    ? amount.toLocaleString('es-ES')
    : amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === 'Bs' ? `Bs ${formatted}` : `${currency}${formatted}`;
};

interface FlowContextValue {
  state: FlowState;
  totalPending: number;
  syncKey: string;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  setSyncKey: (key: string) => void;
  syncNow: () => Promise<void>;
  addReminder: (input: Omit<Reminder, 'id' | 'createdAt' | 'completed' | 'archived'>) => void;
  toggleReminder: (id: string) => void;
  archiveReminder: (id: string) => void;
  restoreReminder: (id: string) => void;
  deleteReminder: (id: string) => void;
  addClient: (
    name: string,
    initialJob?: { description: string; amount: number },
    avatar?: string
  ) => void;
  updateClient: (clientId: string, updates: { name?: string; avatar?: string }) => void;
  updateClientAvatar: (clientId: string, avatar?: string) => void;
  deleteClient: (clientId: string) => void;
  addJobToClient: (clientId: string, description: string, amount: number) => void;
  deleteJobFromClient: (clientId: string, jobId: string) => void;
  registerPayment: (clientId: string, amount: number) => void;
  collectFullDebt: (clientId: string) => void;
  updateProfile: (profile: Partial<UserProfile>) => void;
  loadSampleData: () => void;
  clearAllData: () => void;
  importState: (nextState: FlowState) => void;
}

const FlowContext = createContext<FlowContextValue | null>(null);

const normalizeState = (parsed: FlowState): FlowState => ({
  ...parsed,
  profile: {
    ...parsed.profile,
    pin: parsed.profile.pin ?? '1234',
    pinEnabled: parsed.profile.pinEnabled ?? true,
  },
});

const loadInitialState = (): FlowState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FlowState;
      if (parsed && parsed.profile && Array.isArray(parsed.reminders) && Array.isArray(parsed.clients)) {
        return normalizeState(parsed);
      }
    }
  } catch {
    // Fallback to sample data if localStorage is unavailable or corrupted
  }
  return createSampleState();
};

const loadInitialSyncKey = (): string => {
  try {
    const saved = localStorage.getItem(SYNC_KEY_STORAGE);
    if (saved && saved.trim().length >= 3) return saved.trim();
  } catch {
    // Ignore storage error
  }
  return DEFAULT_SYNC_KEY;
};

const makeId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const FlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<FlowState>(loadInitialState);
  const [syncKey, setSyncKeyState] = useState<string>(loadInitialSyncKey);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'syncing'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const stateRef = useRef<FlowState>(state);
  const syncKeyRef = useRef<string>(syncKey);
  const pushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stateRef.current = state;
    const isDark = state.profile.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0A0A0A' : '#FFFFFF');
    }
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
      } catch {
        // Ignore storage quota errors
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    syncKeyRef.current = syncKey;
    try {
      localStorage.setItem(SYNC_KEY_STORAGE, syncKey);
    } catch {
      // Ignore storage error
    }
  }, [syncKey]);

  const pushStateToServer = useCallback(async (targetState: FlowState, key: string) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    try {
      const updatedAt = targetState.updatedAt ?? Date.now();
      const res = await fetch(`${API_ENDPOINT}?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: { ...targetState, updatedAt }, updatedAt }),
      });
      if (!res.ok) throw new Error('sync-post-failed');
      setSyncStatus('synced');
      setLastSyncedAt(Date.now());
    } catch {
      setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    }
  }, []);

  const syncWithServer = useCallback(
    async (keyOverride?: string) => {
      const activeKey = keyOverride ?? syncKeyRef.current;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');
      try {
        const res = await fetch(`${API_ENDPOINT}?key=${encodeURIComponent(activeKey)}`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('sync-get-failed');
        const data = (await res.json()) as {
          ok: boolean;
          exists: boolean;
          updatedAt?: number;
          state?: FlowState;
        };

        const localUpdatedAt = stateRef.current.updatedAt ?? 0;

        if (data.exists && data.state && (data.updatedAt ?? 0) > localUpdatedAt) {
          const merged = normalizeState({ ...data.state, updatedAt: data.updatedAt });
          setState(merged);
          setSyncStatus('synced');
          setLastSyncedAt(Date.now());
        } else {
          const stamped: FlowState = {
            ...stateRef.current,
            updatedAt: localUpdatedAt || Date.now(),
          };
          if (!localUpdatedAt) {
            setState(stamped);
          }
          await pushStateToServer(stamped, activeKey);
        }
      } catch {
        setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      }
    },
    [pushStateToServer]
  );

  useEffect(() => {
    void syncWithServer();

    const handleOnline = () => void syncWithServer();
    const handleOffline = () => setSyncStatus('offline');
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncWithServer();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [syncWithServer]);

  const commitState = useCallback(
    (updater: (prev: FlowState) => FlowState) => {
      setState((prev) => {
        const next: FlowState = {
          ...updater(prev),
          updatedAt: Date.now(),
        };
        if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = window.setTimeout(() => {
          void pushStateToServer(next, syncKeyRef.current);
        }, 600);
        return next;
      });
    },
    [pushStateToServer]
  );

  const setSyncKey = (rawKey: string) => {
    const cleaned = rawKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (cleaned.length < 3) return;
    setSyncKeyState(cleaned);
    // Reset local timestamp so server data for the new key takes precedence if it exists
    setState((prev) => ({ ...prev, updatedAt: 0 }));
    window.setTimeout(() => {
      void syncWithServer(cleaned);
    }, 50);
  };

  const syncNow = async () => {
    await syncWithServer();
  };

  const totalPending = state.clients.reduce((sum, client) => sum + getClientPending(client), 0);

  const addReminder = (input: Omit<Reminder, 'id' | 'createdAt' | 'completed' | 'archived'>) => {
    const next: Reminder = {
      ...input,
      id: makeId('rem'),
      completed: false,
      archived: false,
      createdAt: new Date().toISOString(),
    };
    commitState((prev) => ({
      ...prev,
      reminders: [next, ...prev.reminders],
    }));
  };

  const toggleReminder = (id: string) => {
    commitState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
    }));
  };

  const archiveReminder = (id: string) => {
    commitState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, archived: true } : r)),
    }));
  };

  const restoreReminder = (id: string) => {
    commitState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, archived: false } : r)),
    }));
  };

  const deleteReminder = (id: string) => {
    commitState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  const addClient = (
    name: string,
    initialJob?: { description: string; amount: number },
    avatar?: string
  ) => {
    const now = new Date().toISOString();
    const newClient: Client = {
      id: makeId('cli'),
      name: name.trim(),
      avatar,
      createdAt: now,
      jobs:
        initialJob && initialJob.description.trim() && initialJob.amount > 0
          ? [
              {
                id: makeId('job'),
                description: initialJob.description.trim(),
                amount: initialJob.amount,
                date: now,
                paid: false,
              },
            ]
          : [],
      payments: [],
    };
    commitState((prev) => ({
      ...prev,
      clients: [newClient, ...prev.clients],
    }));
  };

  const updateClient = (clientId: string, updates: { name?: string; avatar?: string }) => {
    commitState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const nextName = updates.name !== undefined ? updates.name.trim() || c.name : c.name;
        const nextAvatar = 'avatar' in updates ? updates.avatar : c.avatar;
        return { ...c, name: nextName, avatar: nextAvatar };
      }),
    }));
  };

  const updateClientAvatar = (clientId: string, avatar?: string) => {
    updateClient(clientId, { avatar });
  };

  const deleteClient = (clientId: string) => {
    commitState((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== clientId),
    }));
  };

  const addJobToClient = (clientId: string, description: string, amount: number) => {
    if (!description.trim() || amount <= 0) return;
    const now = new Date().toISOString();
    commitState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              jobs: [
                ...c.jobs,
                {
                  id: makeId('job'),
                  description: description.trim(),
                  amount,
                  date: now,
                  paid: false,
                },
              ],
            }
          : c
      ),
    }));
  };

  const deleteJobFromClient = (clientId: string, jobId: string) => {
    commitState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const remainingJobs = c.jobs.filter((j) => j.id !== jobId);
        const totalJobs = remainingJobs.reduce((sum, j) => sum + j.amount, 0);
        const totalPayments = c.payments.reduce((sum, p) => sum + p.amount, 0);
        const nextPending = Math.max(0, Number((totalJobs - totalPayments).toFixed(2)));
        return {
          ...c,
          jobs: nextPending === 0 ? remainingJobs.map((j) => ({ ...j, paid: true })) : remainingJobs,
        };
      }),
    }));
  };

  const registerPayment = (clientId: string, amount: number) => {
    if (amount <= 0) return;
    const now = new Date().toISOString();
    commitState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const pending = getClientPending(c);
        if (pending <= 0 || amount > pending) return c;
        const nextPending = Math.max(0, Number((pending - amount).toFixed(2)));
        return {
          ...c,
          jobs: nextPending === 0 ? c.jobs.map((j) => ({ ...j, paid: true })) : c.jobs,
          payments: [
            {
              id: makeId('pay'),
              amount,
              date: now,
              type: 'abono',
            },
            ...c.payments,
          ],
        };
      }),
    }));
  };

  const collectFullDebt = (clientId: string) => {
    const now = new Date().toISOString();
    commitState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const pending = getClientPending(c);
        if (pending <= 0) return c;
        return {
          ...c,
          jobs: c.jobs.map((j) => ({ ...j, paid: true })),
          payments: [
            {
              id: makeId('pay'),
              amount: pending,
              date: now,
              type: 'cobro',
            },
            ...c.payments,
          ],
        };
      }),
    }));
  };

  const updateProfile = (profile: Partial<UserProfile>) => {
    commitState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...profile },
    }));
  };

  const loadSampleData = () => {
    commitState((prev) => {
      const sample = createSampleState();
      return {
        ...sample,
        profile: prev.profile,
      };
    });
  };

  const clearAllData = () => {
    commitState((prev) => ({
      profile: prev.profile,
      reminders: [],
      clients: [],
    }));
  };

  const importState = (nextState: FlowState) => {
    commitState(() => normalizeState(nextState));
  };

  return (
    <FlowContext.Provider
      value={{
        state,
        totalPending,
        syncKey,
        syncStatus,
        lastSyncedAt,
        setSyncKey,
        syncNow,
        addReminder,
        toggleReminder,
        archiveReminder,
        restoreReminder,
        deleteReminder,
        addClient,
        updateClient,
        updateClientAvatar,
        deleteClient,
        addJobToClient,
        deleteJobFromClient,
        registerPayment,
        collectFullDebt,
        updateProfile,
        loadSampleData,
        clearAllData,
        importState,
      }}
    >
      {children}
    </FlowContext.Provider>
  );
};

export const useFlow = (): FlowContextValue => {
  const ctx = useContext(FlowContext);
  if (!ctx) throw new Error('useFlow must be used within FlowProvider');
  return ctx;
};
