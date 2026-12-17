import { createSeedData, DEFAULT_SETTINGS } from '../data/seedData';
import {
  ActivityLog,
  AppSettings,
  AuthSession,
  Batch,
  Medicine,
  PharmacyUser,
  PurchaseOrder,
  StockTransaction,
  Supplier,
} from '../types/pharmacy';

export interface PharmacyStoreState {
  medicines: Medicine[];
  batches: Batch[];
  suppliers: Supplier[];
  transactions: StockTransaction[];
  purchaseOrders: PurchaseOrder[];
  activityLogs: ActivityLog[];
  users: PharmacyUser[];
  readNotificationIds: string[];
  recentlyViewedMedicineIds: string[];
  recentlyViewedBatchIds: string[];
  settings: AppSettings;
}

const STORAGE_KEY = 'medicare_pro_store_v2_inr';
const SESSION_KEY = 'medicare_pro_auth_session_v1';

/**
 * Spring Boot REST API Contract Adapter.
 * Defaults to local browser persistence for prototype operation,
 * ready to connect to Java 21 + Spring Boot + Spring Data JPA + MySQL.
 */
export const SPRING_BOOT_ENDPOINTS = {
  authLogin: '/auth/login',
  medicines: '/medicines',
  batches: '/batches',
  suppliers: '/suppliers',
  stockInward: '/stock/inward',
  stockOutward: '/stock/outward',
  purchaseOrders: '/purchase-orders',
  notifications: '/notifications',
  analytics: '/analytics/summary',
  users: '/users',
};

export function loadStoreState(): PharmacyStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PharmacyStoreState>;
      const seed = createSeedData();
      return {
        medicines: parsed.medicines ?? seed.medicines,
        batches: parsed.batches ?? seed.batches,
        suppliers: parsed.suppliers ?? seed.suppliers,
        transactions: parsed.transactions ?? seed.transactions,
        purchaseOrders: parsed.purchaseOrders ?? seed.purchaseOrders,
        activityLogs: parsed.activityLogs ?? seed.activityLogs,
        users: parsed.users ?? seed.users,
        readNotificationIds: parsed.readNotificationIds ?? [],
        recentlyViewedMedicineIds: parsed.recentlyViewedMedicineIds ?? ['med-1', 'med-4', 'med-7'],
        recentlyViewedBatchIds: parsed.recentlyViewedBatchIds ?? ['bat-2', 'bat-8'],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings ?? {}),
          currencySymbol: '₹',
          notificationPrefs: {
            ...DEFAULT_SETTINGS.notificationPrefs,
            ...(parsed.settings?.notificationPrefs ?? {}),
          },
        },
      };
    }
  } catch {
    // Fallback cleanly to fresh seed state
  }

  const seed = createSeedData();
  return {
    ...seed,
    readNotificationIds: [],
    recentlyViewedMedicineIds: ['med-1', 'med-4', 'med-7'],
    recentlyViewedBatchIds: ['bat-2', 'bat-8'],
    settings: DEFAULT_SETTINGS,
  };
}

export function saveStoreState(state: PharmacyStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetStoreState(): PharmacyStoreState {
  localStorage.removeItem(STORAGE_KEY);
  const seed = createSeedData();
  const fresh: PharmacyStoreState = {
    ...seed,
    readNotificationIds: [],
    recentlyViewedMedicineIds: ['med-1', 'med-4', 'med-7'],
    recentlyViewedBatchIds: ['bat-2', 'bat-8'],
    settings: DEFAULT_SETTINGS,
  };
  saveStoreState(fresh);
  return fresh;
}

export function loadAuthSession(): AuthSession | null {
  try {
    const remembered = localStorage.getItem(SESSION_KEY);
    if (remembered) return JSON.parse(remembered) as AuthSession;
    const temp = sessionStorage.getItem(SESSION_KEY);
    if (temp) return JSON.parse(temp) as AuthSession;
  } catch {
    // Ignore
  }
  return null;
}

export function saveAuthSession(session: AuthSession | null): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (!session) return;
    if (session.rememberMe) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore
  }
}
