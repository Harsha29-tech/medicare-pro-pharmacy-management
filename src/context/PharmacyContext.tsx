import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loadAuthSession,
  loadStoreState,
  PharmacyStoreState,
  resetStoreState,
  saveAuthSession,
  saveStoreState,
} from '../services/pharmacyApi';
import {
  ActivityLog,
  AppSettings,
  AuthSession,
  Batch,
  Medicine,
  NotificationItem,
  PageRoute,
  PharmacyUser,
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseOrderStatus,
  StockTransaction,
  Supplier,
  ThemePreset,
  UserRole,
} from '../types/pharmacy';
import {
  computeDashboardKpis,
  computeInventoryHealthScore,
  DashboardKpis,
  daysUntilExpiry,
  generateSystemNotifications,
  getBatchAvailableToIssue,
  getTodayIsoDate,
  InventoryHealthResult,
  isBatchEligibleForIssue,
} from '../utils/inventoryLogic';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

interface PharmacyContextValue {
  // Auth
  authSession: AuthSession | null;
  login: (input: {
    email: string;
    password: string;
    role: UserRole;
    rememberMe: boolean;
  }) => { ok: boolean; error?: string };
  demoSignIn: (role: UserRole) => void;
  logout: () => void;

  // Store Data
  medicines: Medicine[];
  batches: Batch[];
  suppliers: Supplier[];
  transactions: StockTransaction[];
  purchaseOrders: PurchaseOrder[];
  activityLogs: ActivityLog[];
  users: PharmacyUser[];
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  recentlyViewedMedicines: Medicine[];
  recentlyViewedBatches: Batch[];
  settings: AppSettings;
  kpis: DashboardKpis;
  healthScore: InventoryHealthResult;

  // Navigation & UI state
  activeRoute: PageRoute;
  selectedMedicineId: string | null;
  routeFilterHint: string | null;
  navigate: (route: PageRoute, opts?: { medicineId?: string; filterHint?: string }) => void;
  setSelectedMedicineId: (id: string | null) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  themePreset: ThemePreset;
  setThemePreset: (preset: ThemePreset) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (v: boolean) => void;
  commandSearchOpen: boolean;
  setCommandSearchOpen: (v: boolean) => void;
  helpGuideOpen: boolean;
  setHelpGuideOpen: (v: boolean) => void;
  quickAddModal: 'medicine' | 'supplier' | 'batch' | null;
  setQuickAddModal: (m: 'medicine' | 'supplier' | 'batch' | null) => void;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Domain Actions
  addMedicine: (med: Omit<Medicine, 'id' | 'createdAt' | 'updatedAt'>) => Medicine;
  updateMedicine: (id: string, patch: Partial<Medicine>) => void;
  deleteMedicine: (id: string) => { ok: boolean; error?: string };

  addBatch: (batch: Omit<Batch, 'id' | 'receivedAt'>) => Batch;
  updateBatch: (id: string, patch: Partial<Batch>) => void;
  toggleBatchQuarantine: (batchId: string, reason?: string) => void;

  recordStockInward: (input: {
    medicineId: string;
    supplierId: string;
    batchNumber: string;
    manufactureDate: string;
    expiryDate: string;
    purchaseDate?: string;
    invoiceNumber?: string;
    quantity: number;
    purchasePrice: number;
    sellingPrice: number;
    locationRack: string;
    notes?: string;
  }) => { ok: boolean; error?: string };

  recordStockOutward: (input: {
    medicineId: string;
    batchId: string;
    quantity: number;
    notes?: string;
  }) => { ok: boolean; error?: string };

  addSupplier: (sup: Omit<Supplier, 'id' | 'createdAt'>) => Supplier;
  updateSupplier: (id: string, patch: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => { ok: boolean; error?: string };

  createPurchaseOrder: (input: {
    supplierId: string;
    expectedDate: string;
    items: PurchaseOrderItem[];
    status?: PurchaseOrderStatus;
    notes?: string;
  }) => PurchaseOrder;
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus) => void;
  receivePurchaseOrder: (poId: string) => void;
  cancelPurchaseOrder: (poId: string) => void;

  addUser: (user: Omit<PharmacyUser, 'id' | 'lastLogin'>) => void;
  updateUser: (id: string, patch: Partial<PharmacyUser>) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  trackMedicineViewed: (medicineId: string) => void;
  trackBatchViewed: (batchId: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetAllData: () => void;
}

const PharmacyContext = createContext<PharmacyContextValue | null>(null);

export const PharmacyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<PharmacyStoreState>(() => loadStoreState());
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [activeRoute, setActiveRoute] = useState<PageRoute>('overview');
  const [selectedMedicineId, setSelectedMedicineId] = useState<string | null>(null);
  const [routeFilterHint, setRouteFilterHint] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('medicare_pro_theme_mode') === 'dark';
    } catch {
      return false;
    }
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandSearchOpen, setCommandSearchOpen] = useState(false);
  const [helpGuideOpen, setHelpGuideOpen] = useState(false);
  const [quickAddModal, setQuickAddModal] = useState<'medicine' | 'supplier' | 'batch' | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveStoreState(store);
  }, [store]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');

    root.setAttribute('data-theme', store.settings.themePreset || 'fresh-mint');

    try {
      localStorage.setItem('medicare_pro_theme_mode', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode, store.settings.themePreset]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const setThemePreset = useCallback(
    (preset: ThemePreset) => {
      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, themePreset: preset },
      }));
      const names: Record<ThemePreset, string> = {
        'fresh-mint': 'Fresh Mint',
        'ocean-breeze': 'Ocean Breeze',
        'lavender-cloud': 'Lavender Cloud',
      };
      pushToast({ type: 'info', title: `Theme switched to ${names[preset]}` });
    },
    [pushToast]
  );

  const appendLog = (
    prev: PharmacyStoreState,
    entry: Omit<ActivityLog, 'id' | 'timestamp' | 'actor'>,
    actorOverride?: string
  ): ActivityLog[] => {
    const newLog: ActivityLog = {
      ...entry,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      actor: actorOverride || authSession?.name || prev.settings.adminName,
      timestamp: new Date().toISOString(),
    };
    return [newLog, ...prev.activityLogs].slice(0, 120);
  };

  const login = useCallback(
    (input: {
      email: string;
      password: string;
      role: UserRole;
      rememberMe: boolean;
    }): { ok: boolean; error?: string } => {
      const email = input.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: 'Please enter a valid pharmacy email address.' };
      }
      if (input.password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }

      const matchedUser = store.users.find(
        (u) => u.email.toLowerCase() === email && u.role === input.role
      );
      const displayName =
        matchedUser?.name ||
        email
          .split('@')[0]
          .split(/[._-]/)
          .filter(Boolean)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');

      const session: AuthSession = {
        userId: matchedUser?.id || `usr-${Date.now()}`,
        name: displayName || (input.role === 'ADMIN' ? 'Dr. Ananya Rao' : 'Pharmacy Staff'),
        email,
        role: input.role,
        title:
          matchedUser?.title ||
          (input.role === 'ADMIN' ? 'Chief Pharmacy Administrator' : 'Dispensing Pharmacist'),
        rememberMe: input.rememberMe,
        loggedInAt: new Date().toISOString(),
      };

      saveAuthSession(session);
      setAuthSession(session);
      setActiveRoute('overview');

      setStore((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          adminName: session.name,
          adminRole: session.title,
        },
        activityLogs: appendLog(
          prev,
          {
            action: 'User Login',
            category: 'AUTH',
            description: `${session.name} signed in with ${session.role} role.`,
            targetRoute: 'overview',
          },
          session.name
        ),
      }));

      pushToast({
        type: 'success',
        title: `Welcome back, ${session.name}`,
        message: `Signed in as ${session.role === 'ADMIN' ? 'Administrator' : 'Pharmacy Staff'}.`,
      });
      return { ok: true };
    },
    [store.users, pushToast]
  );

  const demoSignIn = useCallback(
    (role: UserRole) => {
      const targetUser = store.users.find((u) => u.role === role) ?? store.users[0];
      const session: AuthSession = {
        userId: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        role,
        title: targetUser.title,
        rememberMe: true,
        loggedInAt: new Date().toISOString(),
      };
      saveAuthSession(session);
      setAuthSession(session);
      setActiveRoute('overview');
      setStore((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          adminName: session.name,
          adminRole: session.title,
        },
        activityLogs: appendLog(
          prev,
          {
            action: 'User Login',
            category: 'AUTH',
            description: `${session.name} entered demo workspace (${role}).`,
            targetRoute: 'overview',
          },
          session.name
        ),
      }));
      pushToast({
        type: 'success',
        title: `Signed in as ${session.name}`,
        message: `Active role: ${role === 'ADMIN' ? 'Administrator' : 'Pharmacy Staff'}`,
      });
    },
    [store.users, pushToast]
  );

  const logout = useCallback(() => {
    saveAuthSession(null);
    setAuthSession(null);
    pushToast({ type: 'info', title: 'Signed out of MEDICARE PRO' });
  }, [pushToast]);

  const navigate = useCallback(
    (route: PageRoute, opts?: { medicineId?: string; filterHint?: string }) => {
      setActiveRoute(route);
      setSelectedMedicineId(opts?.medicineId ?? null);
      setRouteFilterHint(opts?.filterHint ?? null);
      setMobileMenuOpen(false);
    },
    []
  );

  const trackMedicineViewed = useCallback((medicineId: string) => {
    setStore((prev) => {
      const next = [medicineId, ...prev.recentlyViewedMedicineIds.filter((id) => id !== medicineId)].slice(
        0,
        6
      );
      return { ...prev, recentlyViewedMedicineIds: next };
    });
  }, []);

  const trackBatchViewed = useCallback((batchId: string) => {
    setStore((prev) => {
      const next = [batchId, ...prev.recentlyViewedBatchIds.filter((id) => id !== batchId)].slice(0, 6);
      return { ...prev, recentlyViewedBatchIds: next };
    });
  }, []);

  const addMedicine = useCallback(
    (medInput: Omit<Medicine, 'id' | 'createdAt' | 'updatedAt'>): Medicine => {
      const now = new Date().toISOString();
      const newMed: Medicine = {
        ...medInput,
        id: `med-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setStore((prev) => ({
        ...prev,
        medicines: [newMed, ...prev.medicines],
        activityLogs: appendLog(prev, {
          action: 'Medicine Added',
          category: 'MEDICINE',
          description: `Added ${newMed.name} (${newMed.code}, ${newMed.strength}) under ${newMed.category}.`,
          entityId: newMed.id,
          targetRoute: 'medicine-explorer',
        }),
      }));
      pushToast({
        type: 'success',
        title: 'Medicine registered',
        message: `${newMed.name} (${newMed.code}) added to catalogue.`,
      });
      return newMed;
    },
    [pushToast, authSession]
  );

  const updateMedicine = useCallback(
    (id: string, patch: Partial<Medicine>) => {
      setStore((prev) => {
        const target = prev.medicines.find((m) => m.id === id);
        if (!target) return prev;
        const updated = prev.medicines.map((m) =>
          m.id === id ? { ...m, ...patch, updatedAt: new Date().toISOString() } : m
        );
        return {
          ...prev,
          medicines: updated,
          activityLogs: appendLog(prev, {
            action: 'Medicine Updated',
            category: 'MEDICINE',
            description: `Updated details or thresholds for ${target.name} (${target.code}).`,
            entityId: id,
            targetRoute: 'medicine-explorer',
          }),
        };
      });
      pushToast({ type: 'success', title: 'Medicine updated' });
    },
    [pushToast, authSession]
  );

  const deleteMedicine = useCallback(
    (id: string): { ok: boolean; error?: string } => {
      const activeStock = store.batches
        .filter((b) => b.medicineId === id)
        .reduce((sum, b) => sum + b.quantity, 0);
      if (activeStock > 0) {
        pushToast({
          type: 'error',
          title: 'Cannot delete medicine with active stock',
          message: `Clear or isolate ${activeStock} remaining units across batches first.`,
        });
        return { ok: false, error: 'Medicine still has batch stock remaining.' };
      }

      const medName = store.medicines.find((m) => m.id === id)?.name ?? 'Medicine';
      setStore((prev) => ({
        ...prev,
        medicines: prev.medicines.filter((m) => m.id !== id),
        batches: prev.batches.filter((b) => b.medicineId !== id),
        recentlyViewedMedicineIds: prev.recentlyViewedMedicineIds.filter((mid) => mid !== id),
        activityLogs: appendLog(prev, {
          action: 'Medicine Deleted',
          category: 'MEDICINE',
          description: `Removed ${medName} from active catalogue.`,
          targetRoute: 'medicine-explorer',
        }),
      }));
      if (selectedMedicineId === id) setSelectedMedicineId(null);
      pushToast({ type: 'info', title: `${medName} removed from catalogue` });
      return { ok: true };
    },
    [store.batches, store.medicines, selectedMedicineId, pushToast, authSession]
  );

  const addBatch = useCallback(
    (batchInput: Omit<Batch, 'id' | 'receivedAt'>): Batch => {
      const now = new Date().toISOString();
      const newBatch: Batch = {
        ...batchInput,
        id: `bat-${Date.now()}`,
        receivedAt: now,
      };
      setStore((prev) => {
        const med = prev.medicines.find((m) => m.id === batchInput.medicineId);
        return {
          ...prev,
          batches: [newBatch, ...prev.batches],
          activityLogs: appendLog(prev, {
            action: 'Batch Created',
            category: 'BATCH',
            description: `Logged batch ${newBatch.batchNumber} (${newBatch.quantity} units) for ${med?.name ?? 'medicine'}.`,
            entityId: newBatch.id,
            targetRoute: 'batch-management',
          }),
        };
      });
      pushToast({
        type: 'success',
        title: 'Batch created',
        message: `Batch ${newBatch.batchNumber} added.`,
      });
      return newBatch;
    },
    [pushToast, authSession]
  );

  const updateBatch = useCallback(
    (id: string, patch: Partial<Batch>) => {
      setStore((prev) => {
        const target = prev.batches.find((b) => b.id === id);
        if (!target) return prev;
        return {
          ...prev,
          batches: prev.batches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
          activityLogs: appendLog(prev, {
            action: 'Batch Updated',
            category: 'BATCH',
            description: `Updated batch ${target.batchNumber} details or reserved allocation.`,
            entityId: id,
            targetRoute: 'batch-management',
          }),
        };
      });
      pushToast({ type: 'success', title: 'Batch updated' });
    },
    [pushToast, authSession]
  );

  const toggleBatchQuarantine = useCallback(
    (batchId: string, reason?: string) => {
      setStore((prev) => {
        const batch = prev.batches.find((b) => b.id === batchId);
        if (!batch) return prev;
        const med = prev.medicines.find((m) => m.id === batch.medicineId);
        const nextStatus = batch.status === 'ACTIVE' ? 'QUARANTINED' : 'ACTIVE';
        return {
          ...prev,
          batches: prev.batches.map((b) =>
            b.id === batchId
              ? {
                  ...b,
                  status: nextStatus,
                  flaggedReason:
                    nextStatus === 'QUARANTINED'
                      ? reason || 'Isolated for quality/expiry handling'
                      : undefined,
                }
              : b
          ),
          activityLogs: appendLog(prev, {
            action: nextStatus === 'QUARANTINED' ? 'Batch Quarantined' : 'Batch Restored',
            category: 'BATCH',
            description: `${nextStatus === 'QUARANTINED' ? 'Isolated' : 'Restored'} batch ${batch.batchNumber} (${med?.name ?? ''}).`,
            entityId: batchId,
            targetRoute: 'expiry-intelligence',
          }),
        };
      });
      pushToast({ type: 'warning', title: 'Batch isolation status updated' });
    },
    [pushToast, authSession]
  );

  const recordStockInward = useCallback(
    (input: {
      medicineId: string;
      supplierId: string;
      batchNumber: string;
      manufactureDate: string;
      expiryDate: string;
      purchaseDate?: string;
      invoiceNumber?: string;
      quantity: number;
      purchasePrice: number;
      sellingPrice: number;
      locationRack: string;
      notes?: string;
    }): { ok: boolean; error?: string } => {
      if (input.quantity <= 0) {
        return { ok: false, error: 'Quantity must be greater than zero.' };
      }
      if (input.expiryDate <= input.manufactureDate) {
        return { ok: false, error: 'Expiry date must be after manufacture date.' };
      }

      const now = new Date().toISOString();
      const med = store.medicines.find((m) => m.id === input.medicineId);
      if (!med) return { ok: false, error: 'Selected medicine not found.' };

      const existingBatch = store.batches.find(
        (b) =>
          b.medicineId === input.medicineId &&
          b.batchNumber.trim().toLowerCase() === input.batchNumber.trim().toLowerCase()
      );

      const batchId = existingBatch ? existingBatch.id : `bat-${Date.now()}`;
      const pDate = input.purchaseDate || getTodayIsoDate();

      const tx: StockTransaction = {
        id: `tx-${Date.now()}`,
        type: 'INWARD',
        medicineId: input.medicineId,
        batchId,
        supplierId: input.supplierId,
        invoiceNumber: input.invoiceNumber?.trim() || undefined,
        quantity: input.quantity,
        unitPrice: input.purchasePrice,
        totalValue: Number((input.quantity * input.purchasePrice).toFixed(2)),
        transactionDate: now,
        referenceNo: `GRN-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
        performedBy: authSession?.name || store.settings.adminName,
        notes: input.notes,
      };

      setStore((prev) => {
        const nextBatches = existingBatch
          ? prev.batches.map((b) =>
              b.id === existingBatch.id
                ? {
                    ...b,
                    quantity: b.quantity + input.quantity,
                    initialQuantity: b.initialQuantity + input.quantity,
                    purchasePrice: input.purchasePrice,
                    sellingPrice: input.sellingPrice,
                    purchaseDate: pDate,
                  }
                : b
            )
          : [
              {
                id: batchId,
                medicineId: input.medicineId,
                batchNumber: input.batchNumber.trim().toUpperCase(),
                supplierId: input.supplierId,
                manufactureDate: input.manufactureDate,
                expiryDate: input.expiryDate,
                purchaseDate: pDate,
                initialQuantity: input.quantity,
                quantity: input.quantity,
                reservedQuantity: 0,
                purchasePrice: input.purchasePrice,
                sellingPrice: input.sellingPrice,
                locationRack: input.locationRack || 'A1-01',
                status: 'ACTIVE' as const,
                receivedAt: now,
              },
              ...prev.batches,
            ];

        return {
          ...prev,
          batches: nextBatches,
          medicines: prev.medicines.map((m) =>
            m.id === input.medicineId ? { ...m, updatedAt: now } : m
          ),
          transactions: [tx, ...prev.transactions],
          activityLogs: appendLog(prev, {
            action: 'Stock Received',
            category: 'STOCK_IN',
            description: `Received ${input.quantity} units of ${med.name} into batch ${input.batchNumber.toUpperCase()} (${tx.referenceNo}).`,
            entityId: med.id,
            targetRoute: 'stock-inward',
          }),
        };
      });

      pushToast({
        type: 'success',
        title: 'Stock inward recorded',
        message: `${input.quantity} units of ${med.name} added to batch ${input.batchNumber.toUpperCase()}.`,
      });
      return { ok: true };
    },
    [store.medicines, store.batches, store.settings.adminName, authSession, pushToast]
  );

  const recordStockOutward = useCallback(
    (input: {
      medicineId: string;
      batchId: string;
      quantity: number;
      notes?: string;
    }): { ok: boolean; error?: string } => {
      const batch = store.batches.find((b) => b.id === input.batchId);
      const med = store.medicines.find((m) => m.id === input.medicineId);
      if (!batch || !med) {
        return { ok: false, error: 'Medicine or batch record not found.' };
      }
      if (batch.status === 'QUARANTINED') {
        return { ok: false, error: 'Quarantined batches cannot be issued.' };
      }
      if (daysUntilExpiry(batch.expiryDate) < 0) {
        return { ok: false, error: `Expired batch ${batch.batchNumber} is blocked from issue.` };
      }
      if (!isBatchEligibleForIssue(batch)) {
        return { ok: false, error: 'Batch is not eligible for outward dispatch.' };
      }
      const available = getBatchAvailableToIssue(batch);
      if (input.quantity <= 0) {
        return { ok: false, error: 'Issue quantity must be greater than zero.' };
      }
      if (input.quantity > available) {
        return {
          ok: false,
          error: `Insufficient usable stock. Available to issue: ${available} units (${batch.reservedQuantity} reserved). Negative stock is prohibited.`,
        };
      }

      const now = new Date().toISOString();
      const tx: StockTransaction = {
        id: `tx-${Date.now()}`,
        type: 'OUTWARD',
        medicineId: input.medicineId,
        batchId: input.batchId,
        quantity: input.quantity,
        unitPrice: batch.sellingPrice,
        totalValue: Number((input.quantity * batch.sellingPrice).toFixed(2)),
        transactionDate: now,
        referenceNo: `ISS-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
        performedBy: authSession?.name || store.settings.adminName,
        notes: input.notes,
      };

      setStore((prev) => ({
        ...prev,
        batches: prev.batches.map((b) =>
          b.id === input.batchId ? { ...b, quantity: b.quantity - input.quantity } : b
        ),
        medicines: prev.medicines.map((m) =>
          m.id === input.medicineId ? { ...m, updatedAt: now } : m
        ),
        transactions: [tx, ...prev.transactions],
        activityLogs: appendLog(prev, {
          action: 'Stock Issued',
          category: 'STOCK_OUT',
          description: `Issued ${input.quantity} units of ${med.name} from batch ${batch.batchNumber} (${tx.referenceNo}).`,
          entityId: med.id,
          targetRoute: 'stock-outward',
        }),
      }));

      pushToast({
        type: 'success',
        title: 'Stock issued successfully',
        message: `${input.quantity} units dispatched from batch ${batch.batchNumber}.`,
      });
      return { ok: true };
    },
    [store.batches, store.medicines, store.settings.adminName, authSession, pushToast]
  );

  const addSupplier = useCallback(
    (supInput: Omit<Supplier, 'id' | 'createdAt'>): Supplier => {
      const newSup: Supplier = {
        ...supInput,
        id: `sup-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        suppliers: [newSup, ...prev.suppliers],
        activityLogs: appendLog(prev, {
          action: 'Supplier Added',
          category: 'SUPPLIER',
          description: `Onboarded supplier ${newSup.name} (${newSup.code}).`,
          entityId: newSup.id,
          targetRoute: 'supplier-network',
        }),
      }));
      pushToast({ type: 'success', title: 'Supplier added', message: newSup.name });
      return newSup;
    },
    [pushToast, authSession]
  );

  const updateSupplier = useCallback(
    (id: string, patch: Partial<Supplier>) => {
      setStore((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        activityLogs: appendLog(prev, {
          action: 'Supplier Updated',
          category: 'SUPPLIER',
          description: `Updated supplier profile for ${patch.name ?? id}.`,
          entityId: id,
          targetRoute: 'supplier-network',
        }),
      }));
      pushToast({ type: 'success', title: 'Supplier profile updated' });
    },
    [pushToast, authSession]
  );

  const deleteSupplier = useCallback(
    (id: string): { ok: boolean; error?: string } => {
      const linkedBatches = store.batches.filter((b) => b.supplierId === id && b.quantity > 0);
      if (linkedBatches.length > 0) {
        pushToast({
          type: 'error',
          title: 'Safe-delete blocked',
          message: `Supplier has ${linkedBatches.length} active batch(es) in inventory. Mark inactive instead.`,
        });
        return { ok: false, error: 'Supplier has active inventory batches.' };
      }
      const supName = store.suppliers.find((s) => s.id === id)?.name ?? 'Supplier';
      setStore((prev) => ({
        ...prev,
        suppliers: prev.suppliers.filter((s) => s.id !== id),
        activityLogs: appendLog(prev, {
          action: 'Supplier Removed',
          category: 'SUPPLIER',
          description: `Removed ${supName} from supplier network.`,
          targetRoute: 'supplier-network',
        }),
      }));
      pushToast({ type: 'info', title: `${supName} removed` });
      return { ok: true };
    },
    [store.batches, store.suppliers, pushToast, authSession]
  );

  const createPurchaseOrder = useCallback(
    (input: {
      supplierId: string;
      expectedDate: string;
      items: PurchaseOrderItem[];
      status?: PurchaseOrderStatus;
      notes?: string;
    }): PurchaseOrder => {
      const po: PurchaseOrder = {
        id: `po-${Date.now()}`,
        poNumber: `PO-${new Date().getFullYear()}-${Math.floor(420 + Math.random() * 579)}`,
        supplierId: input.supplierId,
        status: input.status || 'PENDING',
        orderDate: getTodayIsoDate(),
        expectedDate: input.expectedDate,
        items: input.items,
        notes: input.notes,
      };
      const supName = store.suppliers.find((s) => s.id === input.supplierId)?.name ?? 'Supplier';
      setStore((prev) => ({
        ...prev,
        purchaseOrders: [po, ...prev.purchaseOrders],
        activityLogs: appendLog(prev, {
          action: 'Purchase Order Updated',
          category: 'PURCHASE',
          description: `Created ${po.poNumber} (${po.status}) for ${supName} (${po.items.length} line item(s)).`,
          entityId: po.id,
          targetRoute: 'purchase-management',
        }),
      }));
      pushToast({
        type: 'success',
        title: `Purchase order ${po.poNumber} created`,
        message: `Status: ${po.status} · Supplier: ${supName}`,
      });
      return po;
    },
    [store.suppliers, pushToast, authSession]
  );

  const updatePurchaseOrderStatus = useCallback(
    (poId: string, status: PurchaseOrderStatus) => {
      setStore((prev) => {
        const po = prev.purchaseOrders.find((p) => p.id === poId);
        if (!po) return prev;
        return {
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? { ...p, status } : p)),
          activityLogs: appendLog(prev, {
            action: 'Purchase Order Updated',
            category: 'PURCHASE',
            description: `Updated ${po.poNumber} status from ${po.status} to ${status}.`,
            entityId: poId,
            targetRoute: 'purchase-management',
          }),
        };
      });
      pushToast({ type: 'info', title: `Purchase order marked ${status}` });
    },
    [pushToast, authSession]
  );

  const receivePurchaseOrder = useCallback(
    (poId: string) => {
      const po = store.purchaseOrders.find((p) => p.id === poId);
      if (!po || po.status === 'RECEIVED') return;

      const today = getTodayIsoDate();
      const expiryDefault = `${new Date().getFullYear() + 1}-${today.slice(5)}`;
      const now = new Date().toISOString();

      setStore((prev) => {
        const newBatches: Batch[] = [];
        const newTxs: StockTransaction[] = [];

        po.items.forEach((item, idx) => {
          const med = prev.medicines.find((m) => m.id === item.medicineId);
          const batchId = `bat-${Date.now()}-${idx}`;
          const batchNo = `${med?.code.replace('MED-', 'PO') ?? 'BAT'}-${Math.floor(
            100 + Math.random() * 899
          )}`;
          newBatches.push({
            id: batchId,
            medicineId: item.medicineId,
            batchNumber: batchNo,
            supplierId: po.supplierId,
            manufactureDate: today,
            expiryDate: expiryDefault,
            purchaseDate: today,
            initialQuantity: item.quantity,
            quantity: item.quantity,
            reservedQuantity: 0,
            purchasePrice: item.unitCost,
            sellingPrice: med?.unitPrice ?? Number((item.unitCost * 1.35).toFixed(2)),
            locationRack: 'RECV-01',
            status: 'ACTIVE',
            receivedAt: now,
          });
          newTxs.push({
            id: `tx-${Date.now()}-${idx}`,
            type: 'INWARD',
            medicineId: item.medicineId,
            batchId,
            supplierId: po.supplierId,
            invoiceNumber: po.poNumber,
            quantity: item.quantity,
            unitPrice: item.unitCost,
            totalValue: Number((item.quantity * item.unitCost).toFixed(2)),
            transactionDate: now,
            referenceNo: po.poNumber,
            performedBy: authSession?.name || prev.settings.adminName,
            notes: `Received from ${po.poNumber}`,
          });
        });

        return {
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((p) =>
            p.id === poId ? { ...p, status: 'RECEIVED' } : p
          ),
          batches: [...newBatches, ...prev.batches],
          transactions: [...newTxs, ...prev.transactions],
          activityLogs: appendLog(prev, {
            action: 'Purchase Order Updated',
            category: 'PURCHASE',
            description: `Received ${po.poNumber} into inventory (${newBatches.length} new batch(es) created).`,
            entityId: po.id,
            targetRoute: 'purchase-management',
          }),
        };
      });
      pushToast({
        type: 'success',
        title: `${po.poNumber} received into stock`,
        message: 'New batches and stock inward transactions logged.',
      });
    },
    [store.purchaseOrders, authSession, pushToast]
  );

  const cancelPurchaseOrder = useCallback(
    (poId: string) => {
      updatePurchaseOrderStatus(poId, 'CANCELLED');
    },
    [updatePurchaseOrderStatus]
  );

  const addUser = useCallback(
    (userInput: Omit<PharmacyUser, 'id' | 'lastLogin'>) => {
      const newUser: PharmacyUser = {
        ...userInput,
        id: `usr-${Date.now()}`,
        lastLogin: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        activityLogs: appendLog(prev, {
          action: 'User Account Created',
          category: 'SYSTEM',
          description: `Provisioned ${newUser.role} account for ${newUser.name} (${newUser.email}).`,
          targetRoute: 'user-management',
        }),
      }));
      pushToast({ type: 'success', title: 'User added', message: newUser.name });
    },
    [pushToast, authSession]
  );

  const updateUser = useCallback(
    (id: string, patch: Partial<PharmacyUser>) => {
      setStore((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
        activityLogs: appendLog(prev, {
          action: 'User Account Updated',
          category: 'SYSTEM',
          description: `Updated user access permissions or status.`,
          targetRoute: 'user-management',
        }),
      }));
      pushToast({ type: 'success', title: 'User account updated' });
    },
    [pushToast, authSession]
  );

  const notifications = useMemo(
    () =>
      generateSystemNotifications(
        store.medicines,
        store.batches,
        store.transactions,
        store.purchaseOrders,
        store.readNotificationIds,
        store.settings.notificationPrefs
      ),
    [
      store.medicines,
      store.batches,
      store.transactions,
      store.purchaseOrders,
      store.readNotificationIds,
      store.settings.notificationPrefs,
    ]
  );

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      readNotificationIds: prev.readNotificationIds.includes(id)
        ? prev.readNotificationIds
        : [...prev.readNotificationIds, id],
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      readNotificationIds: notifications.map((n) => n.id),
    }));
    pushToast({ type: 'info', title: 'All notifications marked as read' });
  }, [notifications, pushToast]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
        activityLogs: appendLog(prev, {
          action: 'Settings Updated',
          category: 'SYSTEM',
          description: 'Updated pharmacy configuration, notification preferences, or alert thresholds.',
          targetRoute: 'settings',
        }),
      }));
      pushToast({ type: 'success', title: 'Settings saved' });
    },
    [pushToast, authSession]
  );

  const resetAllData = useCallback(() => {
    const fresh = resetStoreState();
    setStore(fresh);
    setSelectedMedicineId(null);
    pushToast({ type: 'info', title: 'Sample demo dataset restored to baseline' });
  }, [pushToast]);

  const kpis = useMemo(
    () =>
      computeDashboardKpis(
        store.medicines,
        store.batches,
        store.suppliers,
        store.settings.expiryWarningDays
      ),
    [store.medicines, store.batches, store.suppliers, store.settings.expiryWarningDays]
  );

  const healthScore = useMemo(
    () => computeInventoryHealthScore(store.medicines, store.batches, store.settings),
    [store.medicines, store.batches, store.settings]
  );

  const recentlyViewedMedicines = useMemo(
    () =>
      store.recentlyViewedMedicineIds
        .map((id) => store.medicines.find((m) => m.id === id))
        .filter((m): m is Medicine => Boolean(m)),
    [store.recentlyViewedMedicineIds, store.medicines]
  );

  const recentlyViewedBatches = useMemo(
    () =>
      store.recentlyViewedBatchIds
        .map((id) => store.batches.find((b) => b.id === id))
        .filter((b): b is Batch => Boolean(b)),
    [store.recentlyViewedBatchIds, store.batches]
  );

  const value: PharmacyContextValue = {
    authSession,
    login,
    demoSignIn,
    logout,
    medicines: store.medicines,
    batches: store.batches,
    suppliers: store.suppliers,
    transactions: store.transactions,
    purchaseOrders: store.purchaseOrders,
    activityLogs: store.activityLogs,
    users: store.users,
    notifications,
    unreadNotificationCount,
    recentlyViewedMedicines,
    recentlyViewedBatches,
    settings: store.settings,
    kpis,
    healthScore,
    activeRoute,
    selectedMedicineId,
    routeFilterHint,
    navigate,
    setSelectedMedicineId,
    darkMode,
    toggleDarkMode,
    themePreset: store.settings.themePreset || 'fresh-mint',
    setThemePreset,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    commandSearchOpen,
    setCommandSearchOpen,
    helpGuideOpen,
    setHelpGuideOpen,
    quickAddModal,
    setQuickAddModal,
    toasts,
    pushToast,
    dismissToast,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    addBatch,
    updateBatch,
    toggleBatchQuarantine,
    recordStockInward,
    recordStockOutward,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    createPurchaseOrder,
    updatePurchaseOrderStatus,
    receivePurchaseOrder,
    cancelPurchaseOrder,
    addUser,
    updateUser,
    markNotificationRead,
    markAllNotificationsRead,
    trackMedicineViewed,
    trackBatchViewed,
    updateSettings,
    resetAllData,
  };

  return <PharmacyContext.Provider value={value}>{children}</PharmacyContext.Provider>;
};

export function usePharmacy() {
  const ctx = useContext(PharmacyContext);
  if (!ctx) throw new Error('usePharmacy must be used inside PharmacyProvider');
  return ctx;
}
