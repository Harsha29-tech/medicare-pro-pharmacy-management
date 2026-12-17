import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';
import { Supplier } from '../../types/pharmacy';

interface SupplierFormModalProps {
  open: boolean;
  editingSupplier?: Supplier | null;
  onClose: () => void;
}

export const SupplierFormModal: React.FC<SupplierFormModalProps> = ({
  open,
  editingSupplier,
  onClose,
}) => {
  const { addSupplier, updateSupplier, suppliers } = usePharmacy();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [leadTimeDays, setLeadTimeDays] = useState('3');
  const [active, setActive] = useState(true);
  const [closing, setClosing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClosing(false);
    setSaving(false);
    if (editingSupplier) {
      setCode(editingSupplier.code);
      setName(editingSupplier.name);
      setCompanyName(editingSupplier.companyName || editingSupplier.name);
      setContactPerson(editingSupplier.contactPerson);
      setEmail(editingSupplier.email);
      setPhone(editingSupplier.phone);
      setAddress(editingSupplier.address || '');
      setCity(editingSupplier.city);
      setLicenseNumber(editingSupplier.licenseNumber);
      setPaymentTerms(editingSupplier.paymentTerms);
      setLeadTimeDays(String(editingSupplier.leadTimeDays));
      setActive(editingSupplier.active);
    } else {
      setCode(`SUP-${101 + suppliers.length}`);
      setName('');
      setCompanyName('');
      setContactPerson('');
      setEmail('');
      setPhone('+91 ');
      setAddress('');
      setCity('');
      setLicenseNumber('DL-MH-2026-');
      setPaymentTerms('Net 30');
      setLeadTimeDays('3');
      setActive(true);
    }
  }, [open, editingSupplier, suppliers.length]);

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
    const trimmedName = name.trim();
    const payload = {
      code: code.trim().toUpperCase(),
      name: trimmedName,
      companyName: companyName.trim() || `${trimmedName} Pvt. Ltd.`,
      contactPerson: contactPerson.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim() || `${city.trim()} Pharma Distribution Zone`,
      city: city.trim(),
      licenseNumber: licenseNumber.trim() || 'DL-PENDING',
      paymentTerms,
      leadTimeDays: Math.max(1, Number(leadTimeDays) || 3),
      active,
    };

    setSaving(true);
    window.setTimeout(() => {
      if (editingSupplier) {
        updateSupplier(editingSupplier.id, payload);
      } else {
        addSupplier(payload);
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
              {editingSupplier ? 'Edit Supplier Profile' : 'Add Pharmaceutical Supplier'}
            </h2>
            <p className="text-xs text-[#8190A5]">
              Distributor company name, address, drug license, and procurement lead time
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Supplier Code *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Display Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Apollo MedSupply"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Registered Company Name *
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g., Apollo MedSupply Healthcare Pvt. Ltd."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Primary Contact *
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Phone Number *
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                City / Hub *
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Mumbai, Maharashtra"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Warehouse / Registered Address *
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., Plot 42, MIDC Pharma Park, Andheri East"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Drug License No.
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Payment Terms
              </label>
              <select
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              >
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 45">Net 45</option>
                <option value="Net 60">Net 60</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
                Lead Time (Days)
              </label>
              <input
                type="number"
                min="1"
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-sm text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[var(--mp-primary)] focus:ring-[var(--mp-primary)]"
            />
            <span className="text-xs font-semibold text-[#243447] dark:text-slate-200">
              Active Supplier Account
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={triggerClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-[#243447] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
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
              {saving ? 'Saving...' : editingSupplier ? 'Save Changes' : 'Add Supplier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
