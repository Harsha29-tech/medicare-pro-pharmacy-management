import {
  AppSettings,
  Batch,
  ExpiryBucket,
  Medicine,
  MedicineStockSummary,
  NotificationItem,
  PurchaseOrder,
  StockTransaction,
  Supplier,
} from '../types/pharmacy';

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIsoDate(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function daysUntilExpiry(expiryDate: string, referenceDate?: string): number {
  const refStr = referenceDate || getTodayIsoDate();
  const [ry, rm, rd] = refStr.split('-').map(Number);
  const [ey, em, ed] = expiryDate.split('-').map(Number);
  const ref = new Date(ry, rm - 1, rd);
  const exp = new Date(ey, em - 1, ed);
  return Math.round((exp.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
}

export function getExpiryBucket(expiryDate: string, referenceDate?: string): ExpiryBucket {
  const days = daysUntilExpiry(expiryDate, referenceDate);
  if (days < 0) return 'EXPIRED';
  if (days === 0) return 'EXPIRING_TODAY';
  if (days <= 7) return 'WITHIN_7_DAYS';
  if (days <= 30) return 'WITHIN_30_DAYS';
  if (days <= 90) return 'WITHIN_90_DAYS';
  return 'SAFE';
}

export function isBatchEligibleForIssue(batch: Batch, referenceDate?: string): boolean {
  if (batch.status !== 'ACTIVE') return false;
  if (batch.quantity - (batch.reservedQuantity || 0) <= 0) return false;
  return daysUntilExpiry(batch.expiryDate, referenceDate) >= 0;
}

export function getBatchAvailableToIssue(batch: Batch): number {
  return Math.max(0, batch.quantity - (batch.reservedQuantity || 0));
}

export function getFefoEligibleBatches(
  medicineId: string,
  batches: Batch[],
  referenceDate?: string
): Batch[] {
  return batches
    .filter((b) => b.medicineId === medicineId && isBatchEligibleForIssue(b, referenceDate))
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

export function getMedicineStockSummary(
  medicine: Medicine,
  batches: Batch[],
  referenceDate?: string
): MedicineStockSummary {
  const medBatches = batches.filter((b) => b.medicineId === medicine.id);
  let usableQuantity = 0;
  let reservedQuantity = 0;
  let expiredQuantity = 0;
  let quarantinedQuantity = 0;
  let totalQuantity = 0;
  let inventoryValue = 0;
  let activeBatchCount = 0;

  let nearestExpiryDate: string | null = null;
  let nearestDaysRemaining: number | null = null;

  for (const batch of medBatches) {
    totalQuantity += batch.quantity;
    const days = daysUntilExpiry(batch.expiryDate, referenceDate);

    if (batch.status === 'QUARANTINED') {
      quarantinedQuantity += batch.quantity;
    } else if (days < 0) {
      expiredQuantity += batch.quantity;
    } else if (batch.quantity > 0) {
      const reserved = Math.min(batch.quantity, batch.reservedQuantity || 0);
      const avail = Math.max(0, batch.quantity - reserved);
      reservedQuantity += reserved;
      usableQuantity += avail;
      activeBatchCount += 1;
      inventoryValue += avail * medicine.unitPrice;
      if (nearestDaysRemaining === null || days < nearestDaysRemaining) {
        nearestDaysRemaining = days;
        nearestExpiryDate = batch.expiryDate;
      }
    }
  }

  let stockState: 'HEALTHY' | 'LOW_STOCK' | 'OUT_OF_STOCK' = 'HEALTHY';
  if (usableQuantity <= 0) {
    stockState = 'OUT_OF_STOCK';
  } else if (usableQuantity <= medicine.minStockLevel) {
    stockState = 'LOW_STOCK';
  }

  return {
    usableQuantity,
    reservedQuantity,
    expiredQuantity,
    quarantinedQuantity,
    totalQuantity,
    batchCount: medBatches.length,
    activeBatchCount,
    nearestExpiryDate,
    nearestDaysRemaining,
    stockState,
    inventoryValue,
  };
}

export interface DashboardKpis {
  totalMedicines: number;
  totalInventoryUnits: number;
  totalReservedUnits: number;
  totalInventoryValue: number;
  expiringMedicinesCount: number;
  expiredBatchesCount: number;
  lowStockMedicinesCount: number;
  outOfStockMedicinesCount: number;
  activeSuppliersCount: number;
  expiryBucketCounts: Record<ExpiryBucket, { batches: number; units: number }>;
}

export function computeDashboardKpis(
  medicines: Medicine[],
  batches: Batch[],
  suppliers: Supplier[],
  expiryWarningDays = 30
): DashboardKpis {
  const expiryBucketCounts: Record<ExpiryBucket, { batches: number; units: number }> = {
    EXPIRED: { batches: 0, units: 0 },
    EXPIRING_TODAY: { batches: 0, units: 0 },
    WITHIN_7_DAYS: { batches: 0, units: 0 },
    WITHIN_30_DAYS: { batches: 0, units: 0 },
    WITHIN_90_DAYS: { batches: 0, units: 0 },
    SAFE: { batches: 0, units: 0 },
  };

  let totalInventoryUnits = 0;
  let totalReservedUnits = 0;
  let totalInventoryValue = 0;
  let lowStockMedicinesCount = 0;
  let outOfStockMedicinesCount = 0;
  const expiringMedicineIds = new Set<string>();
  let expiredBatchesCount = 0;

  for (const med of medicines) {
    const summary = getMedicineStockSummary(med, batches);
    totalInventoryUnits += summary.usableQuantity;
    totalReservedUnits += summary.reservedQuantity;
    totalInventoryValue += summary.inventoryValue;
    if (summary.stockState === 'LOW_STOCK') lowStockMedicinesCount += 1;
    if (summary.stockState === 'OUT_OF_STOCK') outOfStockMedicinesCount += 1;
  }

  for (const batch of batches) {
    if (batch.quantity <= 0 && batch.status !== 'QUARANTINED') continue;
    const bucket = getExpiryBucket(batch.expiryDate);
    expiryBucketCounts[bucket].batches += 1;
    expiryBucketCounts[bucket].units += batch.quantity;

    const days = daysUntilExpiry(batch.expiryDate);
    if (days < 0 && batch.quantity > 0) {
      expiredBatchesCount += 1;
    } else if (days >= 0 && days <= expiryWarningDays && batch.quantity > 0 && batch.status === 'ACTIVE') {
      expiringMedicineIds.add(batch.medicineId);
    }
  }

  return {
    totalMedicines: medicines.length,
    totalInventoryUnits,
    totalReservedUnits,
    totalInventoryValue,
    expiringMedicinesCount: expiringMedicineIds.size,
    expiredBatchesCount,
    lowStockMedicinesCount,
    outOfStockMedicinesCount,
    activeSuppliersCount: suppliers.filter((s) => s.active).length,
    expiryBucketCounts,
  };
}

export interface InventoryHealthResult {
  score: number;
  stockAvailabilityPct: number;
  shelfLifePct: number;
  nonExpiredCompliancePct: number;
  label: string;
}

/**
 * Inventory Health Score (0-100):
 * Documented operational inventory-management indicator (not a clinical or medical safety score).
 */
export function computeInventoryHealthScore(
  medicines: Medicine[],
  batches: Batch[],
  settings: AppSettings
): InventoryHealthResult {
  if (medicines.length === 0) {
    return {
      score: 100,
      stockAvailabilityPct: 100,
      shelfLifePct: 100,
      nonExpiredCompliancePct: 100,
      label: 'Empty Catalogue',
    };
  }

  const healthyCount = medicines.filter(
    (m) => getMedicineStockSummary(m, batches).stockState === 'HEALTHY'
  ).length;
  const stockAvailabilityPct = Math.round((healthyCount / medicines.length) * 100);

  const populatedBatches = batches.filter((b) => b.quantity > 0);
  const totalUnits = populatedBatches.reduce((sum, b) => sum + b.quantity, 0);
  const safeShelfUnits = populatedBatches
    .filter((b) => daysUntilExpiry(b.expiryDate) > settings.expiryWarningDays && b.status === 'ACTIVE')
    .reduce((sum, b) => sum + b.quantity, 0);
  const shelfLifePct = totalUnits > 0 ? Math.round((safeShelfUnits / totalUnits) * 100) : 0;

  const nonExpiredBatches = populatedBatches.filter((b) => daysUntilExpiry(b.expiryDate) >= 0).length;
  const nonExpiredCompliancePct =
    populatedBatches.length > 0 ? Math.round((nonExpiredBatches / populatedBatches.length) * 100) : 100;

  const totalWeight =
    settings.healthWeightStockAvailability +
      settings.healthWeightShelfLife +
      settings.healthWeightZeroExpired || 100;

  const rawScore =
    (stockAvailabilityPct * settings.healthWeightStockAvailability +
      shelfLifePct * settings.healthWeightShelfLife +
      nonExpiredCompliancePct * settings.healthWeightZeroExpired) /
    totalWeight;

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const label =
    score >= 85 ? 'Optimal Operations' : score >= 65 ? 'Attention Needed' : 'Action Required';

  return {
    score,
    stockAvailabilityPct,
    shelfLifePct,
    nonExpiredCompliancePct,
    label,
  };
}

export function generateSystemNotifications(
  medicines: Medicine[],
  batches: Batch[],
  transactions: StockTransaction[],
  purchaseOrders: PurchaseOrder[],
  readIds: string[],
  prefs: AppSettings['notificationPrefs']
): NotificationItem[] {
  const items: NotificationItem[] = [];
  const seenIds = new Set<string>();
  const readSet = new Set(readIds);
  const medMap = new Map(medicines.map((m) => [m.id, m]));

  const pushUnique = (item: NotificationItem) => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    items.push(item);
  };

  if (prefs.expiryAlerts) {
    for (const batch of batches) {
      if (batch.quantity <= 0) continue;
      const med = medMap.get(batch.medicineId);
      if (!med) continue;
      const days = daysUntilExpiry(batch.expiryDate);

      if (days < 0) {
        const id = `notif-exp-${batch.id}`;
        pushUnique({
          id,
          category: 'CRITICAL',
          priority: 'HIGH',
          title: `Expired Batch Flagged: ${med.name}`,
          message: `Batch ${batch.batchNumber} (${batch.quantity} units) expired ${Math.abs(days)} day(s) ago on ${batch.expiryDate}. Blocked from FEFO issue.`,
          timestamp: batch.expiryDate + 'T08:00:00',
          medicineId: med.id,
          batchId: batch.id,
          targetRoute: 'expiry-intelligence',
          read: readSet.has(id),
        });
      } else if (days === 0) {
        const id = `notif-today-${batch.id}`;
        pushUnique({
          id,
          category: 'CRITICAL',
          priority: 'HIGH',
          title: `Critical Expiry Today: ${med.name}`,
          message: `Batch ${batch.batchNumber} (${batch.quantity} units) expires today (${batch.expiryDate}). Isolate according to protocol.`,
          timestamp: batch.expiryDate + 'T07:30:00',
          medicineId: med.id,
          batchId: batch.id,
          targetRoute: 'expiry-intelligence',
          read: readSet.has(id),
        });
      } else if (days <= 30) {
        const id = `notif-soon-${batch.id}`;
        pushUnique({
          id,
          category: 'EXPIRY',
          priority: days <= 7 ? 'HIGH' : 'MEDIUM',
          title: `Expiry Alert (${days}d): ${med.name}`,
          message: `Batch ${batch.batchNumber} has ${batch.quantity} units expiring on ${batch.expiryDate}. Prioritized via FEFO.`,
          timestamp: batch.receivedAt,
          medicineId: med.id,
          batchId: batch.id,
          targetRoute: 'expiry-intelligence',
          read: readSet.has(id),
        });
      }
    }
  }

  if (prefs.lowStockAlerts) {
    for (const med of medicines) {
      const summary = getMedicineStockSummary(med, batches);
      if (summary.stockState === 'OUT_OF_STOCK') {
        const id = `notif-oos-${med.id}`;
        pushUnique({
          id,
          category: 'OUT_OF_STOCK',
          priority: 'HIGH',
          title: `Out of Stock: ${med.name}`,
          message: `${med.code} (${med.strength}) has 0 usable units remaining. Target stock is ${med.targetStockLevel} units.`,
          timestamp: med.updatedAt,
          medicineId: med.id,
          targetRoute: 'low-stock-monitor',
          read: readSet.has(id),
        });
      } else if (summary.stockState === 'LOW_STOCK') {
        const id = `notif-low-${med.id}`;
        pushUnique({
          id,
          category: 'LOW_STOCK',
          priority: 'MEDIUM',
          title: `Low Stock Alert: ${med.name}`,
          message: `Usable stock (${summary.usableQuantity}) is at or below minimum threshold (${med.minStockLevel}). Suggested reorder: ${Math.max(0, med.targetStockLevel - summary.usableQuantity)} units.`,
          timestamp: med.updatedAt,
          medicineId: med.id,
          targetRoute: 'low-stock-monitor',
          read: readSet.has(id),
        });
      }
    }
  }

  if (prefs.stockMovements) {
    const sortedTx = [...transactions]
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
      .slice(0, 4);

    for (const tx of sortedTx) {
      const med = medMap.get(tx.medicineId);
      if (!med) continue;
      const id = `notif-tx-${tx.id}`;
      pushUnique({
        id,
        category: tx.type === 'INWARD' ? 'STOCK_INWARD' : 'STOCK_OUTWARD',
        priority: 'LOW',
        title: tx.type === 'INWARD' ? `Stock Inward: ${med.name}` : `Stock Outward (FEFO): ${med.name}`,
        message: `${tx.quantity} units ${tx.type === 'INWARD' ? 'received into' : 'dispatched from'} inventory (${tx.referenceNo}) by ${tx.performedBy}.`,
        timestamp: tx.transactionDate,
        medicineId: med.id,
        batchId: tx.batchId,
        targetRoute: tx.type === 'INWARD' ? 'stock-inward' : 'stock-outward',
        read: readSet.has(id),
      });
    }
  }

  if (prefs.purchaseUpdates) {
    for (const po of purchaseOrders.slice(0, 3)) {
      const id = `notif-po-${po.id}-${po.status}`;
      pushUnique({
        id,
        category: 'PURCHASE',
        priority: po.status === 'PENDING' ? 'MEDIUM' : 'LOW',
        title: `Purchase Order ${po.poNumber} · ${po.status}`,
        message: `Expected delivery ${po.expectedDate} (${po.items.length} line item(s)).`,
        timestamp: po.orderDate + 'T09:00:00',
        targetRoute: 'purchase-management',
        read: readSet.has(id),
      });
    }
  }

  const sysId = 'notif-sys-demo-banner';
  pushUnique({
    id: sysId,
    category: 'SYSTEM',
    priority: 'LOW',
    title: 'Prototype Mode Active (INR ₹)',
    message: 'Operating on sample pharmacy dataset in browser storage. Connect Spring Boot REST endpoints in Settings for live MySQL sync.',
    timestamp: getTodayIsoDate() + 'T06:00:00',
    targetRoute: 'settings',
    read: readSet.has(sysId),
  });

  const priorityRank: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  return items.sort((a, b) => {
    const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.timestamp.localeCompare(a.timestamp);
  });
}

export function formatCurrency(amount: number, symbol = '₹'): string {
  return `${symbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDisplayDate(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const datePart = isoOrDate.split('T')[0];
  const [y, m, d] = datePart.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
