import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpFromLine,
  GitCompareArrows,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { usePharmacy } from '../context/PharmacyContext';
import {
  daysUntilExpiry,
  formatCurrency,
  formatDisplayDate,
  getBatchAvailableToIssue,
  getFefoEligibleBatches,
  getMedicineStockSummary,
} from '../utils/inventoryLogic';

export const StockOutwardPage: React.FC = () => {
  const {
    medicines,
    batches,
    transactions,
    selectedMedicineId,
    recordStockOutward,
  } = usePharmacy();

  const [medSearch, setMedSearch] = useState('');
  const [medicineId, setMedicineId] = useState(selectedMedicineId || medicines[0]?.id || '');
  const [batchId, setBatchId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (selectedMedicineId) setMedicineId(selectedMedicineId);
  }, [selectedMedicineId]);

  const filteredMedicines = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter((m) =>
      `${m.code} ${m.name} ${m.genericName}`.toLowerCase().includes(q)
    );
  }, [medicines, medSearch]);

  const fefoEligibleBatches = useMemo(
    () => getFefoEligibleBatches(medicineId, batches),
    [medicineId, batches]
  );

  const blockedBatches = useMemo(
    () =>
      batches.filter(
        (b) =>
          b.medicineId === medicineId &&
          b.quantity > 0 &&
          (b.status === 'QUARANTINED' || daysUntilExpiry(b.expiryDate) < 0)
      ),
    [medicineId, batches]
  );

  useEffect(() => {
    if (fefoEligibleBatches.length > 0) {
      setBatchId(fefoEligibleBatches[0].id);
    } else {
      setBatchId('');
    }
    setError('');
  }, [medicineId, fefoEligibleBatches]);

  const selectedMed = medicines.find((m) => m.id === medicineId);
  const selectedBatch = batches.find((b) => b.id === batchId);
  const availableToIssue = selectedBatch ? getBatchAvailableToIssue(selectedBatch) : 0;
  const qtyNum = Number(quantity) || 0;
  const issueValue = selectedBatch ? qtyNum * selectedBatch.sellingPrice : 0;

  const medSummary = selectedMed ? getMedicineStockSummary(selectedMed, batches) : null;
  const postIssueUsableTotal = medSummary ? Math.max(0, medSummary.usableQuantity - qtyNum) : 0;
  const dropsBelowMin = Boolean(selectedMed && qtyNum > 0 && postIssueUsableTotal <= selectedMed.minStockLevel);

  const outwardHistory = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'OUTWARD')
        .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
        .slice(0, 12),
    [transactions]
  );

  const handleValidate = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedBatch) {
      setError('No FEFO-eligible batch is available for this medicine.');
      return;
    }
    if (qtyNum <= 0) {
      setError('Issue quantity must be greater than zero.');
      return;
    }
    if (qtyNum > availableToIssue) {
      setError(
        `Cannot issue ${qtyNum} units. Only ${availableToIssue} usable units available in batch ${selectedBatch.batchNumber} (${selectedBatch.reservedQuantity || 0} reserved). Negative stock is prohibited.`
      );
      return;
    }
    setConfirmOpen(true);
  };

  const executeOutward = () => {
    const res = recordStockOutward({
      medicineId,
      batchId,
      quantity: qtyNum,
      notes,
    });
    setConfirmOpen(false);
    if (!res.ok) {
      setError(res.error || 'Dispatch failed.');
    } else {
      setNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
          Stock Outward (FEFO Dispatch)
        </h1>
        <p className="text-xs text-[#8190A5]">
          First-Expiry-First-Out batch enforcement — reserved stock, expired lots, quarantined lots, and negative-stock dispatches are strictly protected
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleValidate}
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#243447] dark:text-white">
              Issue Stock Form
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mp-primary)]">
              <GitCompareArrows className="h-3.5 w-3.5" />
              FEFO Auto-Prioritized
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs font-medium text-[#E85D75]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Quick Filter Medicine
              </label>
              <input
                type="text"
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                placeholder="Type name or code..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Medicine *
              </label>
              <select
                value={medicineId}
                onChange={(e) => setMedicineId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              >
                {filteredMedicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.code}) · {m.strength}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Eligible Batch (Sorted by Earliest Expiry) *
            </label>
            {fefoEligibleBatches.length > 0 ? (
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              >
                {fefoEligibleBatches.map((b, idx) => {
                  const avail = getBatchAvailableToIssue(b);
                  return (
                    <option key={b.id} value={b.id}>
                      {idx === 0 ? '[FEFO #1] ' : ''}
                      {b.batchNumber} · Exp {b.expiryDate} ({daysUntilExpiry(b.expiryDate)}d left) · Usable: {avail}
                      {b.reservedQuantity > 0 ? ` (${b.reservedQuantity} reserved)` : ''}
                    </option>
                  );
                })}
              </select>
            ) : (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 px-3.5 py-2.5 text-xs font-semibold text-[#E85D75]">
                No eligible non-expired usable batches available for {selectedMed?.name}.
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Quantity to Issue *{' '}
                {selectedBatch && (
                  <span className="font-mono text-[#16A779]">
                    (Max Usable: {availableToIssue})
                  </span>
                )}
              </label>
              <input
                type="number"
                min="1"
                max={availableToIssue || 1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={!selectedBatch}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Dispatch Destination / Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., OPD Pharmacy Counter 2 / Ward 4"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
              />
            </div>
          </div>

          {dropsBelowMin && selectedMed && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-[#FFF1E8] dark:bg-amber-950/20 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#243447] dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 text-[#F2A93B] shrink-0 mt-0.5" />
              <span>
                <strong>Low Stock Warning:</strong> Issuing {qtyNum} units brings total usable stock for{' '}
                <strong>{selectedMed.name}</strong> down to{' '}
                <span className="font-mono font-bold">{postIssueUsableTotal}</span> units (below min level{' '}
                <span className="font-mono">{selectedMed.minStockLevel}</span>).
              </span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={!selectedBatch}
              className="inline-flex items-center gap-2 rounded-xl disabled:opacity-40 px-5 py-2.5 text-xs font-semibold text-white transition-colors"
              style={{ backgroundColor: 'var(--mp-primary)' }}
            >
              <ArrowUpFromLine className="h-4 w-4" />
              Review &amp; Issue Stock
            </button>
          </div>
        </form>

        {/* Live Dispatch Summary & Blocked Lots */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#243447] dark:text-white">
              Dispatch Summary
            </h2>
            <div className="mt-4 space-y-2.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Selected Batch</span>
                <span className="font-mono font-bold text-[#243447] dark:text-white">
                  {selectedBatch?.batchNumber ?? 'None'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Physical / Reserved Stock</span>
                <span className="font-mono tabular-nums text-[#8190A5]">
                  {selectedBatch?.quantity ?? 0} total · {selectedBatch?.reservedQuantity ?? 0} reserved
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Usable Before Issue</span>
                <span className="font-mono font-bold tabular-nums text-[#16A779]">
                  {availableToIssue} units
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Usable After Issue</span>
                <span className="font-mono font-bold tabular-nums text-[#243447] dark:text-slate-200">
                  {Math.max(0, availableToIssue - qtyNum)} units
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-2.5">
                <span className="font-semibold text-[#243447] dark:text-slate-200">
                  Dispatch Value (INR)
                </span>
                <span className="font-mono text-base font-extrabold tabular-nums text-[#243447] dark:text-white">
                  {formatCurrency(issueValue, '₹')}
                </span>
              </div>
            </div>
          </div>

          {blockedBatches.length > 0 && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#E85D75]">
                <Lock className="h-3.5 w-3.5" />
                Blocked Batches Excluded from Issue
              </div>
              {blockedBatches.map((b) => (
                <div
                  key={b.id}
                  className="flex justify-between text-[11px] font-mono text-[#E85D75]"
                >
                  <span>{b.batchNumber}</span>
                  <span>
                    {b.status === 'QUARANTINED' ? 'Quarantined' : `Expired ${b.expiryDate}`} (
                    {b.quantity} units)
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] p-3 flex items-start gap-2.5 text-xs text-[#243447] dark:text-slate-300">
            <ShieldCheck className="h-4 w-4 text-[#16A779] shrink-0 mt-0.5" />
            <span>
              FEFO validation guarantees expired, quarantined, and reserved units cannot be accidentally dispatched and prevents negative stock.
            </span>
          </div>
        </div>
      </div>

      {/* Outward History */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
        <h3 className="text-base font-bold text-[#243447] dark:text-white mb-4">
          Recent Stock Outward Ledger
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[#8190A5]">
                <th className="py-2.5 pr-3 font-semibold">Issue Ref</th>
                <th className="py-2.5 px-3 font-semibold">Medicine</th>
                <th className="py-2.5 px-3 font-semibold">Batch</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                <th className="py-2.5 pl-3 font-semibold text-right">Value (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {outwardHistory.map((tx) => {
                const med = medicines.find((m) => m.id === tx.medicineId);
                const bat = batches.find((b) => b.id === tx.batchId);
                return (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#243447] dark:text-white">
                      {tx.referenceNo}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#243447] dark:text-slate-200">
                      {med?.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#8190A5]">
                      {bat?.batchNumber ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#8190A5]">
                      {formatDisplayDate(tx.transactionDate)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold tabular-nums text-right text-[#F2A93B]">
                      -{tx.quantity}
                    </td>
                    <td className="py-2.5 pl-3 font-mono tabular-nums text-right text-[#243447] dark:text-white">
                      {formatCurrency(tx.totalValue, '₹')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm FEFO Stock Issue"
        description={`Issue ${qtyNum} units of ${selectedMed?.name ?? ''} from batch ${
          selectedBatch?.batchNumber ?? ''
        } (Exp: ${selectedBatch ? formatDisplayDate(selectedBatch.expiryDate) : ''}) worth ${formatCurrency(issueValue, '₹')}?`}
        confirmLabel="Issue Stock"
        tone="warning"
        onConfirm={executeOutward}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
