export type TabId = 'timeline' | 'clients' | 'settings';

export type TimelineFilter = 'all' | 'today' | 'archived';

export interface Reminder {
  id: string;
  title: string;
  description?: string;
  time?: string;
  priority?: 'Urgente';
  isToday: boolean;
  completed: boolean;
  archived: boolean;
  createdAt: string;
}

export interface JobItem {
  id: string;
  description: string;
  amount: number;
  date: string;
  paid: boolean;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string;
  type: 'abono' | 'cobro';
}

export interface Client {
  id: string;
  name: string;
  avatar?: string;
  jobs: JobItem[];
  payments: PaymentRecord[];
  createdAt: string;
}

export interface UserProfile {
  name: string;
  currency: string;
  avatar?: string;
  pin?: string;
  pinEnabled?: boolean;
  theme?: 'light' | 'dark';
}

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error';

export interface FlowState {
  profile: UserProfile;
  reminders: Reminder[];
  clients: Client[];
  updatedAt?: number;
}
