import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Client, FlowState, Reminder, UserProfile } from '../types/flow';
import { createSampleState } from '../data/sampleData';

const STORAGE_KEY = 'flow_app_state_v1';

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
  registerPayment: (clientId: string, amount: number) => void;
  collectFullDebt: (clientId: string) => void;
  updateProfile: (profile: Partial<UserProfile>) => void;
  loadSampleData: () => void;
  clearAllData: () => void;
  importState: (nextState: FlowState) => void;
}

const FlowContext = createContext<FlowContextValue | null>(null);

const loadInitialState = (): FlowState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FlowState;
      if (parsed && parsed.profile && Array.isArray(parsed.reminders) && Array.isArray(parsed.clients)) {
        return {
          ...parsed,
          profile: {
            ...parsed.profile,
            pin: parsed.profile.pin ?? '1234',
            pinEnabled: parsed.profile.pinEnabled ?? true,
          },
        };
      }
    }
  } catch {
    // Fallback to sample data if localStorage is unavailable or corrupted
  }
  return createSampleState();
};

const makeId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const FlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<FlowState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const totalPending = state.clients.reduce((sum, client) => sum + getClientPending(client), 0);

  const addReminder = (input: Omit<Reminder, 'id' | 'createdAt' | 'completed' | 'archived'>) => {
    const next: Reminder = {
      ...input,
      id: makeId('rem'),
      completed: false,
      archived: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      reminders: [next, ...prev.reminders],
    }));
  };

  const toggleReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
    }));
  };

  const archiveReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, archived: true } : r)),
    }));
  };

  const restoreReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, archived: false } : r)),
    }));
  };

  const deleteReminder = (id: string) => {
    setState((prev) => ({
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
    setState((prev) => ({
      ...prev,
      clients: [newClient, ...prev.clients],
    }));
  };

  const updateClient = (clientId: string, updates: { name?: string; avatar?: string }) => {
    setState((prev) => ({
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
    setState((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== clientId),
    }));
  };

  const addJobToClient = (clientId: string, description: string, amount: number) => {
    if (!description.trim() || amount <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => ({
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

  const registerPayment = (clientId: string, amount: number) => {
    if (amount <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => ({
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
    setState((prev) => ({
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
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...profile },
    }));
  };

  const loadSampleData = () => {
    setState((prev) => {
      const sample = createSampleState();
      return {
        ...sample,
        profile: prev.profile,
      };
    });
  };

  const clearAllData = () => {
    setState((prev) => ({
      profile: prev.profile,
      reminders: [],
      clients: [],
    }));
  };

  const importState = (nextState: FlowState) => {
    setState(nextState);
  };

  return (
    <FlowContext.Provider
      value={{
        state,
        totalPending,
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
