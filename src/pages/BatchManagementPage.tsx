import React, { useEffect, useMemo, useState } from 'react';
import { Edit2, Flag, History, Plus, RotateCcw, Search, X } from 'lucide-react';
import { BatchFormModal } from '../components/modals/BatchFormModal';
import { usePharmacy } from '../context/PharmacyContext';
import { Batch } from '../types/pharmacy';
import {
  daysUntilExpiry,
  formatCurrency,
  formatDisplayDate,
} from '../utils/inventoryLogic';

export const BatchManagementPage: React.FC = () => {
  const {
    batches,
    medicines,
    suppliers,
    transactions,
    routeFilterHint,
    toggleBatchQuarantine,
    trackBatchViewed,
  } = usePharmacy();

  const [search, setSearch] = useState(routeFilterHint ?? '');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'ELIGIBLE' | 'EXPIRING' | 'EXPIRED' | 'QUARANTINED'
  >('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [historyBatch, setHistoryBatch] = useState<Batch | null>(null);

  useEffect(() => {
    if (routeFilterHint) setSearch(routeFilterHint);
  }, [routeFilterHint]);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches
      .filter((b) => {
        const med = medicines.find((m) => m.id === b.medicineId);
        const days = daysUntilExpiry(b.expiryDate);
        if (statusFilter === 'QUARANTINED' && b.status !== 'QUARANTINED') return false;
        if (statusFilter === 'EXPIRED' && (days >= 0 || b.status === 'QUARANTINED')) return false;
        if (statusFilter === 'EXPIRING' && (days < 0 || days > 30 || b.status === 'QUARANTINED'))
          return false;
        if (statusFilter === 'ELIGIBLE' && (days < 0 || b.status !== 'ACTIVE' || b.quantity <= 0))
          return false;

        if (q) {
          const hay = `${b.batchNumber} ${med?.name ?? ''} ${med?.code ?? ''} ${b.locationRack}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [batches, medicines, search, statusFilter]);

  const batchTransactions = useMemo(() => {
    if (!historyBatch) return [];
    return transactions
      .filter((t) => t.batchId === historyBatch.id)
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
  }, [historyBatch, transactions]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Batch Management
          </h1>
          <p className="text-xs text-[#8190A5]">
            Lot traceability, purchase dates, expiry countdowns, and audit-preserved expired batch records
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingBatch(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: 'var(--mp-primary)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Batch
        </button>
      </div>

      {/* Search & Filter */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch number, medicine, rack..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F7F9FC] dark:bg-[#0B1523] p-1">
          {(['ALL', 'ELIGIBLE', 'EXPIRING', 'EXPIRED', 'QUARANTINED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab
                  ? 'bg-white dark:bg-[#10243A] text-[#243447] dark:text-white shadow-sm'
                  : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F7F9FC] dark:bg-[#0B1523]/60 text-[#8190A5]">
                <th className="py-3 px-4 font-semibold">Batch No.</th>
                <th className="py-3 px-4 font-semibold">Medicine</th>
                <th className="py-3 px-4 font-semibold">Mfg / Purchase</th>
                <th className="py-3 px-4 font-semibold">Expiry &amp; Countdown</th>
                <th className="py-3 px-4 font-semibold text-right">Available / Initial</th>
                <th className="py-3 px-4 font-semibold text-right">Purchase Price (₹)</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredBatches.map((batch) => {
                const med = medicines.find((m) => m.id === batch.medicineId);
                const sup = suppliers.find((s) => s.id === batch.supplierId);
                const days = daysUntilExpiry(batch.expiryDate);
                const statusLabel =
                  batch.status === 'QUARANTINED'
                    ? 'Quarantined'
                    : days < 0
                    ? `Expired (${Math.abs(days)}d ago)`
                    : days === 0
                    ? 'Expires Today'
                    : days <= 30
                    ? `Expiring (${days}d)`
                    : batch.quantity === 0
                    ? 'Depleted'
                    : 'Active';
                const statusColor =
                  batch.status === 'QUARANTINED' || days < 0
                    ? 'text-[#E85D75]'
                    : days <= 30
                    ? 'text-[#F2A93B]'
                    : batch.quantity === 0
                    ? 'text-[#8190A5]'
                    : 'text-[#16A779]';

                return (
                  <tr key={batch.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-[#243447] dark:text-white whitespace-nowrap">
                      {batch.batchNumber}
                      <div className="text-[10px] font-normal text-[#8190A5]">Rack {batch.locationRack}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#243447] dark:text-white">
                        {med?.name ?? 'Unknown'}
                      </div>
                      <div className="text-[11px] text-[#8190A5]">{sup?.name ?? '—'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#8190A5] whitespace-nowrap">
                      <div>Mfg: {formatDisplayDate(batch.manufactureDate)}</div>
                      <div>Pur: {formatDisplayDate(batch.purchaseDate || batch.receivedAt)}</div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                      <div className="text-[#243447] dark:text-slate-200">
                        {formatDisplayDate(batch.expiryDate)}
                      </div>
                      <div className={`text-[11px] font-bold ${statusColor}`}>
                        {days < 0 ? `-${Math.abs(days)}d` : `${days}d left`}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-right text-[#243447] dark:text-white whitespace-nowrap">
                      {batch.quantity} / {batch.initialQuantity}
                      {batch.reservedQuantity > 0 && (
                        <div className="text-[10px] font-normal text-[#0284C7]">
                          {batch.reservedQuantity} reserved
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right text-[#243447] dark:text-slate-200 whitespace-nowrap">
                      {formatCurrency(batch.purchasePrice, '₹')}
                    </td>
                    <td className={`py-3 px-4 font-semibold whitespace-nowrap ${statusColor}`}>
                      {statusLabel}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="mp-row-actions inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            trackBatchViewed(batch.id);
                            setHistoryBatch(batch);
                          }}
                          className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[var(--mp-primary)]"
                          title="View Batch History"
                        >
                          <History className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBatch(batch);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Edit Batch"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBatchQuarantine(batch.id)}
                          className="rounded-lg p-1.5 text-[#8190A5] hover:bg-amber-50 dark:hover:bg-amber-950/30"
                          title={batch.status === 'QUARANTINED' ? 'Restore' : 'Isolate / Quarantine'}
                        >
                          {batch.status === 'QUARANTINED' ? (
                            <RotateCcw className="h-3.5 w-3.5 text-[#16A779]" />
                          ) : (
                            <Flag className="h-3.5 w-3.5 text-[#F2A93B]" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Batch History Drawer */}
      {historyBatch && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[2px] animate-mp-backdrop-in"
          onClick={() => setHistoryBatch(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md h-full overflow-y-auto bg-white dark:bg-[#10243A] border-l border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 animate-mp-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="font-mono text-xs font-bold" style={{ color: 'var(--mp-primary)' }}>
                  Batch History
                </div>
                <h2 className="text-lg font-extrabold text-[#243447] dark:text-white">
                  {historyBatch.batchNumber}
                </h2>
                <p className="text-xs text-[#8190A5]">
                  {medicines.find((m) => m.id === historyBatch.medicineId)?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryBatch(null)}
                className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {batchTransactions.map((tx) => (
                <div key={tx.id} className="py-3 text-xs">
                  <div className="flex justify-between font-bold">
                    <span className="font-mono text-[#243447] dark:text-white">
                      {tx.referenceNo}
                    </span>
                    <span className={tx.type === 'INWARD' ? 'text-[#16A779]' : 'text-[#F2A93B]'}>
                      {tx.type === 'INWARD' ? '+' : '-'}
                      {tx.quantity} units
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#8190A5]">
                    {formatDisplayDate(tx.transactionDate)} · {tx.performedBy} ·{' '}
                    {formatCurrency(tx.totalValue, '₹')}
                  </div>
                </div>
              ))}
              {batchTransactions.length === 0 && (
                <div className="py-8 text-center text-xs text-[#8190A5]">
                  No movement transactions linked to this batch yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <BatchFormModal
        open={modalOpen}
        editingBatch={editingBatch}
        onClose={() => {
          setModalOpen(false);
          setEditingBatch(null);
        }}
      />
    </div>
  );
};
