import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ShoppingCart } from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import {
  addDaysToIsoDate,
  formatCurrency,
  getMedicineStockSummary,
  getTodayIsoDate,
} from '../utils/inventoryLogic';

export const LowStockMonitorPage: React.FC = () => {
  const {
    medicines,
    batches,
    suppliers,
    createPurchaseOrder,
    navigate,
  } = usePharmacy();

  const [stateFilter, setStateFilter] = useState<'AT_RISK' | 'ALL' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'HEALTHY'>('AT_RISK');

  const items = useMemo(() => {
    return medicines
      .map((med) => {
        const summary = getMedicineStockSummary(med, batches);
        const suggestedQty = Math.max(0, med.targetStockLevel - summary.usableQuantity);
        return { med, summary, suggestedQty };
      })
      .filter(({ summary }) => {
        if (stateFilter === 'ALL') return true;
        if (stateFilter === 'AT_RISK')
          return summary.stockState === 'LOW_STOCK' || summary.stockState === 'OUT_OF_STOCK';
        return summary.stockState === stateFilter;
      })
      .sort((a, b) => a.summary.usableQuantity - b.summary.usableQuantity);
  }, [medicines, batches, stateFilter]);

  const handleQuickReorder = (medicineId: string, qty: number, unitPrice: number) => {
    const existingBatch = batches.find((b) => b.medicineId === medicineId);
    const supplierId = existingBatch?.supplierId ?? suppliers[0]?.id;
    if (!supplierId) return;

    createPurchaseOrder({
      supplierId,
      expectedDate: addDaysToIsoDate(getTodayIsoDate(), 3),
      status: 'PENDING',
      items: [
        {
          medicineId,
          quantity: Math.max(10, qty),
          unitCost: Number((unitPrice * 0.72).toFixed(2)),
        },
      ],
      notes: 'Generated from Low Stock Monitor reorder suggestion',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Smart Stock Monitor
          </h1>
          <p className="text-xs text-[#8190A5]">
            Threshold monitoring, stock-level progress bars, and automated INR reorder suggestions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 p-1">
          {(
            [
              { id: 'AT_RISK', label: 'At Risk' },
              { id: 'OUT_OF_STOCK', label: 'Out of Stock' },
              { id: 'LOW_STOCK', label: 'Low Stock' },
              { id: 'HEALTHY', label: 'Healthy' },
              { id: 'ALL', label: 'All SKUs' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStateFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                stateFilter === tab.id
                  ? 'text-white shadow-sm'
                  : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
              }`}
              style={stateFilter === tab.id ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(({ med, summary, suggestedQty }) => {
          const pct =
            med.targetStockLevel > 0
              ? Math.min(100, Math.round((summary.usableQuantity / med.targetStockLevel) * 100))
              : 0;
          const isOos = summary.stockState === 'OUT_OF_STOCK';
          const isLow = summary.stockState === 'LOW_STOCK';

          return (
            <div
              key={med.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-[var(--mp-primary)] font-semibold">
                      {med.code} · {med.category}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('medicine-explorer', { medicineId: med.id })}
                      className="mt-1 text-base font-bold text-[#243447] dark:text-white hover:text-[var(--mp-primary)] text-left"
                    >
                      {med.name} <span className="font-normal text-[#8190A5]">{med.strength}</span>
                    </button>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap ${
                      isOos
                        ? 'text-[#E85D75]'
                        : isLow
                        ? 'text-[#F2A93B]'
                        : 'text-[#16A779]'
                    }`}
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    {summary.stockState.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                      {summary.usableQuantity} usable units
                      {summary.reservedQuantity > 0 && (
                        <span className="text-[#8190A5] font-normal">
                          {' '}({summary.reservedQuantity} reserved)
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[11px] text-[#8190A5] tabular-nums">
                      Min {med.minStockLevel} · Target {med.targetStockLevel}
                    </span>
                  </div>
                  <div className="relative h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isOos ? 'bg-[#E85D75]' : isLow ? 'bg-[#F2A93B]' : 'bg-[#16A779]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="text-xs text-[#8190A5]">
                  Suggested reorder:{' '}
                  <span className="font-mono font-bold tabular-nums text-[#243447] dark:text-white">
                    {suggestedQty} units
                  </span>{' '}
                  ({formatCurrency(suggestedQty * med.unitPrice * 0.72, '₹')} est.)
                </div>
                {suggestedQty > 0 && (
                  <button
                    type="button"
                    onClick={() => handleQuickReorder(med.id, suggestedQty, med.unitPrice)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                    style={{ backgroundColor: 'var(--mp-primary)' }}
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    Create PO
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {items.length === 0 && (
          <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] py-12 text-center">
            <CheckCircle2 className="h-8 w-8 text-[#16A779] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#243447] dark:text-white">
              All monitored medicines are above threshold levels.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
