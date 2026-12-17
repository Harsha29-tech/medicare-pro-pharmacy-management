import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';
import { Batch } from '../../types/pharmacy';
import { addDaysToIsoDate, getTodayIsoDate } from '../../utils/inventoryLogic';

interface BatchFormModalProps {
  open: boolean;
  editingBatch?: Batch | null;
  onClose: () => void;
}

export const BatchFormModal: React.FC<BatchFormModalProps> = ({
  open,
  editingBatch,
  onClose,
}) => {
  const { medicines, suppliers, addBatch, updateBatch } = usePharmacy();

  const [medicineId, setMedicineId] = useState(medicines[0]?.id ?? '');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [batchNumber, setBatchNumber] = useState('');
  const [manufactureDate, setManufactureDate] = useState(addDaysToIsoDate(getTodayIsoDate(), -30));
  const [expiryDate, setExpiryDate] = useState(addDaysToIsoDate(getTodayIsoDate(), 365));
  const [purchaseDate, setPurchaseDate] = useState(getTodayIsoDate());
  const [quantity, setQuantity] = useState('100');
  const [reservedQuantity, setReservedQuantity] = useState('0');
  const [purchasePrice, setPurchasePrice] = useState('100');
  const [locationRack, setLocationRack] = useState('A1-02');
  const [closing, setClosing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClosing(false);
    setSaving(false);
    if (editingBatch) {
      setMedicineId(editingBatch.medicineId);
      setSupplierId(editingBatch.supplierId);
      setBatchNumber(editingBatch.batchNumber);
      setManufactureDate(editingBatch.manufactureDate);
      setExpiryDate(editingBatch.expiryDate);
      setPurchaseDate(editingBatch.purchaseDate || editingBatch.receivedAt.slice(0, 10));
      setQuantity(String(editingBatch.quantity));
      setReservedQuantity(String(editingBatch.reservedQuantity || 0));
      setPurchasePrice(String(editingBatch.purchasePrice));
      setLocationRack(editingBatch.locationRack);
    } else {
      const med = medicines[0];
      setMedicineId(med?.id ?? '');
      setSupplierId(suppliers[0]?.id ?? '');
      setBatchNumber(`LOT-${Math.floor(1000 + Math.random() * 8999)}`);
      setManufactureDate(addDaysToIsoDate(getTodayIsoDate(), -30));
      setExpiryDate(addDaysToIsoDate(getTodayIsoDate(), 365));
      setPurchaseDate(getTodayIsoDate());
      setQuantity('100');
      setReservedQuantity('0');
      setPurchasePrice(String(med ? Math.round(med.unitPrice * 0.72) : 100));
      setLocationRack('A1-02');
    }
  }, [open, editingBatch, medicines, suppliers]);

  if (!open && !closing) return null;

  const triggerClose = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 170);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || closing) return;
    const med = medicines.find((m) => m.id === medicineId);
    if (!med || !batchNumber.trim()) return;

    const qtyNum = Math.max(0, Number(quantity) || 0);
    const resNum = Math.min(qtyNum, Math.max(0, Number(reservedQuantity) || 0));
    const buyPrice = Math.max(1, Number(purchasePrice) || 1);

    setSaving(true);
    window.setTimeout(() => {
      if (editingBatch) {
        updateBatch(editingBatch.id, {
          medicineId,
          supplierId,
          batchNumber: batchNumber.trim().toUpperCase(),
          manufactureDate,
          expiryDate,
          purchaseDate,
          quantity: qtyNum,
          reservedQuantity: resNum,
          purchasePrice: buyPrice,
          locationRack: locationRack.trim() || 'A1-01',
        });
      } else {
        addBatch({
          medicineId,
          supplierId,
          batchNumber: batchNumber.trim().toUpperCase(),
          manufactureDate,
          expiryDate,
          purchaseDate,
          initialQuantity: qtyNum,
          quantity: qtyNum,
          reservedQuantity: resNum,
          purchasePrice: buyPrice,
          sellingPrice: med.unitPrice,
          locationRack: locationRack.trim() || 'A1-01',
          status: 'ACTIVE',
        });
      }
      setSaving(false);
      triggerClose();
    }, 240);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 ${
        closing ? 'animate-mp-backdrop-out' : 'animate-mp-backdrop-in'
      }`}
      onClick={triggerClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-6 shadow-2xl ${
          closing ? 'animate-mp-modal-out' : 'animate-mp-modal-in'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#243447] dark:text-white">
              {editingBatch ? `Edit Batch ${editingBatch.batchNumber}` : 'Add New Batch'}
            </h2>
            <p className="text-xs text-[#8190A5]">
              Batch lot dates, INR purchase price, reserved stock, and rack assignment
            </p>
          </div>
          <button
            type="button"
            onClick={triggerClose}
            className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Medicine
              </label>
              <select
                value={medicineId}
                onChange={(e) => setMedicineId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
              >
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Supplier
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Batch Number *
              </label>
              <input
                type="text"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Available Quantity
              </label>
              <input
                type="number"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Reserved Units
              </label>
              <input
                type="number"
                min="0"
                value={reservedQuantity}
                onChange={(e) => setReservedQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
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
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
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

          <div className="flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={triggerClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white transition-all disabled:opacity-75"
              style={{ backgroundColor: 'var(--mp-primary)' }}
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {saving ? 'Saving...' : editingBatch ? 'Save Batch' : 'Add Batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
