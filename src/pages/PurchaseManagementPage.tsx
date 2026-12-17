import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  Plus,
  Printer,
  Send,
  X,
} from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import { PurchaseOrder, PurchaseOrderStatus } from '../types/pharmacy';
import {
  addDaysToIsoDate,
  formatCurrency,
  formatDisplayDate,
  getTodayIsoDate,
} from '../utils/inventoryLogic';

export const PurchaseManagementPage: React.FC = () => {
  const {
    purchaseOrders,
    suppliers,
    medicines,
    settings,
    createPurchaseOrder,
    updatePurchaseOrderStatus,
    receivePurchaseOrder,
    cancelPurchaseOrder,
  } = usePharmacy();

  const [statusFilter, setStatusFilter] = useState<'ALL' | PurchaseOrderStatus>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [medicineId, setMedicineId] = useState(medicines[0]?.id ?? '');
  const [qty, setQty] = useState('120');
  const [expectedDate, setExpectedDate] = useState(addDaysToIsoDate(getTodayIsoDate(), 4));
  const [initialStatus, setInitialStatus] = useState<PurchaseOrderStatus>('PENDING');
  const [notes, setNotes] = useState('');
  const [detailPo, setDetailPo] = useState<PurchaseOrder | null>(null);

  const filteredPOs = useMemo(
    () =>
      statusFilter === 'ALL'
        ? purchaseOrders
        : purchaseOrders.filter((p) => p.status === statusFilter),
    [purchaseOrders, statusFilter]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const med = medicines.find((m) => m.id === medicineId);
    if (!med || !supplierId) return;
    createPurchaseOrder({
      supplierId,
      expectedDate,
      status: initialStatus,
      items: [
        {
          medicineId,
          quantity: Math.max(1, Number(qty) || 1),
          unitCost: Number((med.unitPrice * 0.72).toFixed(2)),
        },
      ],
      notes: notes.trim() || undefined,
    });
    setNotes('');
    setShowForm(false);
  };

  const statusTone = (status: PurchaseOrderStatus) => {
    switch (status) {
      case 'RECEIVED':
        return 'bg-[#E6F7F3] text-[#16A779] dark:bg-emerald-950/40';
      case 'APPROVED':
        return 'bg-[#EAF4FF] text-[#0284C7] dark:bg-sky-950/40';
      case 'PENDING':
        return 'bg-[#FFF1E8] text-[#F2A93B] dark:bg-amber-950/40';
      case 'DRAFT':
        return 'bg-slate-100 text-[#8190A5] dark:bg-slate-800';
      case 'CANCELLED':
        return 'bg-rose-50 text-[#E85D75] dark:bg-rose-950/40';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Purchase Management
          </h1>
          <p className="text-xs text-[#8190A5]">
            5-stage supplier purchase workflow (Draft → Pending → Approved → Received / Cancelled) with printable summaries
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
          style={{ backgroundColor: 'var(--mp-primary)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          New Purchase Order
        </button>
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 p-1 w-fit no-print">
        {(['ALL', 'DRAFT', 'PENDING', 'APPROVED', 'RECEIVED', 'CANCELLED'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === st
                ? 'text-white shadow-sm'
                : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
            }`}
            style={statusFilter === st ? { backgroundColor: 'var(--mp-primary)' } : undefined}
          >
            {st === 'ALL' ? `All (${purchaseOrders.length})` : st}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 no-print"
        >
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
              Order Quantity
            </label>
            <input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
              Expected Delivery
            </label>
            <input
              type="date"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
              Initial Stage
            </label>
            <select
              value={initialStatus}
              onChange={(e) => setInitialStatus(e.target.value as PurchaseOrderStatus)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            >
              <option value="DRAFT">Draft</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--mp-primary)' }}
            >
              Create PO
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1523]/60 text-[#8190A5]">
                <th className="py-3 px-4 font-semibold">PO Number</th>
                <th className="py-3 px-4 font-semibold">Supplier</th>
                <th className="py-3 px-4 font-semibold">Line Items</th>
                <th className="py-3 px-4 font-semibold">Order / Expected</th>
                <th className="py-3 px-4 font-semibold text-right">Total Value (₹)</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPOs.map((po) => {
                const sup = suppliers.find((s) => s.id === po.supplierId);
                const total = po.items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);

                return (
                  <tr key={po.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-[#243447] dark:text-white whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailPo(po)}
                        className="hover:underline text-[var(--mp-primary)]"
                      >
                        {po.poNumber}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-[#243447] dark:text-slate-200">
                      <div className="font-semibold">{sup?.name ?? 'Unknown'}</div>
                      <div className="text-[10px] text-[#8190A5]">{sup?.companyName}</div>
                    </td>
                    <td className="py-3 px-4">
                      {po.items.map((item, idx) => {
                        const med = medicines.find((m) => m.id === item.medicineId);
                        return (
                          <div key={idx} className="text-[11px] text-[#243447] dark:text-slate-300">
                            {med?.name} ·{' '}
                            <span className="font-mono font-semibold">{item.quantity} units</span>
                          </div>
                        );
                      })}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#8190A5] whitespace-nowrap">
                      {formatDisplayDate(po.orderDate)} → {formatDisplayDate(po.expectedDate)}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-right text-[#243447] dark:text-white whitespace-nowrap">
                      {formatCurrency(total, '₹')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-bold ${statusTone(
                          po.status
                        )}`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailPo(po)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-[#243447] dark:text-slate-200 hover:border-[var(--mp-primary)]"
                          title="View & Print Summary"
                        >
                          <Eye className="h-3 w-3" />
                          Details
                        </button>

                        {po.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => updatePurchaseOrderStatus(po.id, 'PENDING')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#F2A93B] hover:bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <Send className="h-3 w-3" />
                            Submit
                          </button>
                        )}

                        {po.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => updatePurchaseOrderStatus(po.id, 'APPROVED')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0284C7] hover:bg-sky-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Approve
                          </button>
                        )}

                        {(po.status === 'APPROVED' || po.status === 'PENDING') && (
                          <button
                            type="button"
                            onClick={() => receivePurchaseOrder(po.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#16A779] hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <Check className="h-3 w-3" />
                            Receive Stock
                          </button>
                        )}

                        {(po.status === 'DRAFT' || po.status === 'PENDING' || po.status === 'APPROVED') && (
                          <button
                            type="button"
                            onClick={() => cancelPurchaseOrder(po.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-[#8190A5] hover:text-[#E85D75]"
                          >
                            <X className="h-3 w-3" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PO Details & Printable Purchase Summary Modal */}
      {detailPo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-6 shadow-2xl space-y-5">
            {(() => {
              const sup = suppliers.find((s) => s.id === detailPo.supplierId);
              const grandTotal = detailPo.items.reduce(
                (sum, i) => sum + i.quantity * i.unitCost,
                0
              );
              return (
                <>
                  <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mp-primary)]">
                        {settings.pharmacyName} · Purchase Order Summary
                      </div>
                      <h2 className="mt-1 font-mono text-xl font-extrabold text-[#243447] dark:text-white">
                        {detailPo.poNumber}
                      </h2>
                      <p className="text-xs text-[#8190A5]">
                        Ordered {formatDisplayDate(detailPo.orderDate)} · Expected{' '}
                        {formatDisplayDate(detailPo.expectedDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 no-print">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:border-[var(--mp-primary)]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print Summary
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailPo(null)}
                        className="rounded-lg p-1.5 text-[#8190A5] hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#F7F9FC] dark:bg-[#0B1523] p-4 text-xs">
                    <div>
                      <div className="font-bold text-[#8190A5] uppercase text-[10px]">
                        Supplier Details
                      </div>
                      <div className="mt-1 font-bold text-[#243447] dark:text-white">
                        {sup?.companyName || sup?.name}
                      </div>
                      <div className="text-[#8190A5]">{sup?.address}, {sup?.city}</div>
                      <div className="text-[#8190A5]">
                        {sup?.contactPerson} · {sup?.phone}
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <div className="font-bold text-[#8190A5] uppercase text-[10px]">
                        Order Status
                      </div>
                      <span
                        className={`mt-1 inline-block rounded-lg px-2.5 py-0.5 text-xs font-bold ${statusTone(
                          detailPo.status
                        )}`}
                      >
                        {detailPo.status}
                      </span>
                      <div className="mt-1 text-[#8190A5]">
                        Terms: {sup?.paymentTerms ?? 'Net 30'} · DL: {sup?.licenseNumber}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50/70 dark:bg-[#0B1523]/60 border-b border-slate-200 dark:border-slate-800 text-[#8190A5]">
                          <th className="py-2.5 px-3">Medicine</th>
                          <th className="py-2.5 px-3 text-right">Qty</th>
                          <th className="py-2.5 px-3 text-right">Unit Cost (₹)</th>
                          <th className="py-2.5 px-3 text-right">Line Total (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {detailPo.items.map((it, idx) => {
                          const med = medicines.find((m) => m.id === it.medicineId);
                          return (
                            <tr key={idx}>
                              <td className="py-2.5 px-3 font-semibold text-[#243447] dark:text-white">
                                {med?.name} ({med?.strength})
                                <div className="font-mono text-[10px] text-[#8190A5]">
                                  {med?.code}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                                {it.quantity}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                                {formatCurrency(it.unitCost, '₹')}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold tabular-nums text-right">
                                {formatCurrency(it.quantity * it.unitCost, '₹')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <div className="text-xs text-[#8190A5]">
                      {detailPo.notes ? `Notes: ${detailPo.notes}` : 'Standard pharmacy procurement order.'}
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-[#8190A5] mr-2">Grand Total:</span>
                      <span className="font-mono text-lg font-extrabold tabular-nums text-[#243447] dark:text-white">
                        {formatCurrency(grandTotal, '₹')}
                      </span>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
