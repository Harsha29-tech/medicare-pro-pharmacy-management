import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';
import { DosageForm, Medicine, MedicineCategory } from '../../types/pharmacy';

const CATEGORIES: MedicineCategory[] = [
  'Antibiotics',
  'Cardiovascular',
  'Analgesics',
  'Antidiabetics',
  'Respiratory',
  'Gastrointestinal',
  'Vitamins & Supplements',
  'Dermatologicals',
];

const DOSAGE_FORMS: DosageForm[] = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Inhaler',
  'Ointment',
  'Drops',
];

interface MedicineFormModalProps {
  open: boolean;
  editingMedicine?: Medicine | null;
  onClose: () => void;
}

export const MedicineFormModal: React.FC<MedicineFormModalProps> = ({
  open,
  editingMedicine,
  onClose,
}) => {
  const { addMedicine, updateMedicine, medicines } = usePharmacy();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [category, setCategory] = useState<MedicineCategory>('Antibiotics');
  const [manufacturer, setManufacturer] = useState('');
  const [dosageForm, setDosageForm] = useState<DosageForm>('Tablet');
  const [strength, setStrength] = useState('');
  const [description, setDescription] = useState('');
  const [unitPrice, setUnitPrice] = useState('150.00');
  const [minStockLevel, setMinStockLevel] = useState('80');
  const [targetStockLevel, setTargetStockLevel] = useState('250');
  const [storageCondition, setStorageCondition] = useState('Room Temp (15–25°C)');
  const [requiresPrescription, setRequiresPrescription] = useState(true);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClosing(false);
    setSaving(false);
    setError('');
    if (editingMedicine) {
      setCode(editingMedicine.code);
      setName(editingMedicine.name);
      setGenericName(editingMedicine.genericName);
      setCategory(editingMedicine.category);
      setManufacturer(editingMedicine.manufacturer);
      setDosageForm(editingMedicine.dosageForm);
      setStrength(editingMedicine.strength);
      setDescription(editingMedicine.description || '');
      setUnitPrice(String(editingMedicine.unitPrice));
      setMinStockLevel(String(editingMedicine.minStockLevel));
      setTargetStockLevel(String(editingMedicine.targetStockLevel));
      setStorageCondition(editingMedicine.storageCondition);
      setRequiresPrescription(editingMedicine.requiresPrescription);
    } else {
      const nextNum = String(medicines.length + 1).padStart(3, '0');
      setCode(`MED-${nextNum}`);
      setName('');
      setGenericName('');
      setCategory('Antibiotics');
      setManufacturer('');
      setDosageForm('Tablet');
      setStrength('');
      setDescription('');
      setUnitPrice('150.00');
      setMinStockLevel('80');
      setTargetStockLevel('250');
      setStorageCondition('Room Temp (15–25°C)');
      setRequiresPrescription(true);
    }
  }, [open, editingMedicine, medicines.length]);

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
    if (!code.trim() || !name.trim() || !genericName.trim() || !manufacturer.trim()) {
      setError('Please complete all required medicine identification fields.');
      return;
    }
    const price = Number(unitPrice);
    const minStock = Number(minStockLevel);
    const targetStock = Number(targetStockLevel);

    if (Number.isNaN(price) || price <= 0) {
      setError('Unit price (₹) must be greater than zero.');
      return;
    }
    if (Number.isNaN(minStock) || minStock < 0 || Number.isNaN(targetStock) || targetStock < minStock) {
      setError('Target stock must be greater than or equal to minimum stock.');
      return;
    }

    const payload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      genericName: genericName.trim(),
      category,
      manufacturer: manufacturer.trim(),
      dosageForm,
      strength: strength.trim() || 'Standard',
      description:
        description.trim() ||
        `${name.trim()} (${genericName.trim()}) pharmaceutical formulation.`,
      unitPrice: Number(price.toFixed(2)),
      minStockLevel: Math.round(minStock),
      targetStockLevel: Math.round(targetStock),
      storageCondition: storageCondition.trim() || 'Room Temp (15–25°C)',
      requiresPrescription,
    };

    setSaving(true);
    window.setTimeout(() => {
      if (editingMedicine) {
        updateMedicine(editingMedicine.id, payload);
      } else {
        addMedicine(payload);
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
        className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-6 shadow-2xl ${
          closing ? 'animate-mp-modal-out' : 'animate-mp-modal-in'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#243447] dark:text-white">
              {editingMedicine ? 'Edit Medicine Record' : 'Register New Medicine'}
            </h2>
            <p className="text-xs text-[#8190A5]">
              Catalogue metadata, INR unit pricing, and minimum stock thresholds
            </p>
          </div>
          <button
            type="button"
            onClick={triggerClose}
            className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-[#E85D75]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Medicine Code *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="MED-013"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-sm text-[#243447] dark:text-white"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Brand / Medicine Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Azithral 500"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Generic Name *
              </label>
              <input
                type="text"
                value={genericName}
                onChange={(e) => setGenericName(e.target.value)}
                placeholder="e.g., Azithromycin Dihydrate"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Manufacturer *
              </label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="e.g., Alembic Pharma"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MedicineCategory)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Dosage Form
              </label>
              <select
                value={dosageForm}
                onChange={(e) => setDosageForm(e.target.value as DosageForm)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white"
              >
                {DOSAGE_FORMS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Strength
              </label>
              <input
                type="text"
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder="e.g., 500 mg"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Therapeutic class and packaging notes..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Unit Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-sm text-[#243447] dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Min Stock Level
              </label>
              <input
                type="number"
                min="0"
                value={minStockLevel}
                onChange={(e) => setMinStockLevel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-sm text-[#243447] dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Target Stock Level
              </label>
              <input
                type="number"
                min="1"
                value={targetStockLevel}
                onChange={(e) => setTargetStockLevel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-sm text-[#243447] dark:text-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Storage Condition
              </label>
              <input
                type="text"
                value={storageCondition}
                onChange={(e) => setStorageCondition(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white"
              />
            </div>
            <label className="flex items-center gap-2.5 pt-5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={requiresPrescription}
                onChange={(e) => setRequiresPrescription(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0F9D91] focus:ring-[#0F9D91]"
              />
              <span className="text-xs font-semibold text-[#243447] dark:text-slate-200">
                Requires Prescription (Rx Controlled)
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={triggerClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-[#243447] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold text-white transition-all disabled:opacity-75"
              style={{ backgroundColor: 'var(--mp-primary)' }}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : editingMedicine ? 'Save Changes' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
