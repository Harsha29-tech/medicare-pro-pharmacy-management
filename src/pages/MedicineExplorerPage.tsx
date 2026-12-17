import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Edit2,
  Eye,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { SmartEmptyState } from '../components/common/SmartEmptyState';
import { MedicineFormModal } from '../components/modals/MedicineFormModal';
import { usePharmacy } from '../context/PharmacyContext';
import { Medicine } from '../types/pharmacy';
import {
  daysUntilExpiry,
  formatCurrency,
  formatDisplayDate,
  getMedicineStockSummary,
} from '../utils/inventoryLogic';

const PAGE_SIZE = 6;

export const MedicineExplorerPage: React.FC = () => {
  const {
    medicines,
    batches,
    suppliers,
    transactions,
    selectedMedicineId,
    setSelectedMedicineId,
    trackMedicineViewed,
    deleteMedicine,
    navigate,
  } = usePharmacy();

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [manufacturerFilter, setManufacturerFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc' | 'price-asc' | 'price-desc'>(
    'name-asc'
  );
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null);

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(medicines.map((m) => m.category)))],
    [medicines]
  );

  const manufacturers = useMemo(
    () => ['ALL', ...Array.from(new Set(medicines.map((m) => m.manufacturer)))],
    [medicines]
  );

  const enrichedMedicines = useMemo(
    () =>
      medicines.map((med) => ({
        med,
        summary: getMedicineStockSummary(med, batches),
      })),
    [medicines, batches]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedMedicines
      .filter(({ med }) => {
        if (categoryFilter !== 'ALL' && med.category !== categoryFilter) return false;
        if (manufacturerFilter !== 'ALL' && med.manufacturer !== manufacturerFilter) return false;
        if (q) {
          const hay =
            `${med.code} ${med.name} ${med.genericName} ${med.manufacturer} ${med.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name-asc') return a.med.name.localeCompare(b.med.name);
        if (sortBy === 'name-desc') return b.med.name.localeCompare(a.med.name);
        if (sortBy === 'price-asc') return a.med.unitPrice - b.med.unitPrice;
        return b.med.unitPrice - a.med.unitPrice;
      });
  }, [enrichedMedicines, search, categoryFilter, manufacturerFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [page, totalPages]);

  const pagedItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  // Slide-over Drawer Details
  const drawerDetail = useMemo(() => {
    if (!selectedMedicineId) return null;
    const med = medicines.find((m) => m.id === selectedMedicineId);
    if (!med) return null;
    const summary = getMedicineStockSummary(med, batches);
    const medBatches = batches
      .filter((b) => b.medicineId === med.id)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
    const medSuppliers = Array.from(
      new Set(medBatches.map((b) => suppliers.find((s) => s.id === b.supplierId)?.name).filter(Boolean))
    );
    const medTxs = transactions
      .filter((t) => t.medicineId === med.id)
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
      .slice(0, 6);
    return { med, summary, medBatches, medSuppliers, medTxs };
  }, [selectedMedicineId, medicines, batches, suppliers, transactions]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Medicine Explorer
          </h1>
          <p className="text-xs text-[#8190A5]">
            Searchable pharmaceutical catalogue with INR pricing, manufacturer filters, and batch drawer ({filtered.length} SKUs)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'table'
                  ? 'text-white'
                  : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
              }`}
              style={viewMode === 'table' ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'grid'
                  ? 'text-white'
                  : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
              }`}
              style={viewMode === 'grid' ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingMed(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            style={{ backgroundColor: 'var(--mp-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Medicine
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search code, brand, generic, manufacturer..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs font-medium text-[#243447] dark:text-slate-200"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={manufacturerFilter}
            onChange={(e) => {
              setManufacturerFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs font-medium text-[#243447] dark:text-slate-200"
          >
            {manufacturers.map((mfg) => (
              <option key={mfg} value={mfg}>
                {mfg === 'ALL' ? 'All Manufacturers' : mfg}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#8190A5] shrink-0" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc')
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs font-medium text-[#243447] dark:text-slate-200"
            >
              <option value="name-asc">Sort: Name (A–Z)</option>
              <option value="name-desc">Sort: Name (Z–A)</option>
              <option value="price-asc">Sort: Price (Low–High)</option>
              <option value="price-desc">Sort: Price (High–Low)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State or Table/Grid */}
      {pagedItems.length === 0 ? (
        <SmartEmptyState
          title="No medicines match your filters"
          description="Try clearing the manufacturer or category filter, or register a new medicine SKU."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setCategoryFilter('ALL');
            setManufacturerFilter('ALL');
          }}
        />
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F7F9FC] dark:bg-[#0B1523]/60 text-[#8190A5]">
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Medicine Name</th>
                  <th className="py-3 px-4 font-semibold">Category &amp; Manufacturer</th>
                  <th className="py-3 px-4 font-semibold text-right">Unit Price (₹)</th>
                  <th className="py-3 px-4 font-semibold text-right">Usable Stock</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pagedItems.map(({ med, summary }) => (
                  <tr
                    key={med.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td
                      className="py-3 px-4 font-mono font-semibold whitespace-nowrap"
                      style={{ color: 'var(--mp-primary)' }}
                    >
                      {med.code}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          trackMedicineViewed(med.id);
                          setSelectedMedicineId(med.id);
                        }}
                        className="text-left group"
                      >
                        <div className="font-bold text-[#243447] dark:text-white group-hover:underline">
                          {med.name}{' '}
                          <span className="font-normal text-[#8190A5]">· {med.strength}</span>
                        </div>
                        <div className="text-[11px] text-[#8190A5]">{med.genericName}</div>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-[#243447] dark:text-slate-300">
                      <div>{med.category}</div>
                      <div className="text-[11px] text-[#8190A5]">{med.manufacturer}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold tabular-nums text-right text-[#243447] dark:text-white whitespace-nowrap">
                      {formatCurrency(med.unitPrice, '₹')}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                        {summary.usableQuantity} units
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          summary.stockState === 'HEALTHY'
                            ? 'text-[#16A779]'
                            : summary.stockState === 'LOW_STOCK'
                            ? 'text-[#F2A93B]'
                            : 'text-[#E85D75]'
                        }`}
                      >
                        {summary.stockState.replace('_', ' ')} · {summary.batchCount} lot(s)
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="mp-row-actions inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            trackMedicineViewed(med.id);
                            setSelectedMedicineId(med.id);
                          }}
                          className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[var(--mp-primary)]"
                          title="Open Detail Drawer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMed(med);
                            setFormOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#243447] dark:hover:text-white"
                          title="Edit Medicine"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(med)}
                          className="rounded-lg p-1.5 text-[#8190A5] hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-[#E85D75]"
                          title="Delete Medicine"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pagedItems.map(({ med, summary }) => (
            <div
              key={med.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold" style={{ color: 'var(--mp-primary)' }}>
                    {med.code}
                  </span>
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
                </div>
                <h3 className="mt-2 text-base font-bold text-[#243447] dark:text-white">
                  {med.name}{' '}
                  <span className="text-sm font-medium text-[#8190A5]">{med.strength}</span>
                </h3>
                <p className="text-xs text-[#8190A5] mt-0.5">
                  {med.genericName} · {med.category}
                </p>
                <p className="text-[11px] text-[#8190A5] mt-1 line-clamp-2">{med.description}</p>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                  <div>
                    <div className="text-[11px] text-[#8190A5]">Usable Qty</div>
                    <div className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                      {summary.usableQuantity}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8190A5]">Unit Price</div>
                    <div className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                      {formatCurrency(med.unitPrice, '₹')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8190A5]">Batches</div>
                    <div className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                      {summary.batchCount}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    trackMedicineViewed(med.id);
                    setSelectedMedicineId(med.id);
                  }}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  Open Details
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMed(med);
                      setFormOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Edit"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(med)}
                    className="rounded-lg p-1.5 text-[#8190A5] hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-[#E85D75]"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#8190A5]">
        <span>
          Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
          {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} medicines
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-2 font-mono font-semibold tabular-nums text-[#243447] dark:text-white">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {/* Slide-Over Medicine Detail Drawer */}
      {drawerDetail && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[2px] animate-mp-backdrop-in"
          onClick={() => setSelectedMedicineId(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-xl h-full overflow-y-auto bg-white dark:bg-[#10243A] border-l border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 animate-mp-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <div className="text-xs font-mono font-semibold" style={{ color: 'var(--mp-primary)' }}>
                  {drawerDetail.med.code} · {drawerDetail.med.category}
                </div>
                <h2 className="mt-1 text-xl font-extrabold text-[#243447] dark:text-white">
                  {drawerDetail.med.name}{' '}
                  <span className="font-normal text-[#8190A5]">{drawerDetail.med.strength}</span>
                </h2>
                <p className="text-xs text-[#8190A5] mt-0.5">
                  {drawerDetail.med.genericName} · {drawerDetail.med.manufacturer}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMedicineId(null)}
                className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close detail drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#243447] dark:text-slate-300 leading-relaxed">
              {drawerDetail.med.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-[#F7F9FC] dark:bg-[#0B1523] p-4 text-xs">
              <div>
                <div className="text-[11px] text-[#8190A5]">Unit Price</div>
                <div className="font-mono font-bold text-[#243447] dark:text-white">
                  {formatCurrency(drawerDetail.med.unitPrice, '₹')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8190A5]">Usable Stock</div>
                <div className="font-mono font-bold text-[#16A779]">
                  {drawerDetail.summary.usableQuantity}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8190A5]">Min Level</div>
                <div className="font-mono font-bold text-[#243447] dark:text-white">
                  {drawerDetail.med.minStockLevel}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8190A5]">Storage</div>
                <div className="font-semibold text-[#243447] dark:text-white truncate">
                  {drawerDetail.med.storageCondition}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#243447] dark:text-white mb-1">
                Suppliers
              </div>
              <p className="text-xs text-[#8190A5]">
                {drawerDetail.medSuppliers.length > 0
                  ? drawerDetail.medSuppliers.join(', ')
                  : 'No supplier batches recorded yet'}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-[#243447] dark:text-white">
                  Batch Information ({drawerDetail.medBatches.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const id = drawerDetail.med.id;
                    setSelectedMedicineId(null);
                    navigate('stock-inward', { medicineId: id });
                  }}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  + Receive New Batch
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {drawerDetail.medBatches.map((b) => {
                  const days = daysUntilExpiry(b.expiryDate);
                  return (
                    <div key={b.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-mono font-bold text-[#243447] dark:text-white">
                          {b.batchNumber}{' '}
                          <span className="font-normal text-[#8190A5]">· Rack {b.locationRack}</span>
                        </div>
                        <div className="text-[11px] text-[#8190A5]">
                          Exp {formatDisplayDate(b.expiryDate)} · Buy{' '}
                          {formatCurrency(b.purchasePrice, '₹')}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                          {b.quantity} units
                        </div>
                        <div
                          className={`text-[11px] font-semibold ${
                            b.status === 'QUARANTINED' || days < 0
                              ? 'text-[#E85D75]'
                              : days <= 30
                              ? 'text-[#F2A93B]'
                              : 'text-[#16A779]'
                          }`}
                        >
                          {b.status === 'QUARANTINED'
                            ? 'Quarantined'
                            : days < 0
                            ? 'Expired'
                            : `${days}d left`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setEditingMed(drawerDetail.med);
                  setFormOpen(true);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200"
              >
                Edit Medicine
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = drawerDetail.med.id;
                  setSelectedMedicineId(null);
                  navigate('stock-outward', { medicineId: id });
                }}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--mp-primary)' }}
              >
                Issue via FEFO
              </button>
            </div>
          </div>
        </div>
      )}

      <MedicineFormModal
        open={formOpen}
        editingMedicine={editingMed}
        onClose={() => {
          setFormOpen(false);
          setEditingMed(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Medicine Record?"
        description={`Are you sure you want to remove ${deleteTarget?.name ?? ''} (${
          deleteTarget?.code ?? ''
        }) from the catalogue? Medicines with active batch stock cannot be deleted.`}
        confirmLabel="Delete Medicine"
        tone="danger"
        onConfirm={() => {
          if (deleteTarget) deleteMedicine(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
