import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, CheckCircle2 } from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { usePharmacy } from '../context/PharmacyContext';
import {
  addDaysToIsoDate,
  formatCurrency,
  formatDisplayDate,
  getTodayIsoDate,
} from '../utils/inventoryLogic';

export const StockInwardPage: React.FC = () => {
  const {
    medicines,
    suppliers,
    transactions,
    selectedMedicineId,
    recordStockInward,
  } = usePharmacy();

  const [medSearch, setMedSearch] = useState('');
  const [medicineId, setMedicineId] = useState(selectedMedicineId || medicines[0]?.id || '');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [batchNumber, setBatchNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(getTodayIsoDate());
  const [invoiceNumber, setInvoiceNumber] = useState(`INV-${new Date().getFullYear()}-0482`);
  const [manufactureDate, setManufactureDate] = useState(addDaysToIsoDate(getTodayIsoDate(), -25));
  const [expiryDate, setExpiryDate] = useState(addDaysToIsoDate(getTodayIsoDate(), 365));
  const [quantity, setQuantity] = useState('100');
  const [purchasePrice, setPurchasePrice] = useState('95.00');
  const [sellingPrice, setSellingPrice] = useState('135.00');
  const [locationRack, setLocationRack] = useState('A1-02');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const selectedMed = medicines.find((m) => m.id === medicineId);
  const selectedSup = suppliers.find((s) => s.id === supplierId);

  useEffect(() => {
    if (selectedMedicineId) setMedicineId(selectedMedicineId);
  }, [selectedMedicineId]);

  useEffect(() => {
    if (selectedMed) {
      setPurchasePrice(String((selectedMed.unitPrice * 0.72).toFixed(2)));
      setSellingPrice(String(selectedMed.unitPrice.toFixed(2)));
      setBatchNumber(`${selectedMed.code.replace('MED-', 'LOT')}-${Math.floor(10 + Math.random() * 89)}`);
    }
  }, [medicineId]);

  const filteredMedicines = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter((m) =>
      `${m.code} ${m.name} ${m.genericName}`.toLowerCase().includes(q)
    );
  }, [medicines, medSearch]);

  const inwardHistory = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'INWARD')
        .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
        .slice(0, 12),
    [transactions]
  );

  const totalCost = (Number(quantity) || 0) * (Number(purchasePrice) || 0);

  const handleValidateAndConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!medicineId || !supplierId || !batchNumber.trim()) {
      setError('Select a medicine, supplier, and enter a valid batch number.');
      return;
    }
    if (Number(quantity) <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    if (expiryDate <= manufactureDate) {
      setError('Expiry date must be later than manufacture date.');
      return;
    }
    setConfirmOpen(true);
  };

  const executeInward = () => {
    const res = recordStockInward({
      medicineId,
      supplierId,
      batchNumber,
      manufactureDate,
      expiryDate,
      purchaseDate,
      invoiceNumber: invoiceNumber.trim() || undefined,
      quantity: Number(quantity),
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      locationRack,
      notes,
    });
    setConfirmOpen(false);
    if (!res.ok) {
      setError(res.error || 'Unable to record stock inward.');
    } else {
      setNotes('');
      setInvoiceNumber(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
          Stock Inward (Goods Receipt)
        </h1>
        <p className="text-xs text-[#8190A5]">
          Receive supplier shipments into new or existing batches with invoice reference, INR cost, and expiry traceability
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleValidateAndConfirm}
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#243447] dark:text-white">
            Receive Stock Entry
          </h2>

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
                placeholder="Type medicine name or code..."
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Supplier *
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              >
                {suppliers
                  .filter((s) => s.active)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Batch Number *
              </label>
              <input
                type="text"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Invoice Number *
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                required
                placeholder="INV-2026-0001"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Purchase Date
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Manufacture Date
              </label>
              <input
                type="date"
                value={manufactureDate}
                onChange={(e) => setManufactureDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Expiry Date *
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Rack Location
              </label>
              <input
                type="text"
                value={locationRack}
                onChange={(e) => setLocationRack(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Quantity Received *
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Purchase Cost / Unit (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                MRP / Selling Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Inspection &amp; Cold-Chain Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional cold-chain verification or GST e-way bill notes..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white transition-colors"
              style={{ backgroundColor: 'var(--mp-primary)' }}
            >
              <ArrowDownToLine className="h-4 w-4" />
              Review &amp; Receive Stock
            </button>
          </div>
        </form>

        {/* Transaction Summary Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[#243447] dark:text-white">
              Goods Receipt Summary
            </h2>
            <p className="text-xs text-[#8190A5] mt-0.5">Live batch preview prior to confirmation</p>

            <div className="mt-5 space-y-3 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Medicine</span>
                <span className="font-bold text-[#243447] dark:text-white">
                  {selectedMed?.name ?? '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Supplier</span>
                <span className="font-semibold text-[#243447] dark:text-slate-200">
                  {selectedSup?.name ?? '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Batch Number</span>
                <span className="font-mono font-semibold text-[var(--mp-primary)]">
                  {batchNumber.toUpperCase() || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Invoice &amp; Purchase Date</span>
                <span className="font-mono text-[#243447] dark:text-slate-200">
                  {invoiceNumber || '—'} · {formatDisplayDate(purchaseDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Expiry Date</span>
                <span className="font-mono text-[#243447] dark:text-slate-200">
                  {formatDisplayDate(expiryDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8190A5]">Units Incoming</span>
                <span className="font-mono font-bold tabular-nums text-[#16A779]">
                  +{Number(quantity) || 0}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
                <span className="font-semibold text-[#243447] dark:text-slate-200">
                  Total Receipt Value (INR)
                </span>
                <span className="font-mono text-base font-extrabold tabular-nums text-[#243447] dark:text-white">
                  {formatCurrency(totalCost, '₹')}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-[var(--mp-soft)]/50 dark:bg-[#0B1523] p-3.5 flex items-start gap-2.5 text-xs text-[#243447] dark:text-slate-300">
            <CheckCircle2 className="h-4 w-4 text-[#16A779] shrink-0 mt-0.5" />
            <span>
              Receiving stock creates or increments the lot record, saves the supplier invoice number, updates INR valuation, and writes an audit entry.
            </span>
          </div>
        </div>
      </div>

      {/* Recent Inward Transactions */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
        <h3 className="text-base font-bold text-[#243447] dark:text-white mb-4">
          Recent Stock Inward Ledger
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[#8190A5]">
                <th className="py-2.5 pr-3 font-semibold">GRN Ref</th>
                <th className="py-2.5 px-3 font-semibold">Invoice No.</th>
                <th className="py-2.5 px-3 font-semibold">Medicine</th>
                <th className="py-2.5 px-3 font-semibold">Supplier</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                <th className="py-2.5 pl-3 font-semibold text-right">Total Cost (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {inwardHistory.map((tx) => {
                const med = medicines.find((m) => m.id === tx.medicineId);
                const sup = suppliers.find((s) => s.id === tx.supplierId);
                return (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#243447] dark:text-white">
                      {tx.referenceNo}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--mp-primary)]">
                      {tx.invoiceNumber || '—'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#243447] dark:text-slate-200">
                      {med?.name}
                    </td>
                    <td className="py-2.5 px-3 text-[#8190A5]">{sup?.name ?? '—'}</td>
                    <td className="py-2.5 px-3 font-mono text-[#8190A5]">
                      {formatDisplayDate(tx.transactionDate)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold tabular-nums text-right text-[#16A779]">
                      +{tx.quantity}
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
        title="Confirm Stock Inward Receipt"
        description={`Add ${quantity} units of ${selectedMed?.name ?? ''} to batch ${batchNumber.toUpperCase()} (Invoice: ${invoiceNumber}, Exp: ${formatDisplayDate(
          expiryDate
        )}) for ${formatCurrency(totalCost, '₹')}?`}
        confirmLabel="Confirm Receipt"
        onConfirm={executeInward}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
