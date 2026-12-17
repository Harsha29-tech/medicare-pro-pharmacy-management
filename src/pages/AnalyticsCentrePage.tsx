import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePharmacy } from '../context/PharmacyContext';
import {
  exportToCsv,
  formatCurrency,
  getExpiryBucket,
  getMedicineStockSummary,
} from '../utils/inventoryLogic';

const COLORS = ['#0F9D91', '#0284C7', '#6D28D9', '#F2A93B', '#E85D75', '#16A779', '#087F78'];

export const AnalyticsCentrePage: React.FC = () => {
  const { medicines, batches, suppliers, transactions, darkMode, pushToast } = usePharmacy();
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [monthWindow, setMonthWindow] = useState<3 | 6>(6);
  const [movementChartType, setMovementChartType] = useState<'BAR' | 'LINE'>('BAR');

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(medicines.map((m) => m.category)))],
    [medicines]
  );

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (supplierFilter !== 'ALL' && b.supplierId !== supplierFilter) return false;
      return true;
    });
  }, [batches, supplierFilter]);

  const filteredMeds = useMemo(() => {
    return medicines.filter((m) => {
      if (categoryFilter !== 'ALL' && m.category !== categoryFilter) return false;
      if (
        supplierFilter !== 'ALL' &&
        !filteredBatches.some((b) => b.medicineId === m.id)
      ) {
        return false;
      }
      return true;
    });
  }, [medicines, categoryFilter, supplierFilter, filteredBatches]);

  const filteredMedIds = useMemo(() => new Set(filteredMeds.map((m) => m.id)), [filteredMeds]);

  // 1. Monthly Stock Movement
  const movementData = useMemo(() => {
    const now = new Date();
    const arr: { key: string; month: string; inward: number; outward: number }[] = [];
    for (let i = monthWindow - 1; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      arr.push({
        key,
        month: dt.toLocaleDateString('en-IN', { month: 'short' }),
        inward: 0,
        outward: 0,
      });
    }
    const map = new Map(arr.map((a) => [a.key, a]));
    for (const tx of transactions) {
      if (!filteredMedIds.has(tx.medicineId)) continue;
      if (supplierFilter !== 'ALL' && tx.type === 'INWARD' && tx.supplierId !== supplierFilter) {
        continue;
      }
      const entry = map.get(tx.transactionDate.slice(0, 7));
      if (entry) {
        if (tx.type === 'INWARD') entry.inward += tx.quantity;
        else entry.outward += tx.quantity;
      }
    }
    return arr;
  }, [transactions, filteredMedIds, supplierFilter, monthWindow]);

  // 2. Category Stock & Valuation
  const categoryStats = useMemo(() => {
    const map = new Map<string, { category: string; units: number; value: number }>();
    for (const med of filteredMeds) {
      const s = getMedicineStockSummary(med, filteredBatches);
      const cur = map.get(med.category) ?? { category: med.category, units: 0, value: 0 };
      cur.units += s.usableQuantity;
      cur.value = Number((cur.value + s.inventoryValue).toFixed(2));
      map.set(med.category, cur);
    }
    return Array.from(map.values());
  }, [filteredMeds, filteredBatches]);

  // 3. Supplier Contribution
  const supplierData = useMemo(() => {
    return suppliers
      .filter((s) => (supplierFilter === 'ALL' ? true : s.id === supplierFilter))
      .map((sup) => {
        const units = filteredBatches
          .filter((b) => b.supplierId === sup.id && filteredMedIds.has(b.medicineId))
          .reduce((sum, b) => sum + b.initialQuantity, 0);
        return { name: sup.name.split(' ')[0], units };
      })
      .filter((s) => s.units > 0);
  }, [suppliers, filteredBatches, filteredMedIds, supplierFilter]);

  // 4. Expiry Distribution
  const expiryData = useMemo(() => {
    const counts = { EXPIRED: 0, SOON_30D: 0, WATCH_90D: 0, SAFE: 0 };
    for (const b of filteredBatches) {
      if (!filteredMedIds.has(b.medicineId) || b.quantity <= 0) continue;
      const bucket = getExpiryBucket(b.expiryDate);
      if (bucket === 'EXPIRED') counts.EXPIRED += b.quantity;
      else if (bucket === 'EXPIRING_TODAY' || bucket === 'WITHIN_7_DAYS' || bucket === 'WITHIN_30_DAYS')
        counts.SOON_30D += b.quantity;
      else if (bucket === 'WITHIN_90_DAYS') counts.WATCH_90D += b.quantity;
      else counts.SAFE += b.quantity;
    }
    return [
      { label: 'Expired', units: counts.EXPIRED, color: '#E85D75' },
      { label: '≤ 30 Days', units: counts.SOON_30D, color: '#F2A93B' },
      { label: '31–90 Days', units: counts.WATCH_90D, color: '#0284C7' },
      { label: '> 90 Days', units: counts.SAFE, color: '#16A779' },
    ];
  }, [filteredBatches, filteredMedIds]);

  // 5. Low Stock Gap Analysis
  const lowStockData = useMemo(() => {
    return filteredMeds
      .map((m) => {
        const s = getMedicineStockSummary(m, filteredBatches);
        return {
          name: m.name.slice(0, 12),
          usable: s.usableQuantity,
          target: m.targetStockLevel,
        };
      })
      .slice(0, 8);
  }, [filteredMeds, filteredBatches]);

  const handleExportAnalyticsCsv = () => {
    exportToCsv(
      'medicare_pro_analytics_category_valuation.csv',
      ['Category', 'Usable Units', 'Inventory Valuation (INR)'],
      categoryStats.map((c) => [c.category, c.units, c.value.toFixed(2)])
    );
    pushToast({
      type: 'success',
      title: 'Analytics CSV exported',
      message: `${categoryStats.length} category valuation rows downloaded.`,
    });
  };

  const axisColor = darkMode ? '#94A3B8' : '#8190A5';
  const gridColor = darkMode ? '#1E293B' : '#E2E8F0';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
              Analytics Centre
            </h1>
            <span className="rounded-lg bg-[var(--mp-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--mp-deep)] dark:bg-slate-800 dark:text-teal-300">
              Sample Demo Dataset (INR ₹)
            </span>
          </div>
          <p className="text-xs text-[#8190A5] mt-0.5">
            Interactive Recharts visual intelligence across stock flow, supplier share, valuation, and expiry exposure
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-3 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Categories' : c}
              </option>
            ))}
          </select>

          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-3 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200"
          >
            <option value="ALL">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-1">
            <button
              type="button"
              onClick={() => setMonthWindow(3)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                monthWindow === 3 ? 'text-white' : 'text-[#8190A5]'
              }`}
              style={monthWindow === 3 ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              3M
            </button>
            <button
              type="button"
              onClick={() => setMonthWindow(6)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                monthWindow === 6 ? 'text-white' : 'text-[#8190A5]'
              }`}
              style={monthWindow === 6 ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              6M
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportAnalyticsCsv}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--mp-primary)' }}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">
              Monthly Stock Movement
            </h3>
            <div className="flex items-center rounded-lg bg-[#F7F9FC] dark:bg-[#0B1523] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMovementChartType('BAR')}
                className={`rounded px-2 py-1 font-semibold ${
                  movementChartType === 'BAR'
                    ? 'bg-white dark:bg-[#10243A] text-[#243447] dark:text-white shadow-sm'
                    : 'text-[#8190A5]'
                }`}
              >
                Bar
              </button>
              <button
                type="button"
                onClick={() => setMovementChartType('LINE')}
                className={`rounded px-2 py-1 font-semibold ${
                  movementChartType === 'LINE'
                    ? 'bg-white dark:bg-[#10243A] text-[#243447] dark:text-white shadow-sm'
                    : 'text-[#8190A5]'
                }`}
              >
                Line
              </button>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {movementChartType === 'BAR' ? (
                <BarChart data={movementData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="inward" name="Inward Units" fill="#16A779" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="outward" name="Outward Units" fill="#0F9D91" radius={[5, 5, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={movementData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="inward" name="Inward Units" stroke="#16A779" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="outward" name="Outward Units" stroke="#0F9D91" strokeWidth={2.5} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white mb-3">
            Supplier Volume Contribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={supplierData} dataKey="units" nameKey="name" innerRadius={50} outerRadius={84}>
                  {supplierData.map((s, i) => (
                    <Cell key={s.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white mb-3">
            Inventory Valuation (₹) by Category
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={categoryStats}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="category"
                  tickFormatter={(v: string) => v.slice(0, 7)}
                  tick={{ fill: axisColor, fontSize: 11 }}
                />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(Number(val ?? 0), '₹')} />
                <Area
                  type="monotone"
                  dataKey="value"
                  name="Valuation (₹)"
                  stroke="#0F9D91"
                  fill="#0F9D91"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white mb-3">
            Expiry Risk Units Breakdown
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expiryData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="units" name="Units" radius={[6, 6, 0, 0]}>
                  {expiryData.map((d) => (
                    <Cell key={d.label} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
        <h3 className="text-sm font-bold text-[#243447] dark:text-white mb-3">
          Usable Stock vs Target Buffer
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={lowStockData}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="usable" name="Usable Stock" fill="#16A779" radius={[5, 5, 0, 0]} />
              <Bar dataKey="target" name="Target Stock" fill="#0284C7" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
