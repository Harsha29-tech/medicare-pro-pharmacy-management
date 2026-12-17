import React, { useMemo, useState } from 'react';
import { Activity, ArrowRight, Search } from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import { ActivityLog } from '../types/pharmacy';
import { formatDisplayDate } from '../utils/inventoryLogic';

export const ActivityTimelinePage: React.FC = () => {
  const { activityLogs, navigate } = usePharmacy();
  const [catFilter, setCatFilter] = useState<'ALL' | ActivityLog['category']>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs.filter((l) => {
      if (catFilter !== 'ALL' && l.category !== catFilter) return false;
      if (q && !`${l.action} ${l.description} ${l.actor}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activityLogs, catFilter, search]);

  const formatTime = (iso: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Activity Timeline
          </h1>
          <p className="text-xs text-[#8190A5]">
            Audit log recording user logins, medicine edits, batch quarantines, stock inward/outward, and PO updates
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity log..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 p-1 w-fit">
        {(
          [
            { id: 'ALL', label: 'All' },
            { id: 'AUTH', label: 'User Login' },
            { id: 'STOCK_IN', label: 'Stock In' },
            { id: 'STOCK_OUT', label: 'Stock Out' },
            { id: 'MEDICINE', label: 'Medicines' },
            { id: 'BATCH', label: 'Batches' },
            { id: 'PURCHASE', label: 'Purchases' },
            { id: 'SUPPLIER', label: 'Suppliers' },
            { id: 'SYSTEM', label: 'System' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCatFilter(tab.id)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              catFilter === tab.id
                ? 'text-white shadow-sm'
                : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
            }`}
            style={catFilter === tab.id ? { backgroundColor: 'var(--mp-primary)' } : undefined}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.map((log) => (
          <div key={log.id} className="p-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--mp-soft)] dark:bg-[#0B1523] text-[var(--mp-primary)]">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#243447] dark:text-white">{log.action}</span>
                  <span className="text-[#8190A5]">·</span>
                  <span className="font-mono text-[11px] text-[var(--mp-primary)]">{log.category}</span>
                  <span className="text-[#8190A5]">·</span>
                  <span className="text-[11px] text-[#8190A5]">
                    {log.actor} · {formatDisplayDate(log.timestamp)} {formatTime(log.timestamp)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#243447] dark:text-slate-300">{log.description}</p>
              </div>
            </div>

            {log.targetRoute && (
              <button
                type="button"
                onClick={() => navigate(log.targetRoute!)}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#243447] dark:text-slate-200 hover:border-[var(--mp-primary)]"
              >
                Module
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="py-10 text-center text-xs text-[#8190A5]">
            No activity log entries match your filter.
          </div>
        )}
      </div>
    </div>
  );
};
