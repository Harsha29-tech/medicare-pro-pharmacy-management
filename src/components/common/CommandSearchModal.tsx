import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Layers,
  LayoutDashboard,
  Pill,
  Search,
  X,
} from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';
import { PageRoute } from '../../types/pharmacy';
import { getMedicineStockSummary } from '../../utils/inventoryLogic';

const QUICK_PAGES: { route: PageRoute; label: string; group: string }[] = [
  { route: 'overview', label: 'Overview Dashboard', group: 'Overview' },
  { route: 'medicine-explorer', label: 'Medicine Explorer', group: 'Inventory' },
  { route: 'inventory-management', label: 'Inventory Management', group: 'Inventory' },
  { route: 'batch-management', label: 'Batch Management', group: 'Inventory' },
  { route: 'expiry-intelligence', label: 'Expiry Intelligence', group: 'Monitoring' },
  { route: 'low-stock-monitor', label: 'Low Stock Monitor', group: 'Monitoring' },
  { route: 'fefo-management', label: 'FEFO Management', group: 'Monitoring' },
  { route: 'stock-inward', label: 'Stock Inward', group: 'Operations' },
  { route: 'stock-outward', label: 'Stock Outward', group: 'Operations' },
  { route: 'purchase-management', label: 'Purchase Management', group: 'Operations' },
  { route: 'supplier-network', label: 'Supplier Network', group: 'Network' },
  { route: 'notification-centre', label: 'Notification Centre', group: 'Insights' },
  { route: 'analytics-centre', label: 'Analytics Centre', group: 'Insights' },
  { route: 'reports', label: 'Reports & Exports', group: 'Insights' },
  { route: 'activity-timeline', label: 'Activity Timeline', group: 'Administration' },
  { route: 'settings', label: 'Settings', group: 'Administration' },
];

export const CommandSearchModal: React.FC = () => {
  const {
    commandSearchOpen,
    setCommandSearchOpen,
    medicines,
    batches,
    suppliers,
    navigate,
    trackMedicineViewed,
  } = usePharmacy();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandSearchOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [commandSearchOpen]);

  const q = query.trim().toLowerCase();

  const matchedPages = useMemo(() => {
    if (!q) return QUICK_PAGES.slice(0, 6);
    return QUICK_PAGES.filter(
      (p) => p.label.toLowerCase().includes(q) || p.group.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [q]);

  const matchedMedicines = useMemo(() => {
    if (!q) return medicines.slice(0, 4);
    return medicines
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.genericName.toLowerCase().includes(q) ||
          m.code.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [q, medicines]);

  const matchedBatches = useMemo(() => {
    if (!q) return [];
    return batches
      .filter((b) => b.batchNumber.toLowerCase().includes(q))
      .slice(0, 4);
  }, [q, batches]);

  const matchedSuppliers = useMemo(() => {
    if (!q) return [];
    return suppliers
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [q, suppliers]);

  if (!commandSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/55 backdrop-blur-[2px] p-4 pt-[10vh] animate-mp-backdrop-in"
      onClick={() => setCommandSearchOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global command search"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] shadow-2xl animate-mp-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <Search className="h-4 w-4 text-[#8291A5]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search medicines, batch numbers, suppliers, or pages..."
            className="w-full bg-transparent text-sm text-[#10243A] dark:text-white placeholder:text-[#8291A5] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandSearchOpen(false)}
            className="rounded-lg p-1 text-[#8291A5] hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {matchedMedicines.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold text-[#8291A5] dark:text-slate-400">
                Medicines
              </p>
              <div className="space-y-1">
                {matchedMedicines.map((med) => {
                  const summary = getMedicineStockSummary(med, batches);
                  return (
                    <button
                      key={med.id}
                      type="button"
                      onClick={() => {
                        trackMedicineViewed(med.id);
                        navigate('medicine-explorer', { medicineId: med.id });
                        setCommandSearchOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Pill className="h-4 w-4 text-[#10B981] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#10243A] dark:text-white truncate">
                            {med.name}{' '}
                            <span className="font-normal text-[#8291A5]">· {med.strength}</span>
                          </div>
                          <div className="text-xs text-[#8291A5] truncate">
                            <span className="font-mono">{med.code}</span> · {med.genericName} ·{' '}
                            {med.category}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#243447] dark:text-slate-200">
                          {summary.usableQuantity} units
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#8291A5]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {matchedBatches.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold text-[#8291A5] dark:text-slate-400">
                Batches
              </p>
              <div className="space-y-1">
                {matchedBatches.map((batch) => {
                  const med = medicines.find((m) => m.id === batch.medicineId);
                  return (
                    <button
                      key={batch.id}
                      type="button"
                      onClick={() => {
                        navigate('batch-management', { filterHint: batch.batchNumber });
                        setCommandSearchOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Layers className="h-4 w-4 text-[#14B8A6] shrink-0" />
                        <div>
                          <div className="text-sm font-semibold font-mono text-[#10243A] dark:text-white">
                            {batch.batchNumber}
                          </div>
                          <div className="text-xs text-[#8291A5]">
                            {med?.name} · Exp {batch.expiryDate}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#243447] dark:text-slate-300 tabular-nums">
                        {batch.quantity} units
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {matchedSuppliers.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold text-[#8291A5] dark:text-slate-400">
                Suppliers
              </p>
              <div className="space-y-1">
                {matchedSuppliers.map((sup) => (
                  <button
                    key={sup.id}
                    type="button"
                    onClick={() => {
                      navigate('supplier-network', { filterHint: sup.name });
                      setCommandSearchOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Building2 className="h-4 w-4 text-[#F59E0B] shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-[#10243A] dark:text-white">
                          {sup.name}
                        </div>
                        <div className="text-xs text-[#8291A5]">
                          {sup.code} · {sup.city}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#8291A5]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedPages.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold text-[#8291A5] dark:text-slate-400">
                Navigation
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {matchedPages.map((page) => (
                  <button
                    key={page.route}
                    type="button"
                    onClick={() => {
                      navigate(page.route);
                      setCommandSearchOpen(false);
                    }}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <LayoutDashboard className="h-3.5 w-3.5 text-[#8291A5]" />
                      <span className="text-sm font-medium text-[#243447] dark:text-slate-200">
                        {page.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#8291A5]">{page.group}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedPages.length === 0 &&
            matchedMedicines.length === 0 &&
            matchedBatches.length === 0 &&
            matchedSuppliers.length === 0 && (
              <div className="py-10 text-center text-sm text-[#8291A5]">
                No matches found for &ldquo;{query}&rdquo;.
              </div>
            )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1523] px-4 py-2 text-[11px] text-[#8291A5]">
          <span>Jump directly to medicines, batches, suppliers, or modules</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
};
