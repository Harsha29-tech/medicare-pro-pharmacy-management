import React, { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Flag, ShieldAlert } from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import { ExpiryBucket } from '../types/pharmacy';
import {
  daysUntilExpiry,
  formatDisplayDate,
  getExpiryBucket,
} from '../utils/inventoryLogic';

export const ExpiryIntelligencePage: React.FC = () => {
  const {
    batches,
    medicines,
    routeFilterHint,
    toggleBatchQuarantine,
    navigate,
  } = usePharmacy();

  const [bucketFilter, setBucketFilter] = useState<'ALL' | ExpiryBucket>('ALL');
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    if (
      routeFilterHint &&
      ['EXPIRED', 'EXPIRING_TODAY', 'WITHIN_7_DAYS', 'WITHIN_30_DAYS', 'WITHIN_90_DAYS', 'SAFE'].includes(
        routeFilterHint
      )
    ) {
      setBucketFilter(routeFilterHint as ExpiryBucket);
    }
  }, [routeFilterHint]);

  const batchesByDate = useMemo(() => {
    const map = new Map<string, typeof batches>();
    for (const b of batches) {
      if (b.quantity <= 0) continue;
      const list = map.get(b.expiryDate) ?? [];
      list.push(b);
      map.set(b.expiryDate, list);
    }
    return map;
  }, [batches]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < firstDayWeekday; i++) {
      cells.push({ iso: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [calendarMonth]);

  const riskRows = useMemo(() => {
    return batches
      .filter((b) => b.quantity > 0)
      .filter((b) => {
        if (selectedDayIso && b.expiryDate !== selectedDayIso) return false;
        if (bucketFilter !== 'ALL' && getExpiryBucket(b.expiryDate) !== bucketFilter) return false;
        return true;
      })
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [batches, bucketFilter, selectedDayIso]);

  const monthLabel = calendarMonth.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Expiry Intelligence Centre
          </h1>
          <p className="text-xs text-[#8190A5]">
            Color-coded monthly expiry calendar, countdown risk matrix, and quarantine flagging (expired stock is automatically blocked from issue)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 p-1">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'EXPIRED', label: 'Expired' },
              { id: 'EXPIRING_TODAY', label: 'Today' },
              { id: 'WITHIN_7_DAYS', label: '7 Days' },
              { id: 'WITHIN_30_DAYS', label: '30 Days' },
              { id: 'WITHIN_90_DAYS', label: '90 Days' },
              { id: 'SAFE', label: 'Safe' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setBucketFilter(item.id);
                setSelectedDayIso(null);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                bucketFilter === item.id
                  ? 'text-white shadow-sm'
                  : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
              }`}
              style={bucketFilter === item.id ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Heatmap + Selected Day Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[var(--mp-primary)]" />
              <h2 className="text-base font-bold text-[#243447] dark:text-white">{monthLabel}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#8190A5] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell.iso || !cell.day) {
                return <div key={`empty-${idx}`} className="h-12 rounded-xl" />;
              }
              const dayBatches = batchesByDate.get(cell.iso) ?? [];
              const days = daysUntilExpiry(cell.iso);
              const isSelected = selectedDayIso === cell.iso;

              let cellBg = 'bg-[#F7F9FC] dark:bg-[#0B1523] border-transparent';
              let badgeTone = '';
              if (dayBatches.length > 0) {
                if (days < 0) {
                  cellBg = 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900';
                  badgeTone = 'text-[#E85D75]';
                } else if (days <= 7) {
                  cellBg = 'bg-[#FFF1E8] dark:bg-amber-950/40 border-amber-200 dark:border-amber-900';
                  badgeTone = 'text-[#F2A93B]';
                } else {
                  cellBg = 'bg-[var(--mp-soft)] dark:bg-teal-950/40 border-teal-200 dark:border-teal-900';
                  badgeTone = 'text-[var(--mp-primary)]';
                }
              }

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDayIso(isSelected ? null : cell.iso)}
                  className={`h-12 rounded-xl border p-1.5 flex flex-col justify-between text-left transition-all ${cellBg} ${
                    isSelected ? 'ring-2 ring-[var(--mp-primary)]' : ''
                  }`}
                >
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#243447] dark:text-slate-200">
                    {cell.day}
                  </span>
                  {dayBatches.length > 0 && (
                    <span className={`font-mono text-[10px] font-bold tabular-nums ${badgeTone}`}>
                      {dayBatches.length} lot{dayBatches.length > 1 ? 's' : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Expiry Dates Quick Spotlight */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#243447] dark:text-white">
                {selectedDayIso
                  ? `Batches Expiring ${formatDisplayDate(selectedDayIso)}`
                  : 'Upcoming Expiry Dates'}
              </h2>
              {selectedDayIso && (
                <button
                  type="button"
                  onClick={() => setSelectedDayIso(null)}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  Clear Date
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {(selectedDayIso
                ? batchesByDate.get(selectedDayIso) ?? []
                : batches
                    .filter((b) => b.quantity > 0 && daysUntilExpiry(b.expiryDate) <= 45)
                    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
                    .slice(0, 6)
              ).map((b) => {
                const med = medicines.find((m) => m.id === b.medicineId);
                const days = daysUntilExpiry(b.expiryDate);
                return (
                  <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#243447] dark:text-white truncate">
                        {med?.name} · <span className="font-mono">{b.batchNumber}</span>
                      </div>
                      <div className="text-[11px] text-[#8190A5]">
                        {formatDisplayDate(b.expiryDate)} · {b.quantity} units
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        days < 0
                          ? 'text-[#E85D75]'
                          : days <= 7
                          ? 'text-[#F2A93B]'
                          : 'text-[var(--mp-primary)]'
                      }`}
                    >
                      {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Today' : `${days}d`}
                    </span>
                  </div>
                );
              })}
              {selectedDayIso && (batchesByDate.get(selectedDayIso) ?? []).length === 0 && (
                <div className="py-10 text-center text-xs text-[#8190A5]">
                  No batch expirations scheduled on {formatDisplayDate(selectedDayIso)}.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] p-3 flex items-start gap-2.5 text-xs text-[#243447] dark:text-slate-300">
            <ShieldAlert className="h-4 w-4 text-[#E85D75] shrink-0 mt-0.5" />
            <span>
              Safety Rule: Expired or quarantined batches are strictly excluded from FEFO outward dispatch and flagged for manual return/handling.
            </span>
          </div>
        </div>
      </div>

      {/* Risk Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1523]/60 text-[#8190A5]">
                <th className="py-3 px-4 font-semibold">Medicine</th>
                <th className="py-3 px-4 font-semibold">Batch</th>
                <th className="py-3 px-4 font-semibold">Expiry Date</th>
                <th className="py-3 px-4 font-semibold">Countdown</th>
                <th className="py-3 px-4 font-semibold text-right">Total Qty</th>
                <th className="py-3 px-4 font-semibold">Risk Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {riskRows.map((batch) => {
                const med = medicines.find((m) => m.id === batch.medicineId);
                const days = daysUntilExpiry(batch.expiryDate);
                const bucket = getExpiryBucket(batch.expiryDate);
                const riskText =
                  batch.status === 'QUARANTINED'
                    ? 'Quarantined'
                    : bucket === 'EXPIRED'
                    ? 'Expired — Blocked'
                    : bucket === 'EXPIRING_TODAY'
                    ? 'Critical — Today'
                    : bucket === 'WITHIN_7_DAYS'
                    ? 'High Risk (≤7d)'
                    : bucket === 'WITHIN_30_DAYS'
                    ? 'Warning (≤30d)'
                    : bucket === 'WITHIN_90_DAYS'
                    ? 'Watch (≤90d)'
                    : 'Safe Stock';

                const riskTone =
                  batch.status === 'QUARANTINED' || days < 0
                    ? 'text-[#E85D75]'
                    : days <= 30
                    ? 'text-[#F2A93B]'
                    : days <= 90
                    ? 'text-[var(--mp-primary)]'
                    : 'text-[#16A779]';

                return (
                  <tr key={batch.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => navigate('medicine-explorer', { medicineId: batch.medicineId })}
                        className="font-bold text-[#243447] dark:text-white hover:text-[var(--mp-primary)] text-left"
                      >
                        {med?.name ?? 'Unknown'}
                      </button>
                      <div className="text-[11px] font-mono text-[#8190A5]">{med?.code}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#243447] dark:text-white">
                      {batch.batchNumber}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#243447] dark:text-slate-300">
                      {formatDisplayDate(batch.expiryDate)}
                    </td>
                    <td className={`py-3 px-4 font-mono font-bold tabular-nums ${riskTone}`}>
                      {days < 0 ? `-${Math.abs(days)}d` : days === 0 ? '0d (Today)' : `+${days}d`}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-right text-[#243447] dark:text-white">
                      {batch.quantity}
                    </td>
                    <td className={`py-3 px-4 font-semibold ${riskTone}`}>{riskText}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          toggleBatchQuarantine(batch.id, 'Flagged from Expiry Intelligence Centre')
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#243447] dark:text-slate-200 hover:border-[#F2A93B]"
                      >
                        <Flag className="h-3 w-3 text-[#F2A93B]" />
                        {batch.status === 'QUARANTINED' ? 'Unflag' : 'Flag Batch'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {riskRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#8190A5]">
                    No batches found for the selected expiry window.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
