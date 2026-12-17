import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Edit2,
  Eye,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { SmartEmptyState } from '../components/common/SmartEmptyState';
import { SupplierFormModal } from '../components/modals/SupplierFormModal';
import { usePharmacy } from '../context/PharmacyContext';
import { Supplier } from '../types/pharmacy';
import { formatCurrency, formatDisplayDate } from '../utils/inventoryLogic';

export const SupplierNetworkPage: React.FC = () => {
  const {
    suppliers,
    batches,
    medicines,
    transactions,
    purchaseOrders,
    routeFilterHint,
    deleteSupplier,
    navigate,
  } = usePharmacy();

  const [search, setSearch] = useState(routeFilterHint ?? '');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [drawerSupplierId, setDrawerSupplierId] = useState<string | null>(null);

  useEffect(() => {
    if (routeFilterHint) setSearch(routeFilterHint);
  }, [routeFilterHint]);

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers
      .filter((s) => {
        if (statusFilter === 'ACTIVE' && !s.active) return false;
        if (statusFilter === 'INACTIVE' && s.active) return false;
        if (!q) return true;
        return `${s.code} ${s.name} ${s.companyName} ${s.contactPerson} ${s.city} ${s.address}`
          .toLowerCase()
          .includes(q);
      })
      .map((sup) => {
        const supBatches = batches.filter((b) => b.supplierId === sup.id);
        const suppliedMeds = Array.from(
          new Set(
            supBatches
              .map((b) => medicines.find((m) => m.id === b.medicineId))
              .filter((m): m is NonNullable<typeof m> => Boolean(m))
          )
        );
        const totalSuppliedQty = supBatches.reduce((sum, b) => sum + b.initialQuantity, 0);
        const inwardTxs = transactions.filter(
          (t) => t.type === 'INWARD' && t.supplierId === sup.id
        );
        const purchaseCount = inwardTxs.length;
        const purchaseValue = inwardTxs.reduce((sum, t) => sum + t.totalValue, 0);
        const supPOs = purchaseOrders.filter((p) => p.supplierId === sup.id);

        return {
          sup,
          supBatches,
          suppliedMeds,
          totalSuppliedQty,
          inwardTxs,
          purchaseCount,
          purchaseValue,
          supPOs,
        };
      });
  }, [suppliers, batches, medicines, transactions, purchaseOrders, search, statusFilter]);

  const drawerEntry = useMemo(
    () => enriched.find((e) => e.sup.id === drawerSupplierId) ?? null,
    [enriched, drawerSupplierId]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Supplier Network
          </h1>
          <p className="text-xs text-[#8190A5]">
            Verified pharmaceutical distributors, company registrations, supplied SKUs, and INR procurement volume
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingSupplier(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
          style={{ backgroundColor: 'var(--mp-primary)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Supplier
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers by company, code, contact, or city..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#F7F9FC] dark:bg-[#0B1523] p-1">
          {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-white dark:bg-[#10243A] text-[#243447] dark:text-white shadow-sm'
                  : 'text-[#8190A5]'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Inactive'}
            </button>
          ))}
        </div>
      </div>

      {enriched.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {enriched.map(({ sup, suppliedMeds, totalSuppliedQty, purchaseCount, purchaseValue }) => (
            <div
              key={sup.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mp-soft)] dark:bg-[#0B1523] text-[var(--mp-primary)]">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-semibold text-[var(--mp-primary)] truncate">
                        {sup.code} · {sup.licenseNumber}
                      </div>
                      <h3 className="text-sm font-bold text-[#243447] dark:text-white truncate">
                        {sup.name}
                      </h3>
                      <p className="text-[11px] text-[#8190A5] truncate">{sup.companyName}</p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold shrink-0 ${
                      sup.active ? 'text-[#16A779]' : 'text-[#8190A5]'
                    }`}
                  >
                    {sup.active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#8190A5]">
                  <div className="font-medium text-[#243447] dark:text-slate-200">
                    Contact: {sup.contactPerson} · {sup.paymentTerms} ({sup.leadTimeDays}d lead)
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{sup.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span>{sup.phone}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">
                      {sup.address ? `${sup.address}, ${sup.city}` : sup.city}
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="text-[11px] font-semibold text-[#8190A5] mb-1">
                    Medicines Supplied ({suppliedMeds.length})
                  </div>
                  <p className="text-xs text-[#243447] dark:text-slate-300 line-clamp-2">
                    {suppliedMeds.length > 0
                      ? suppliedMeds.map((m) => m.name).join(', ')
                      : 'No batches supplied yet'}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between gap-2">
                <div className="text-[11px] text-[#8190A5]">
                  <span className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                    {totalSuppliedQty.toLocaleString('en-IN')} units
                  </span>{' '}
                  · {purchaseCount} GRN ·{' '}
                  <span className="font-mono font-semibold tabular-nums text-[var(--mp-primary)]">
                    {formatCurrency(purchaseValue, '₹')}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDrawerSupplierId(sup.id)}
                    className="rounded-lg p-1.5 text-[#8190A5] hover:bg-[var(--mp-soft)] hover:text-[var(--mp-primary)]"
                    title="View Supplier Details"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSupplier(sup);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Edit Supplier"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(sup)}
                    className="rounded-lg p-1.5 text-[#8190A5] hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-[#E85D75]"
                    title="Delete Supplier"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <SmartEmptyState
          title="No matching suppliers found"
          description="Adjust your search keywords or onboard a new verified distributor."
          actionLabel="Add Supplier"
          onAction={() => {
            setEditingSupplier(null);
            setModalOpen(true);
          }}
        />
      )}

      {/* Supplier Detail Slide-over Drawer */}
      {drawerEntry && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl h-full overflow-y-auto bg-white dark:bg-[#10243A] border-l border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="font-mono text-xs font-semibold text-[var(--mp-primary)]">
                  {drawerEntry.sup.code} · {drawerEntry.sup.licenseNumber}
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-[#243447] dark:text-white">
                  {drawerEntry.sup.name}
                </h2>
                <p className="text-xs text-[#8190A5]">{drawerEntry.sup.companyName}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerSupplierId(null)}
                className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#E6F7F3] dark:bg-[#0B1523] p-3.5">
                <div className="text-[11px] font-semibold text-[#087F78]">Total Supplied</div>
                <div className="mt-1 font-mono text-lg font-extrabold tabular-nums text-[#243447] dark:text-white">
                  {drawerEntry.totalSuppliedQty.toLocaleString('en-IN')} units
                </div>
              </div>
              <div className="rounded-xl bg-[#EAF4FF] dark:bg-[#0B1523] p-3.5">
                <div className="text-[11px] font-semibold text-[#0284C7]">Total Procurement</div>
                <div className="mt-1 font-mono text-lg font-extrabold tabular-nums text-[#243447] dark:text-white">
                  {formatCurrency(drawerEntry.purchaseValue, '₹')}
                </div>
              </div>
              <div className="rounded-xl bg-[#F0EDFF] dark:bg-[#0B1523] p-3.5">
                <div className="text-[11px] font-semibold text-[#6D28D9]">Lead Time &amp; Terms</div>
                <div className="mt-1 font-mono text-base font-extrabold text-[#243447] dark:text-white">
                  {drawerEntry.sup.leadTimeDays}d · {drawerEntry.sup.paymentTerms}
                </div>
              </div>
            </div>

            {/* Address & Contact */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1.5">
              <div className="font-bold text-[#243447] dark:text-white">
                Contact &amp; Registered Address
              </div>
              <div className="text-[#8190A5]">
                Representative: <span className="text-[#243447] dark:text-slate-200 font-semibold">{drawerEntry.sup.contactPerson}</span> ({drawerEntry.sup.phone})
              </div>
              <div className="text-[#8190A5]">Email: {drawerEntry.sup.email}</div>
              <div className="text-[#8190A5]">
                Address: {drawerEntry.sup.address}, {drawerEntry.sup.city}
              </div>
            </div>

            {/* Medicines Supplied */}
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <PackageCheck className="h-4 w-4 text-[var(--mp-primary)]" />
                <h3 className="text-sm font-bold text-[#243447] dark:text-white">
                  Supplied Medicines ({drawerEntry.suppliedMeds.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {drawerEntry.suppliedMeds.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setDrawerSupplierId(null);
                      navigate('medicine-explorer', { medicineId: m.id });
                    }}
                    className="text-left rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:border-[var(--mp-primary)] transition-colors"
                  >
                    <div className="font-mono text-[11px] font-semibold text-[var(--mp-primary)]">
                      {m.code} · {m.category}
                    </div>
                    <div className="text-xs font-bold text-[#243447] dark:text-white mt-0.5">
                      {m.name} ({m.strength})
                    </div>
                  </button>
                ))}
                {drawerEntry.suppliedMeds.length === 0 && (
                  <p className="text-xs text-[#8190A5]">No medicines received from this supplier yet.</p>
                )}
              </div>
            </div>

            {/* Purchase Orders & Inward History */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[var(--mp-primary)]" />
                  <h3 className="text-sm font-bold text-[#243447] dark:text-white">
                    Purchase History ({drawerEntry.supPOs.length} POs · {drawerEntry.inwardTxs.length} GRNs)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerSupplierId(null);
                    navigate('purchase-management');
                  }}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  Open Purchase Desk
                </button>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50/70 dark:bg-[#0B1523]/60 border-b border-slate-200 dark:border-slate-800 text-[#8190A5]">
                      <th className="py-2 px-3">Ref</th>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Status / Type</th>
                      <th className="py-2 px-3 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {drawerEntry.inwardTxs.slice(0, 6).map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2 px-3 font-mono font-semibold text-[#243447] dark:text-white">
                          {tx.referenceNo}
                        </td>
                        <td className="py-2 px-3 font-mono text-[#8190A5]">
                          {formatDisplayDate(tx.transactionDate)}
                        </td>
                        <td className="py-2 px-3 text-[#16A779] font-semibold">
                          GRN (+{tx.quantity} units)
                        </td>
                        <td className="py-2 px-3 font-mono font-bold tabular-nums text-right text-[#243447] dark:text-white">
                          {formatCurrency(tx.totalValue, '₹')}
                        </td>
                      </tr>
                    ))}
                    {drawerEntry.inwardTxs.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[#8190A5]">
                          No purchase receipts logged yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      <SupplierFormModal
        open={modalOpen}
        editingSupplier={editingSupplier}
        onClose={() => {
          setModalOpen(false);
          setEditingSupplier(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Supplier?"
        description={`Remove ${deleteTarget?.name ?? ''} from the supplier network? Suppliers with active batch inventory cannot be removed (safe-delete enforced).`}
        confirmLabel="Remove Supplier"
        tone="danger"
        onConfirm={() => {
          if (deleteTarget) deleteSupplier(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
