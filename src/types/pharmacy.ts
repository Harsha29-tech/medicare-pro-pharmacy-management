export type PageRoute =
  | 'overview'
  | 'medicine-explorer'
  | 'inventory-management'
  | 'batch-management'
  | 'expiry-intelligence'
  | 'low-stock-monitor'
  | 'stock-inward'
  | 'stock-outward'
  | 'fefo-management'
  | 'supplier-network'
  | 'purchase-management'
  | 'notification-centre'
  | 'analytics-centre'
  | 'reports'
  | 'activity-timeline'
  | 'user-management'
  | 'settings';

export type ThemePreset = 'fresh-mint' | 'ocean-breeze' | 'lavender-cloud';

export type UserRole = 'ADMIN' | 'STAFF';

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  rememberMe: boolean;
  loggedInAt: string;
}

export interface PharmacyUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  department: string;
  active: boolean;
  lastLogin: string;
}

export type MedicineCategory =
  | 'Antibiotics'
  | 'Cardiovascular'
  | 'Analgesics'
  | 'Antidiabetics'
  | 'Respiratory'
  | 'Gastrointestinal'
  | 'Vitamins & Supplements'
  | 'Dermatologicals';

export type DosageForm =
  | 'Tablet'
  | 'Capsule'
  | 'Syrup'
  | 'Injection'
  | 'Inhaler'
  | 'Ointment'
  | 'Drops';

export interface Medicine {
  id: string;
  code: string;
  name: string;
  genericName: string;
  category: MedicineCategory;
  manufacturer: string;
  dosageForm: DosageForm;
  strength: string;
  description: string;
  unitPrice: number;
  minStockLevel: number;
  targetStockLevel: number;
  storageCondition: string;
  requiresPrescription: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BatchStatus = 'ACTIVE' | 'QUARANTINED';

export interface Batch {
  id: string;
  medicineId: string;
  batchNumber: string;
  supplierId: string;
  manufactureDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  purchaseDate: string; // YYYY-MM-DD
  initialQuantity: number;
  quantity: number;
  reservedQuantity: number;
  purchasePrice: number;
  sellingPrice: number;
  locationRack: string;
  status: BatchStatus;
  flaggedReason?: string;
  receivedAt: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  licenseNumber: string;
  paymentTerms: string;
  leadTimeDays: number;
  active: boolean;
  createdAt: string;
}

export type TransactionType = 'INWARD' | 'OUTWARD';

export interface StockTransaction {
  id: string;
  type: TransactionType;
  medicineId: string;
  batchId: string;
  supplierId?: string;
  invoiceNumber?: string;
  quantity: number;
  unitPrice: number;
  totalValue: number;
  transactionDate: string; // ISO string
  referenceNo: string;
  performedBy: string;
  notes?: string;
}

export type PurchaseOrderStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'RECEIVED' | 'CANCELLED';

export interface PurchaseOrderItem {
  medicineId: string;
  quantity: number;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  status: PurchaseOrderStatus;
  orderDate: string;
  expectedDate: string;
  items: PurchaseOrderItem[];
  notes?: string;
}

export type NotificationCategory =
  | 'CRITICAL'
  | 'EXPIRY'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK'
  | 'STOCK_INWARD'
  | 'STOCK_OUTWARD'
  | 'PURCHASE'
  | 'SYSTEM';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  message: string;
  timestamp: string;
  medicineId?: string;
  batchId?: string;
  targetRoute: PageRoute;
  read: boolean;
}

export interface ActivityLog {
  id: string;
  action: string;
  category:
    | 'MEDICINE'
    | 'BATCH'
    | 'STOCK_IN'
    | 'STOCK_OUT'
    | 'SUPPLIER'
    | 'PURCHASE'
    | 'AUTH'
    | 'SYSTEM';
  description: string;
  actor: string;
  timestamp: string;
  entityId?: string;
  targetRoute?: PageRoute;
}

export interface NotificationPreferences {
  expiryAlerts: boolean;
  lowStockAlerts: boolean;
  purchaseUpdates: boolean;
  stockMovements: boolean;
}

export interface AppSettings {
  pharmacyName: string;
  branchCode: string;
  currencySymbol: string;
  themePreset: ThemePreset;
  expiryWarningDays: number;
  criticalExpiryDays: number;
  healthWeightStockAvailability: number;
  healthWeightShelfLife: number;
  healthWeightZeroExpired: number;
  apiMode: 'LOCAL_STORAGE' | 'SPRING_BOOT_REST';
  springBootBaseUrl: string;
  adminName: string;
  adminRole: string;
  notificationPrefs: NotificationPreferences;
}

export type ExpiryBucket =
  | 'EXPIRED'
  | 'EXPIRING_TODAY'
  | 'WITHIN_7_DAYS'
  | 'WITHIN_30_DAYS'
  | 'WITHIN_90_DAYS'
  | 'SAFE';

export type StockState = 'HEALTHY' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface MedicineStockSummary {
  usableQuantity: number;
  reservedQuantity: number;
  expiredQuantity: number;
  quarantinedQuantity: number;
  totalQuantity: number;
  batchCount: number;
  activeBatchCount: number;
  nearestExpiryDate: string | null;
  nearestDaysRemaining: number | null;
  stockState: StockState;
  inventoryValue: number;
}
