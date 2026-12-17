import React, { useMemo, useState } from 'react';
import { ArrowRight, Bell, CheckCheck, CheckCircle2, Search } from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import { NotificationCategory, NotificationItem } from '../types/pharmacy';
import { formatDisplayDate } from '../utils/inventoryLogic';

export const NotificationCentrePage: React.FC = () => {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
  } = usePharmacy();

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | NotificationCategory>('ALL');
  const [readFilter, setReadFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      if (categoryFilter !== 'ALL' && n.category !== categoryFilter) return false;
      if (readFilter === 'UNREAD' && n.read) return false;
      if (q && !`${n.title} ${n.message} ${n.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [notifications, categoryFilter, readFilter, search]);

  const categoryColor: Record<NotificationCategory, string> = {
    CRITICAL: 'text-[#E85D75]',
    OUT_OF_STOCK: 'text-[#E85D75]',
    EXPIRY: 'text-[#F2A93B]',
    LOW_STOCK: 'text-[#F2A93B]',
    STOCK_INWARD: 'text-[#16A779]',
    STOCK_OUTWARD: 'text-[#0284C7]',
    PURCHASE: 'text-[#6D28D9]',
    SYSTEM: 'text-[#8190A5]',
  };

  const priorityStyle: Record<NotificationItem['priority'], string> = {
    HIGH: 'bg-rose-50 text-[#E85D75] dark:bg-rose-950/40',
    MEDIUM: 'bg-[#FFF1E8] text-[#F2A93B] dark:bg-amber-950/40',
    LOW: 'bg-slate-100 text-[#8190A5] dark:bg-slate-800',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Notification Centre
          </h1>
          <p className="text-xs text-[#8190A5]">
            8-category operational alerts generated from expiry checks, stock thresholds, POs, and movement logs ({unreadNotificationCount} unread)
          </p>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          disabled={unreadNotificationCount === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:border-[var(--mp-primary)] disabled:opacity-40"
        >
          <CheckCheck className="h-3.5 w-3.5 text-[#16A779]" />
          Mark All as Read
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notifications by medicine, batch, or alert text..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-[#F7F9FC] dark:bg-[#0B1523] p-1">
            <button
              type="button"
              onClick={() => setReadFilter('ALL')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                readFilter === 'ALL'
                  ? 'bg-white dark:bg-[#10243A] text-[#243447] dark:text-white shadow-sm'
                  : 'text-[#8190A5]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setReadFilter('UNREAD')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                readFilter === 'UNREAD'
                  ? 'bg-white dark:bg-[#10243A] text-[#243447] dark:text-white shadow-sm'
                  : 'text-[#8190A5]'
              }`}
            >
              Unread ({unreadNotificationCount})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F7F9FC] dark:bg-[#0B1523] p-1">
          {(
            [
              { id: 'ALL', label: 'All Categories' },
              { id: 'CRITICAL', label: 'Critical' },
              { id: 'EXPIRY', label: 'Expiry' },
              { id: 'LOW_STOCK', label: 'Low Stock' },
              { id: 'OUT_OF_STOCK', label: 'Out of Stock' },
              { id: 'STOCK_INWARD', label: 'Stock Inward' },
              { id: 'STOCK_OUTWARD', label: 'Stock Outward' },
              { id: 'PURCHASE', label: 'Purchase' },
              { id: 'SYSTEM', label: 'System' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === tab.id
                  ? 'text-white shadow-sm'
                  : 'text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
              }`}
              style={categoryFilter === tab.id ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.map((item) => (
          <div
            key={item.id}
            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              !item.read ? 'bg-[var(--mp-soft)]/35 dark:bg-emerald-950/15' : ''
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <Bell className={`h-4 w-4 shrink-0 mt-0.5 ${categoryColor[item.category]}`} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={`rounded px-1.5 py-0.5 font-bold uppercase text-[10px] ${
                      priorityStyle[item.priority]
                    }`}
                  >
                    {item.priority}
                  </span>
                  <span className={`font-bold ${categoryColor[item.category]}`}>
                    {item.category.replace('_', ' ')}
                  </span>
                  <span className="text-[#8190A5]">·</span>
                  <span className="font-mono text-[#8190A5]">
                    {formatDisplayDate(item.timestamp)}
                  </span>
                  {!item.read && (
                    <>
                      <span className="text-[#8190A5]">·</span>
                      <span className="font-bold text-[var(--mp-primary)]">Unread</span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 text-sm font-bold text-[#243447] dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#8190A5]">{item.message}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!item.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(item.id)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:border-[#16A779]"
                >
                  Mark Read
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  markNotificationRead(item.id);
                  navigate(item.targetRoute, { medicineId: item.medicineId });
                }}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--mp-primary)' }}
              >
                Open Record
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="py-12 text-center">
            <CheckCircle2 className="h-8 w-8 text-[#16A779] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#243447] dark:text-white">
              No notifications match your current filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
