import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  IndianRupee,
  Info,
  PackageCheck,
  PackageX,
  Pill,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartSkeletonCard,
  KpiSkeletonGrid,
  ScrollRevealSection,
} from '../components/common/LoadingSkeletons';
import { MarqueeMosaicColumns } from '../components/common/MarqueeMosaicColumns';
import { OvraCounter, PendantDrop, StripMaskText } from '../components/common/OvraMotion';
import { usePharmacy } from '../context/PharmacyContext';
import { ExpiryBucket, PageRoute } from '../types/pharmacy';
import {
  daysUntilExpiry,
  formatCurrency,
  formatDisplayDate,
  getMedicineStockSummary,
} from '../utils/inventoryLogic';

const CATEGORY_COLORS = [
  '#0F9D91',
  '#0284C7',
  '#6D28D9',
  '#16A779',
  '#F2A93B',
  '#E85D75',
  '#087F78',
  '#6366F1',
];

export const OverviewDashboard: React.FC = () => {
  const {
    medicines,
    batches,
    suppliers,
    transactions,
    notifications,
    activityLogs,
    recentlyViewedMedicines,
    recentlyViewedBatches,
    kpis,
    healthScore,
    settings,
    authSession,
    navigate,
    setQuickAddModal,
    trackMedicineViewed,
    pushToast,
    darkMode,
  } = usePharmacy();

  const [now, setNow] = useState(() => new Date());
  const [showFormula, setShowFormula] = useState(false);
  const [dateRangeMonths, setDateRangeMonths] = useState<1 | 3 | 6>(6);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    setNow(new Date());
    setTimeout(() => {
      setRefreshing(false);
      pushToast({ type: 'info', title: 'Dashboard metrics refreshed' });
    }, 550);
  };

  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // 1. Monthly Stock Inward vs Outward
  const monthlyMovementData = useMemo(() => {
    const count = dateRangeMonths === 1 ? 2 : dateRangeMonths;
    const months: { key: string; label: string; inward: number; outward: number }[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-US', { month: 'short' });
      months.push({ key, label, inward: 0, outward: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const tx of transactions) {
      const key = tx.transactionDate.slice(0, 7);
      const entry = map.get(key);
      if (entry) {
        if (tx.type === 'INWARD') entry.inward += tx.quantity;
        else entry.outward += tx.quantity;
      }
    }
    return months;
  }, [transactions, now, dateRangeMonths]);

  // 2. Category Distribution + 4. Inventory Valuation
  const categoryChartData = useMemo(() => {
    const map = new Map<string, { name: string; count: number; units: number; value: number }>();
    for (const med of medicines) {
      const summary = getMedicineStockSummary(med, batches);
      const current = map.get(med.category) ?? {
        name: med.category,
        count: 0,
        units: 0,
        value: 0,
      };
      current.count += 1;
      current.units += summary.usableQuantity;
      current.value = Number((current.value + summary.inventoryValue).toFixed(2));
      map.set(med.category, current);
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [medicines, batches]);

  // 3. Expiry Risk Distribution
  const expiryChartData = useMemo(
    () => [
      {
        label: 'Expired',
        batches: kpis.expiryBucketCounts.EXPIRED.batches,
        units: kpis.expiryBucketCounts.EXPIRED.units,
        color: '#E85D75',
      },
      {
        label: 'Today',
        batches: kpis.expiryBucketCounts.EXPIRING_TODAY.batches,
        units: kpis.expiryBucketCounts.EXPIRING_TODAY.units,
        color: '#F97316',
      },
      {
        label: '7 Days',
        batches: kpis.expiryBucketCounts.WITHIN_7_DAYS.batches,
        units: kpis.expiryBucketCounts.WITHIN_7_DAYS.units,
        color: '#F2A93B',
      },
      {
        label: '30 Days',
        batches: kpis.expiryBucketCounts.WITHIN_30_DAYS.batches,
        units: kpis.expiryBucketCounts.WITHIN_30_DAYS.units,
        color: '#EAB308',
      },
      {
        label: '90 Days',
        batches: kpis.expiryBucketCounts.WITHIN_90_DAYS.batches,
        units: kpis.expiryBucketCounts.WITHIN_90_DAYS.units,
        color: '#0284C7',
      },
      {
        label: 'Safe >90d',
        batches: kpis.expiryBucketCounts.SAFE.batches,
        units: kpis.expiryBucketCounts.SAFE.units,
        color: '#16A779',
      },
    ],
    [kpis]
  );

  // 5. Low Stock Trends
  const lowStockChartData = useMemo(() => {
    return medicines
      .map((med) => {
        const s = getMedicineStockSummary(med, batches);
        const ratio = med.minStockLevel > 0 ? s.usableQuantity / med.minStockLevel : 1;
        return {
          name: med.name.length > 13 ? med.name.slice(0, 12) + '…' : med.name,
          usable: s.usableQuantity,
          minimum: med.minStockLevel,
          ratio,
        };
      })
      .sort((a, b) => a.ratio - b.ratio)
      .slice(0, 6);
  }, [medicines, batches]);

  // 6. Supplier Purchase Analysis
  const supplierPurchaseData = useMemo(() => {
    return suppliers
      .map((sup) => {
        const spend = transactions
          .filter((t) => t.type === 'INWARD' && t.supplierId === sup.id)
          .reduce((sum, t) => sum + t.totalValue, 0);
        return {
          name: sup.name.split(' ')[0],
          spend: Math.round(spend),
        };
      })
      .filter((s) => s.spend > 0)
      .sort((a, b) => b.spend - a.spend);
  }, [suppliers, transactions]);

  const kpiCards: {
    label: string;
    numValue: number;
    formatter?: (n: number) => string;
    description: string;
    status: string;
    trend?: string;
    pastelBg: string;
    iconBg: string;
    statusText: string;
    icon: React.ComponentType<{ className?: string }>;
    route: PageRoute;
    filterHint?: string;
  }[] = [
    {
      label: 'Total Medicines',
      numValue: kpis.totalMedicines,
      description: 'Active SKUs in catalogue',
      status: 'Catalogue synced',
      trend: '+2 this month',
      pastelBg: 'bg-[#E6F7F3]/75 dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-emerald-950/50 text-[#0F9D91]',
      statusText: 'text-[#087F78] dark:text-[#14B8A6]',
      icon: Pill,
      route: 'medicine-explorer',
    },
    {
      label: 'Total Stock Units',
      numValue: kpis.totalInventoryUnits,
      formatter: (n) => n.toLocaleString('en-IN'),
      description: `${kpis.totalReservedUnits} units reserved`,
      status: 'FEFO ready',
      trend: '+14% inflow',
      pastelBg: 'bg-[#EAF4FF]/80 dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-sky-950/50 text-[#0284C7]',
      statusText: 'text-[#0284C7]',
      icon: PackageCheck,
      route: 'inventory-management',
    },
    {
      label: 'Inventory Valuation',
      numValue: Math.round(kpis.totalInventoryValue),
      formatter: (n) => formatCurrency(n, '₹'),
      description: 'Usable INR stock value',
      status: 'Live valuation',
      trend: '+8.4% vs prev',
      pastelBg: 'bg-[#F0EDFF]/80 dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-violet-950/50 text-[#6D28D9]',
      statusText: 'text-[#6D28D9] dark:text-violet-400',
      icon: IndianRupee,
      route: 'analytics-centre',
    },
    {
      label: 'Expiring Medicines',
      numValue: kpis.expiringMedicinesCount,
      description: `Within ${settings.expiryWarningDays} days`,
      status: kpis.expiringMedicinesCount > 0 ? 'Prioritize FEFO' : 'Clear window',
      pastelBg: 'bg-[#FFF1E8]/85 dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-amber-950/50 text-[#F2A93B]',
      statusText: kpis.expiringMedicinesCount > 0 ? 'text-[#D97706]' : 'text-[#16A779]',
      icon: CalendarClock,
      route: 'expiry-intelligence',
      filterHint: 'WITHIN_30_DAYS',
    },
    {
      label: 'Expired Batches',
      numValue: kpis.expiredBatchesCount,
      description: 'Blocked from FEFO issue',
      status: kpis.expiredBatchesCount > 0 ? 'Isolate & review' : 'Zero expired',
      pastelBg: 'bg-[#FFF1F3] dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-red-950/50 text-[#E85D75]',
      statusText: kpis.expiredBatchesCount > 0 ? 'text-[#E85D75]' : 'text-[#16A779]',
      icon: AlertOctagon,
      route: 'expiry-intelligence',
      filterHint: 'EXPIRED',
    },
    {
      label: 'Low Stock Items',
      numValue: kpis.lowStockMedicinesCount,
      description: 'At or below min threshold',
      status: kpis.lowStockMedicinesCount > 0 ? 'Reorder advised' : 'Healthy buffer',
      pastelBg: 'bg-[#FFF1E8]/85 dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-amber-950/50 text-[#F2A93B]',
      statusText: kpis.lowStockMedicinesCount > 0 ? 'text-[#D97706]' : 'text-[#16A779]',
      icon: TrendingDown,
      route: 'low-stock-monitor',
    },
    {
      label: 'Out of Stock Items',
      numValue: kpis.outOfStockMedicinesCount,
      description: 'Zero usable units',
      status: kpis.outOfStockMedicinesCount > 0 ? 'Urgent restock' : 'None depleted',
      pastelBg: 'bg-[#FFF1F3] dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-red-950/50 text-[#E85D75]',
      statusText: kpis.outOfStockMedicinesCount > 0 ? 'text-[#E85D75]' : 'text-[#16A779]',
      icon: PackageX,
      route: 'low-stock-monitor',
    },
    {
      label: 'Active Suppliers',
      numValue: kpis.activeSuppliersCount,
      description: 'Verified Indian distributors',
      status: 'Network active',
      pastelBg: 'bg-[#E6F7F3]/75 dark:bg-[#10243A]',
      iconBg: 'bg-white dark:bg-emerald-950/50 text-[#16A779]',
      statusText: 'text-[#16A779]',
      icon: Building2,
      route: 'supplier-network',
    },
  ];

  const expirySegments: {
    bucket: ExpiryBucket;
    label: string;
    barColor: string;
    textColor: string;
    bgSoft: string;
  }[] = [
    {
      bucket: 'EXPIRED',
      label: 'Expired',
      barColor: 'bg-[#E85D75]',
      textColor: 'text-[#E85D75]',
      bgSoft: 'bg-red-50/70 dark:bg-red-950/30 border-red-200/80 dark:border-red-900/50',
    },
    {
      bucket: 'EXPIRING_TODAY',
      label: 'Expiring Today',
      barColor: 'bg-orange-500',
      textColor: 'text-orange-600 dark:text-orange-400',
      bgSoft: 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-200/80 dark:border-orange-900/50',
    },
    {
      bucket: 'WITHIN_7_DAYS',
      label: 'Within 7 Days',
      barColor: 'bg-[#F2A93B]',
      textColor: 'text-[#D97706] dark:text-[#F2A93B]',
      bgSoft: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-900/50',
    },
    {
      bucket: 'WITHIN_30_DAYS',
      label: 'Within 30 Days',
      barColor: 'bg-yellow-500',
      textColor: 'text-yellow-600 dark:text-yellow-400',
      bgSoft: 'bg-yellow-50/70 dark:bg-yellow-950/25 border-yellow-200/80 dark:border-yellow-900/50',
    },
    {
      bucket: 'WITHIN_90_DAYS',
      label: 'Within 90 Days',
      barColor: 'bg-[#0284C7]',
      textColor: 'text-[#0284C7]',
      bgSoft: 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-900/50',
    },
    {
      bucket: 'SAFE',
      label: 'Safe Stock',
      barColor: 'bg-[#16A779]',
      textColor: 'text-[#16A779]',
      bgSoft: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/50',
    },
  ];

  const totalSegmentedBatches = Math.max(
    1,
    expirySegments.reduce((sum, s) => sum + kpis.expiryBucketCounts[s.bucket].batches, 0)
  );

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (healthScore.score / 100) * circumference;

  const criticalAlerts = notifications
    .filter((n) => n.priority === 'HIGH' || n.category === 'EXPIRY')
    .slice(0, 5);

  const recentMedicines = [...medicines]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);

  const upcomingExpiries = batches
    .filter((b) => b.quantity > 0 && daysUntilExpiry(b.expiryDate) >= 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    .slice(0, 4);

  const recentTransactions = [...transactions]
    .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
    .slice(0, 4);

  const chartAxisColor = darkMode ? '#94A3B8' : '#8190A5';
  const chartGridColor = darkMode ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#10243A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#E2E8F0',
    borderRadius: '12px',
    fontSize: '12px',
    color: darkMode ? '#F8FAFC' : '#243447',
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Live Marquee Mosaic + Inventory Health Score */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div
          className="xl:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm theme-transition grid grid-cols-1 md:grid-cols-12 gap-5 items-center overflow-hidden"
          style={{
            background: darkMode
              ? 'linear-gradient(135deg, #10243A, #0D262B)'
              : 'linear-gradient(135deg, var(--mp-soft) 0%, var(--mp-sky) 55%, var(--mp-lavender) 100%)',
          }}
        >
          <div className="md:col-span-7 flex flex-col justify-between h-full">
            <div>
              <div
                className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-300 animate-mp-nav-down"
                style={{ animationDelay: '220ms' }}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="h-3.5 w-3.5" style={{ color: 'var(--mp-primary)' }} />
                  {formattedDate} · <span className="font-mono tabular-nums">{formattedTime}</span>
                </span>
                <span className="font-mono text-[11px] font-semibold">
                  {settings.apiMode === 'LOCAL_STORAGE'
                    ? 'Demo Dataset (INR ₹)'
                    : 'Spring Boot REST'}
                </span>
              </div>

              <h1 className="mt-4 flex flex-col items-start text-2xl sm:text-3xl font-extrabold tracking-tight leading-[1.08] text-[#243447] dark:text-white">
                <StripMaskText text="Good Morning," delayMs={160} />
                <StripMaskText
                  text={`${authSession?.role === 'STAFF' ? authSession.name : 'Administrator'}!`}
                  delayMs={320}
                  highlightColor="var(--mp-primary)"
                />
              </h1>
              <p
                className="mt-2.5 text-sm text-[#64748B] dark:text-slate-300 animate-ovra-ui-rise"
                style={{ animationDelay: '640ms' }}
              >
                Welcome to your pharmacy command centre.{' '}
                <span className="font-semibold text-[#243447] dark:text-white">
                  {kpis.expiredBatchesCount} expired lot(s) isolated,{' '}
                  {kpis.lowStockMedicinesCount + kpis.outOfStockMedicinesCount} SKU(s) need restock.
                </span>
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div
                className="flex flex-wrap items-center gap-2 animate-mp-quart-up"
                style={{ animationDelay: '740ms' }}
              >
                <button
                  type="button"
                  onClick={() => navigate('stock-inward')}
                  className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shadow-sm"
                  style={{ backgroundColor: 'var(--mp-primary)' }}
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" />
                  Receive Stock
                </button>
                <button
                  type="button"
                  onClick={() => navigate('stock-outward')}
                  className="inline-flex items-center gap-2 rounded-2xl bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold text-[#243447] dark:text-white hover:border-[var(--mp-primary)] transition-colors whitespace-nowrap"
                >
                  <ArrowUpFromLine className="h-3.5 w-3.5" style={{ color: 'var(--mp-primary)' }} />
                  Issue Stock
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#243447] dark:bg-white text-white dark:text-[#10243A]">
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              </div>

              <div
                className="flex items-center gap-2 animate-mp-quart-up"
                style={{ animationDelay: '820ms' }}
              >
                <select
                  value={dateRangeMonths}
                  onChange={(e) => setDateRangeMonths(Number(e.target.value) as 1 | 3 | 6)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-2.5 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200"
                  aria-label="Chart date range"
                >
                  <option value={1}>Last 30 Days</option>
                  <option value={3}>Last 3 Months</option>
                  <option value={6}>Last 6 Months</option>
                </select>
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-2.5 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:border-[var(--mp-primary)] transition-colors"
                  title="Refresh dashboard metrics"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Opposing Marquee Mosaic */}
          <div className="md:col-span-5">
            <MarqueeMosaicColumns
              variant="dashboard"
              className="h-[224px] rounded-2xl border border-white/60 dark:border-slate-700/70 bg-white/40 dark:bg-[#0B1523]/40 p-2 backdrop-blur-xs"
            />
          </div>
        </div>

        {/* Inventory Health Score Card with Pendant Drop & EaseOutCubic Ticker */}
        <PendantDrop delayMs={180} className="xl:col-span-4 flex">
          <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between theme-transition">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#243447] dark:text-white">
                Inventory Health Score
              </h2>
              <p className="mt-0.5 text-[11px] text-[#8190A5]">
                Inventory-management indicator only (not a medical or clinical safety score)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFormula((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-[#243447] dark:text-slate-300 shrink-0"
            >
              <Info className="h-3 w-3" style={{ color: 'var(--mp-primary)' }} />
              Formula
            </button>
          </div>

          <div className="my-3 flex items-center gap-5">
            <div className="relative h-28 w-28 shrink-0">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-slate-100 dark:text-slate-800"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={
                    healthScore.score >= 85
                      ? '#16A779'
                      : healthScore.score >= 65
                      ? '#F2A93B'
                      : '#E85D75'
                  }
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <OvraCounter
                  value={healthScore.score}
                  durationMs={850}
                  delayMs={320}
                  className="font-mono text-2xl font-extrabold tabular-nums text-[#243447] dark:text-white"
                />
                <span className="text-[10px] font-semibold text-[#8190A5]">of 100</span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2 text-xs">
              <div className="font-bold text-[#243447] dark:text-white">{healthScore.label}</div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#8190A5]">Stock Availability</span>
                  <span className="font-mono font-semibold tabular-nums text-[#243447] dark:text-slate-200">
                    {healthScore.stockAvailabilityPct}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8190A5]">Shelf-Life Buffer</span>
                  <span className="font-mono font-semibold tabular-nums text-[#243447] dark:text-slate-200">
                    {healthScore.shelfLifePct}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8190A5]">Zero-Expired Rate</span>
                  <span className="font-mono font-semibold tabular-nums text-[#243447] dark:text-slate-200">
                    {healthScore.nonExpiredCompliancePct}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {showFormula && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] p-2.5 text-[11px] text-[#243447] dark:text-slate-300">
              Weighted sum: <span className="font-mono">{settings.healthWeightStockAvailability}%</span>{' '}
              healthy SKUs + <span className="font-mono">{settings.healthWeightShelfLife}%</span>{' '}
              units &gt;{settings.expiryWarningDays}d shelf-life +{' '}
              <span className="font-mono">{settings.healthWeightZeroExpired}%</span> non-expired
              batches.
            </div>
          )}
          </div>
        </PendantDrop>
      </div>

      {/* 8 Pastel KPI Cards */}
      {refreshing ? (
        <KpiSkeletonGrid count={8} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => navigate(card.route, { filterHint: card.filterHint })}
                className={`group text-left rounded-2xl border border-slate-200/90 dark:border-slate-800 ${card.pastelBg} p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg theme-transition animate-ovra-ui-rise`}
                style={{ animationDelay: `${260 + idx * 80}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#8190A5] dark:text-slate-400">
                      {card.label}
                    </p>
                    <p className="mt-1.5 font-mono text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-[#243447] dark:text-white truncate">
                      <OvraCounter
                        value={card.numValue}
                        durationMs={800}
                        delayMs={320 + idx * 60}
                        formatter={card.formatter}
                      />
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-transform duration-200 group-hover:scale-110 ${card.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/60 dark:border-slate-800 pt-2.5 text-[11px]">
                  <span className="text-[#8190A5] truncate">{card.description}</span>
                  <span className={`font-semibold whitespace-nowrap inline-flex items-center gap-1 ${card.statusText}`}>
                    {card.trend && <TrendingUp className="h-3 w-3" />}
                    {card.trend || card.status}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Expiry Intelligence Widget with Segmented Bar */}
      <div
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 theme-transition animate-mp-fade-up"
        style={{ animationDelay: '340ms' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-bold text-[#243447] dark:text-white">
              Expiry Intelligence Monitor
            </h2>
            <p className="text-xs text-[#8190A5]">
              Segmented batch distribution across shelf-life windows — click any card to inspect
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('expiry-intelligence')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
            style={{ color: 'var(--mp-primary)' }}
          >
            Open Expiry Centre <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Modern Segmented Bar */}
        <div className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          {expirySegments.map((seg) => {
            const count = kpis.expiryBucketCounts[seg.bucket].batches;
            if (count === 0) return null;
            const widthPct = (count / totalSegmentedBatches) * 100;
            return (
              <div
                key={seg.bucket}
                className={`${seg.barColor} h-full transition-all`}
                style={{ width: `${widthPct}%` }}
                title={`${seg.label}: ${count} batch(es)`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {expirySegments.map((seg) => {
            const count = kpis.expiryBucketCounts[seg.bucket];
            return (
              <button
                key={seg.bucket}
                type="button"
                onClick={() => navigate('expiry-intelligence', { filterHint: seg.bucket })}
                className={`rounded-xl border p-3 text-left transition-all hover:scale-[1.01] ${seg.bgSoft}`}
              >
                <div className="text-xs font-semibold text-[#243447] dark:text-slate-200">
                  {seg.label}
                </div>
                <div className={`mt-1 font-mono text-xl font-extrabold tabular-nums ${seg.textColor}`}>
                  {count.batches}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#8190A5] tabular-nums">
                  {count.units.toLocaleString('en-IN')} units
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Recharts Visualizations */}
      <ScrollRevealSection delayMs={60}>
        {refreshing ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <ChartSkeletonCard />
            </div>
            <div className="lg:col-span-5">
              <ChartSkeletonCard />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 theme-transition">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#243447] dark:text-white">
                Monthly Stock Inward vs Outward
              </h3>
              <p className="text-xs text-[#8190A5]">Sample dataset unit flow across {dateRangeMonths} month window</p>
            </div>
          </div>
          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyMovementData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: chartAxisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: chartAxisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="inward" name="Stock Inward" fill="#0F9D91" radius={[6, 6, 0, 0]} />
                <Bar dataKey="outward" name="Stock Outward" fill="#243447" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-[#243447] dark:text-white">
              Medicine Category Distribution
            </h3>
            <p className="text-xs text-[#8190A5]">Usable units across therapeutic classes</p>
          </div>
          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  dataKey="units"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={54}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {categoryChartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        )}
      </ScrollRevealSection>

      {/* 4 Additional Charts: Expiry Risk, Inventory Valuation, Low Stock Trends, Supplier Purchase Analysis */}
      <ScrollRevealSection delayMs={80}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 theme-transition">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white">
            Expiry Risk Distribution
          </h3>
          <p className="text-xs text-[#8190A5] mb-3">Batches by shelf-life window</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expiryChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: chartAxisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: chartAxisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="batches" name="Batches" radius={[5, 5, 0, 0]}>
                  {expiryChartData.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white">
            Inventory Valuation (₹)
          </h3>
          <p className="text-xs text-[#8190A5] mb-3">Stock value by category</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={categoryChartData} margin={{ top: 4, right: 4, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis
                  dataKey="name"
                  tickFormatter={(v: string) => v.slice(0, 5)}
                  tick={{ fill: chartAxisColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: chartAxisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="value"
                  name="Value (₹)"
                  stroke="#0F9D91"
                  fill="#0F9D91"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white">Low Stock Trends</h3>
          <p className="text-xs text-[#8190A5] mb-3">Usable vs minimum threshold</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lowStockChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chartAxisColor, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: chartAxisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="usable" name="Usable" fill="#16A779" radius={[4, 4, 0, 0]} />
                <Bar dataKey="minimum" name="Min Level" fill="#F2A93B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white">
            Supplier Purchase Analysis
          </h3>
          <p className="text-xs text-[#8190A5] mb-3">Inward procurement spend (₹)</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplierPurchaseData} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: chartAxisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: chartAxisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="spend" name="Spend (₹)" fill="#6D28D9" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      </ScrollRevealSection>

      {/* Activity Panels Row */}
      <ScrollRevealSection delayMs={100}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Critical Alerts */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 theme-transition">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">Critical Alerts</h3>
            <button
              type="button"
              onClick={() => navigate('notification-centre')}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--mp-primary)' }}
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {criticalAlerts.map((alert) => (
              <div key={alert.id} className="py-2.5 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      alert.priority === 'HIGH' ? 'text-[#E85D75]' : 'text-[#F2A93B]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#243447] dark:text-white truncate">
                      {alert.title}
                    </p>
                    <p className="text-[11px] text-[#8190A5] line-clamp-2">{alert.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(alert.targetRoute, { medicineId: alert.medicineId })}
                  className="shrink-0 text-[11px] font-semibold hover:underline"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  Inspect
                </button>
              </div>
            ))}
            {criticalAlerts.length === 0 && (
              <div className="py-8 text-center text-xs text-[#8190A5] flex flex-col items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#16A779]" />
                No critical alerts active.
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Expiries */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">Upcoming Expiries</h3>
            <button
              type="button"
              onClick={() => navigate('expiry-intelligence')}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--mp-primary)' }}
            >
              Calendar
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingExpiries.map((b) => {
              const med = medicines.find((m) => m.id === b.medicineId);
              const days = daysUntilExpiry(b.expiryDate);
              return (
                <div key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#243447] dark:text-white truncate">
                      {med?.name} · <span className="font-mono">{b.batchNumber}</span>
                    </div>
                    <div className="text-[11px] text-[#8190A5]">
                      Exp {formatDisplayDate(b.expiryDate)} · {b.quantity} units
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                      days <= 7 ? 'text-[#E85D75]' : days <= 30 ? 'text-[#F2A93B]' : 'text-[#16A779]'
                    }`}
                  >
                    {days === 0 ? 'Today' : `${days}d`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recently Added & Viewed Medicines */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">
              Recently Added Medicines
            </h3>
            <button
              type="button"
              onClick={() => navigate('medicine-explorer')}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--mp-primary)' }}
            >
              Explorer
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentMedicines.map((med) => {
              const summary = getMedicineStockSummary(med, batches);
              return (
                <button
                  key={med.id}
                  type="button"
                  onClick={() => {
                    trackMedicineViewed(med.id);
                    navigate('medicine-explorer', { medicineId: med.id });
                  }}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg px-1.5 -mx-1.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#243447] dark:text-white truncate">
                      {med.name}
                    </div>
                    <div className="text-[11px] text-[#8190A5] truncate">
                      {med.code} · {formatCurrency(med.unitPrice, '₹')}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#243447] dark:text-slate-200 shrink-0">
                    {summary.usableQuantity} units
                  </span>
                </button>
              );
            })}
          </div>
          {(recentlyViewedMedicines.length > 0 || recentlyViewedBatches.length > 0) && (
            <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-2.5 text-[11px] flex flex-wrap gap-x-3 gap-y-1">
              <span className="font-semibold text-[#8190A5]">Recently viewed:</span>
              {recentlyViewedMedicines.slice(0, 2).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigate('medicine-explorer', { medicineId: m.id })}
                  className="font-semibold hover:underline"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  {m.name}
                </button>
              ))}
              {recentlyViewedBatches.slice(0, 1).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => navigate('batch-management', { filterHint: b.batchNumber })}
                  className="font-mono font-semibold text-[#8190A5] hover:underline"
                >
                  {b.batchNumber}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">
              Recent Transactions
            </h3>
            <button
              type="button"
              onClick={() => navigate('stock-outward')}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--mp-primary)' }}
            >
              Stock Desk
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((tx) => {
              const med = medicines.find((m) => m.id === tx.medicineId);
              return (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#243447] dark:text-white truncate">
                      {med?.name}
                    </div>
                    <div className="text-[11px] text-[#8190A5]">
                      <span className="font-mono">{tx.referenceNo}</span> ·{' '}
                      {formatDisplayDate(tx.transactionDate)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono text-xs font-bold tabular-nums ${
                        tx.type === 'INWARD' ? 'text-[#16A779]' : 'text-[#F2A93B]'
                      }`}
                    >
                      {tx.type === 'INWARD' ? '+' : '-'}
                      {tx.quantity}
                    </div>
                    <div className="font-mono text-[11px] text-[#8190A5] tabular-nums">
                      {formatCurrency(tx.totalValue, '₹')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">Recent Activities</h3>
            <button
              type="button"
              onClick={() => navigate('activity-timeline')}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--mp-primary)' }}
            >
              Timeline
            </button>
          </div>
          <div className="space-y-2.5">
            {activityLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="flex items-start gap-2.5">
                <Activity
                  className="h-3.5 w-3.5 shrink-0 mt-1"
                  style={{ color: 'var(--mp-primary)' }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#243447] dark:text-white">
                    {log.action}
                  </p>
                  <p className="text-[11px] text-[#8190A5] line-clamp-1">{log.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white mb-3">
            Quick Action Shortcuts
          </h3>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => setQuickAddModal('medicine')}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#243447] dark:text-white hover:border-[var(--mp-primary)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <Plus className="h-3.5 w-3.5 text-[#16A779]" /> Add Medicine
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8190A5]" />
            </button>
            <button
              type="button"
              onClick={() => setQuickAddModal('batch')}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#243447] dark:text-white hover:border-[var(--mp-primary)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <Plus className="h-3.5 w-3.5 text-[#0F9D91]" /> Add Batch
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8190A5]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('stock-inward')}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#243447] dark:text-white hover:border-[var(--mp-primary)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <ArrowDownToLine className="h-3.5 w-3.5 text-[#0284C7]" /> Stock Inward
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8190A5]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('reports')}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#243447] dark:text-white hover:border-[var(--mp-primary)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#6D28D9]" /> Export Reports
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8190A5]" />
            </button>
          </div>
        </div>
      </div>
      </ScrollRevealSection>
    </div>
  );
};
