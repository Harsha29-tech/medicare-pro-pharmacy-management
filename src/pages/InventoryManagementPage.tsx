import React, { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Edit3, Search, ShoppingCart } from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import {
  addDaysToIsoDate,
  formatCurrency,
  getMedicineStockSummary,
  getTodayIsoDate,
} from '../utils/inventoryLogic';

export const InventoryManagementPage: React.FC = () => {
  const {
    medicines,
    batches,
    suppliers,
    updateMedicine,
    createPurchaseOrder,
    navigate,
    kpis,
    pushToast,
  } = usePharmacy();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'HEALTHY' | 'LOW_STOCK' | 'OUT_OF_STOCK'>(
    'ALL'
  );
  const [sortBy, setSortBy] = useState<'name' | 'usable-asc' | 'value-desc'>('name');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [editingThresholdId, setEditingThresholdId] = useState<string | null>(null);
  const [minVal, setMinVal] = useState('');
  const [targetVal, setTargetVal] = useState('');

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(medicines.map((m) => m.category)))],
    [medicines]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines
      .map((med) => ({
        med,
        summary: getMedicineStockSummary(med, batches),
      }))
      .filter(({ med, summary }) => {
        if (categoryFilter !== 'ALL' && med.category !== categoryFilter) return false;
        if (stockFilter !== 'ALL' && summary.stockState !== stockFilter) return false;
        if (q && !`${med.code} ${med.name} ${med.genericName} ${med.category}`.toLowerCase().includes(q))
          return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'usable-asc') return a.summary.usableQuantity - b.summary.usableQuantity;
        if (sortBy === 'value-desc') return b.summary.inventoryValue - a.summary.inventoryValue;
        return a.med.name.localeCompare(b.med.name);
      });
  }, [medicines, batches, search, categoryFilter, stockFilter, sortBy]);

  const totalExpiredUnits = useMemo(
    () =>
      medicines.reduce(
        (sum, m) => sum + getMedicineStockSummary(m, batches).expiredQuantity,
        0
      ),
    [medicines, batches]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkReorder = () => {
    const items = selectedIds
      .map((id) => {
        const med = medicines.find((m) => m.id === id);
        if (!med) return null;
        const s = getMedicineStockSummary(med, batches);
        const qty = Math.max(25, med.targetStockLevel - s.usableQuantity);
        return {
          medicineId: med.id,
          quantity: qty,
          unitCost: Number((med.unitPrice * 0.72).toFixed(2)),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (items.length === 0 || !suppliers[0]) return;
    createPurchaseOrder({
      supplierId: suppliers[0].id,
      expectedDate: addDaysToIsoDate(getTodayIsoDate(), 4),
      items,
      status: 'DRAFT',
      notes: `Bulk reorder PO created from Inventory Management (${items.length} SKU(s))`,
    });
    setSelectedIds([]);
    pushToast({
      type: 'success',
      title: 'Bulk Draft PO created',
      message: `${items.length} selected medicine(s) queued in Purchase Management.`,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Smart Inventory Management
          </h1>
          <p className="text-xs text-[#8190A5]">
            Usable, reserved, and expired stock separation (expired lots are never counted as usable stock)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkReorder}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Bulk Reorder ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('stock-inward')}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--mp-primary)' }}
          >
            <ArrowDownToLine className="h-3.5 w-3.5" />
            Stock Inward
          </button>
          <button
            type="button"
            onClick={() => navigate('stock-outward')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200"
          >
            <ArrowUpFromLine className="h-3.5 w-3.5" />
            Stock Outward
          </button>
        </div>
      </div>

      {/* Inventory State Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#E6F7F3]/70 dark:bg-[#10243A] p-3.5">
          <div className="text-[11px] font-semibold text-[#8190A5]">Usable Stock</div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-[#16A779]">
            {kpis.totalInventoryUnits.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#EAF4FF]/70 dark:bg-[#10243A] p-3.5">
          <div className="text-[11px] font-semibold text-[#8190A5]">Reserved Stock</div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-[#0284C7]">
            {kpis.totalReservedUnits.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FFF1F3] dark:bg-[#10243A] p-3.5">
          <div className="text-[11px] font-semibold text-[#8190A5]">Expired Stock</div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-[#E85D75]">
            {totalExpiredUnits.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FFF1E8]/80 dark:bg-[#10243A] p-3.5">
          <div className="text-[11px] font-semibold text-[#8190A5]">Low Stock SKUs</div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-[#D97706]">
            {kpis.lowStockMedicinesCount}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F0EDFF]/80 dark:bg-[#10243A] p-3.5">
          <div className="text-[11px] font-semibold text-[#8190A5]">Out of Stock SKUs</div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-[#E85D75]">
            {kpis.outOfStockMedicinesCount}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by code, medicine..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-slate-200"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'ALL' ? 'All Categories' : c}
            </option>
          ))}
        </select>
        <select
          value={stockFilter}
          onChange={(e) =>
            setStockFilter(e.target.value as 'ALL' | 'HEALTHY' | 'LOW_STOCK' | 'OUT_OF_STOCK')
          }
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-slate-200"
        >
          <option value="ALL">All Stock States</option>
          <option value="HEALTHY">Healthy</option>
          <option value="LOW_STOCK">Low Stock</option>
          <option value="OUT_OF_STOCK">Out of Stock</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'name' | 'usable-asc' | 'value-desc')}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-slate-200"
        >
          <option value="name">Sort: Medicine Name</option>
          <option value="usable-asc">Sort: Lowest Stock First</option>
          <option value="value-desc">Sort: Highest Value (₹)</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F7F9FC] dark:bg-[#0B1523]/60 text-[#8190A5]">
                <th className="py-3 px-3 w-10">
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && selectedIds.length === rows.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? rows.map((r) => r.med.id) : [])
                    }
                    aria-label="Select all rows"
                  />
                </th>
                <th className="py-3 px-4 font-semibold">Medicine</th>
                <th className="py-3 px-4 font-semibold">Stock Level vs Target</th>
                <th className="py-3 px-4 font-semibold text-right">Usable / Reserved / Exp</th>
                <th className="py-3 px-4 font-semibold text-right">Reorder Suggestion</th>
                <th className="py-3 px-4 font-semibold text-right">Valuation (₹)</th>
                <th className="py-3 px-4 font-semibold text-right">Thresholds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(({ med, summary }) => {
                const pct =
                  med.targetStockLevel > 0
                    ? Math.min(100, Math.round((summary.usableQuantity / med.targetStockLevel) * 100))
                    : 0;
                const barColor =
                  summary.stockState === 'OUT_OF_STOCK'
                    ? 'bg-[#E85D75]'
                    : summary.stockState === 'LOW_STOCK'
                    ? 'bg-[#F2A93B]'
                    : 'bg-[#16A779]';
                const reorderSuggest = Math.max(0, med.targetStockLevel - summary.usableQuantity);
                const isEditing = editingThresholdId === med.id;

                return (
                  <tr key={med.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(med.id)}
                        onChange={() => toggleSelect(med.id)}
                        aria-label={`Select ${med.name}`}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => navigate('medicine-explorer', { medicineId: med.id })}
                        className="text-left font-bold text-[#243447] dark:text-white hover:underline"
                      >
                        {med.name}
                      </button>
                      <div className="text-[11px] text-[#8190A5]">
                        <span className="font-mono">{med.code}</span> · {med.category}
                      </div>
                    </td>
                    <td className="py-3 px-4 min-w-[190px]">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span
                          className={`font-semibold ${
                            summary.stockState === 'HEALTHY'
                              ? 'text-[#16A779]'
                              : summary.stockState === 'LOW_STOCK'
                              ? 'text-[#F2A93B]'
                              : 'text-[#E85D75]'
                          }`}
                        >
                          {summary.stockState.replace('_', ' ')}
                        </span>
                        <span className="font-mono tabular-nums text-[#8190A5]">
                          {summary.usableQuantity}/{med.targetStockLevel}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="font-bold text-[#16A779]">{summary.usableQuantity}</span>
                      <span className="text-[#8190A5]"> / </span>
                      <span className="text-[#0284C7]">{summary.reservedQuantity}</span>
                      <span className="text-[#8190A5]"> / </span>
                      <span className="text-[#E85D75]">
                        {summary.expiredQuantity + summary.quarantinedQuantity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {reorderSuggest > 0 && summary.stockState !== 'HEALTHY' ? (
                        <span className="font-bold text-[#D97706]">+{reorderSuggest} units</span>
                      ) : (
                        <span className="text-[#8190A5]">Optimal</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#243447] dark:text-white whitespace-nowrap">
                      {formatCurrency(summary.inventoryValue, '₹')}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            value={minVal}
                            onChange={(e) => setMinVal(e.target.value)}
                            className="w-14 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1523] px-1.5 py-1 text-right text-xs"
                          />
                          <input
                            type="number"
                            value={targetVal}
                            onChange={(e) => setTargetVal(e.target.value)}
                            className="w-14 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1523] px-1.5 py-1 text-right text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const minN = Math.max(0, Number(minVal) || 0);
                              const tgtN = Math.max(minN, Number(targetVal) || minN);
                              updateMedicine(med.id, { minStockLevel: minN, targetStockLevel: tgtN });
                              setEditingThresholdId(null);
                            }}
                            className="rounded-lg px-2 py-1 text-[11px] font-semibold text-white"
                            style={{ backgroundColor: 'var(--mp-primary)' }}
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingThresholdId(med.id);
                            setMinVal(String(med.minStockLevel));
                            setTargetVal(String(med.targetStockLevel));
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#243447] dark:text-slate-200"
                        >
                          <Edit3 className="h-3 w-3" />
                          {med.minStockLevel}/{med.targetStockLevel}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
