import React, { useMemo, useState } from 'react';
import { ArrowRight, GitCompareArrows, Lock, Search } from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import {
  daysUntilExpiry,
  formatDisplayDate,
  getBatchAvailableToIssue,
  getFefoEligibleBatches,
} from '../utils/inventoryLogic';

export const FefoManagementPage: React.FC = () => {
  const { medicines, batches, navigate } = usePharmacy();
  const [search, setSearch] = useState('');

  const queues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines
      .filter((m) => (q ? `${m.code} ${m.name} ${m.genericName}`.toLowerCase().includes(q) : true))
      .map((med) => {
        const eligible = getFefoEligibleBatches(med.id, batches);
        const blocked = batches.filter(
          (b) =>
            b.medicineId === med.id &&
            b.quantity > 0 &&
            (b.status === 'QUARANTINED' || daysUntilExpiry(b.expiryDate) < 0)
        );
        return { med, eligible, blocked };
      });
  }, [medicines, batches, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            FEFO Management (First Expiry, First Out)
          </h1>
          <p className="text-xs text-[#8190A5]">
            Automated batch dispatch priority queue — earliest non-expired usable batch is always selected first
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('stock-outward')}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
          style={{ backgroundColor: 'var(--mp-primary)' }}
        >
          Open Stock Outward Desk
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter FEFO queues by medicine name or code..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4">
        {queues.map(({ med, eligible, blocked }) => (
          <div
            key={med.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="text-sm font-bold text-[#243447] dark:text-white">
                  {med.name} <span className="font-normal text-[#8190A5]">· {med.strength}</span>
                </div>
                <div className="text-[11px] font-mono text-[#8190A5]">
                  {med.code} · {med.category}
                </div>
              </div>

              {eligible.length > 0 ? (
                <button
                  type="button"
                  onClick={() => navigate('stock-outward', { medicineId: med.id })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mp-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--mp-primary)] hover:bg-[var(--mp-soft)]/50 transition-colors"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  Issue Priority #1 ({eligible[0].batchNumber})
                </button>
              ) : (
                <span className="text-xs font-semibold text-[#E85D75]">
                  No FEFO-eligible batch available
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {eligible.map((batch, index) => {
                const days = daysUntilExpiry(batch.expiryDate);
                const avail = getBatchAvailableToIssue(batch);
                return (
                  <div
                    key={batch.id}
                    className={`rounded-xl border p-3.5 ${
                      index === 0
                        ? 'border-[var(--mp-primary)] bg-[var(--mp-soft)]/50 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#243447] dark:text-white">
                        #{index + 1} · {batch.batchNumber}
                      </span>
                      <span
                        className={`font-semibold ${
                          index === 0 ? 'text-[var(--mp-primary)]' : 'text-[#8190A5]'
                        }`}
                      >
                        {index === 0 ? 'Next Dispatch' : `Queue #${index + 1}`}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#8190A5]">
                      <span>Exp {formatDisplayDate(batch.expiryDate)}</span>
                      <span className="font-mono font-semibold text-[#243447] dark:text-slate-200 tabular-nums">
                        {days}d left · {avail} usable
                      </span>
                    </div>
                  </div>
                );
              })}

              {blocked.map((batch) => (
                <div
                  key={batch.id}
                  className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#E85D75]">
                      {batch.batchNumber}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#E85D75]">
                      <Lock className="h-3 w-3" />
                      Blocked
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#E85D75]/90">
                    <span>Exp {formatDisplayDate(batch.expiryDate)}</span>
                    <span className="font-mono tabular-nums">{batch.quantity} units held</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
