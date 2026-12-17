import React, { useMemo, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { usePharmacy } from '../context/PharmacyContext';
import {
  daysUntilExpiry,
  exportToCsv,
  formatCurrency,
  formatDisplayDate,
  getBatchAvailableToIssue,
  getMedicineStockSummary,
} from '../utils/inventoryLogic';

type ReportType =
  | 'COMPLETE_INVENTORY'
  | 'EXPIRED_MEDICINE'
  | 'UPCOMING_EXPIRY'
  | 'LOW_STOCK'
  | 'STOCK_INWARD'
  | 'STOCK_OUTWARD'
  | 'SUPPLIER'
  | 'INVENTORY_VALUATION'
  | 'PURCHASE_ORDERS';

const REPORT_TABS: { id: ReportType; label: string }[] = [
  { id: 'COMPLETE_INVENTORY', label: 'Complete Medicine Inventory' },
  { id: 'EXPIRED_MEDICINE', label: 'Expired Medicine' },
  { id: 'UPCOMING_EXPIRY', label: 'Upcoming Expiry' },
  { id: 'LOW_STOCK', label: 'Low Stock' },
  { id: 'STOCK_INWARD', label: 'Stock Inward' },
  { id: 'STOCK_OUTWARD', label: 'Stock Outward' },
  { id: 'SUPPLIER', label: 'Supplier' },
  { id: 'INVENTORY_VALUATION', label: 'Inventory Valuation' },
  { id: 'PURCHASE_ORDERS', label: 'Purchase Orders' },
];

export const ReportsPage: React.FC = () => {
  const {
    medicines,
    batches,
    transactions,
    suppliers,
    purchaseOrders,
    settings,
    pushToast,
  } = usePharmacy();

  const [reportType, setReportType] = useState<ReportType>('COMPLETE_INVENTORY');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const inDateRange = (isoDate: string) => {
    const day = isoDate.slice(0, 10);
    if (fromDate && day < fromDate) return false;
    if (toDate && day > toDate) return false;
    return true;
  };

  const reportPayload = useMemo(() => {
    let title = '';
    let headers: string[] = [];
    let rows: (string | number)[][] = [];

    switch (reportType) {
      case 'COMPLETE_INVENTORY': {
        title = 'Complete Medicine Inventory Report';
        headers = [
          'Code',
          'Medicine Name',
          'Generic',
          'Category',
          'Manufacturer',
          'Usable Qty',
          'Reserved',
          'Batch Count',
          'Status',
        ];
        rows = medicines.map((m) => {
          const s = getMedicineStockSummary(m, batches);
          return [
            m.code,
            m.name,
            m.genericName,
            m.category,
            m.manufacturer,
            s.usableQuantity,
            s.reservedQuantity,
            s.batchCount,
            s.stockState,
          ];
        });
        break;
      }

      case 'EXPIRED_MEDICINE': {
        title = 'Expired & Quarantined Batches Audit Report';
        headers = [
          'Batch No',
          'Medicine',
          'Supplier',
          'Expiry Date',
          'Days Overdue',
          'Held Qty',
          'Status',
        ];
        rows = batches
          .filter((b) => b.quantity > 0 && (daysUntilExpiry(b.expiryDate) < 0 || b.status === 'QUARANTINED'))
          .filter((b) => inDateRange(b.expiryDate))
          .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
          .map((b) => {
            const med = medicines.find((m) => m.id === b.medicineId);
            const sup = suppliers.find((s) => s.id === b.supplierId);
            const days = daysUntilExpiry(b.expiryDate);
            return [
              b.batchNumber,
              med?.name ?? 'Unknown',
              sup?.name ?? '—',
              b.expiryDate,
              days < 0 ? `${Math.abs(days)}d` : '0d',
              b.quantity,
              b.status === 'QUARANTINED' ? 'QUARANTINED' : 'EXPIRED',
            ];
          });
        break;
      }

      case 'UPCOMING_EXPIRY': {
        title = 'Upcoming Expiry Forecast Report (Next 90 Days)';
        headers = ['Batch No', 'Medicine', 'Rack', 'Expiry Date', 'Days Left', 'Usable Qty', 'Value (₹)'];
        rows = batches
          .filter((b) => {
            const d = daysUntilExpiry(b.expiryDate);
            return b.quantity > 0 && d >= 0 && d <= 90 && inDateRange(b.expiryDate);
          })
          .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
          .map((b) => {
            const med = medicines.find((m) => m.id === b.medicineId);
            const d = daysUntilExpiry(b.expiryDate);
            const usable = getBatchAvailableToIssue(b);
            return [
              b.batchNumber,
              med?.name ?? 'Unknown',
              b.locationRack,
              b.expiryDate,
              d,
              usable,
              formatCurrency(usable * b.sellingPrice, '₹'),
            ];
          });
        break;
      }

      case 'LOW_STOCK': {
        title = 'Low Stock & Replenishment Report';
        headers = ['Code', 'Medicine', 'Usable Qty', 'Min Level', 'Target Level', 'Reorder Qty', 'Est. Cost (₹)'];
        rows = medicines
          .map((m) => ({ m, s: getMedicineStockSummary(m, batches) }))
          .filter(({ s }) => s.stockState !== 'HEALTHY')
          .map(({ m, s }) => {
            const reorder = Math.max(0, m.targetStockLevel - s.usableQuantity);
            return [
              m.code,
              m.name,
              s.usableQuantity,
              m.minStockLevel,
              m.targetStockLevel,
              reorder,
              formatCurrency(reorder * m.unitPrice * 0.72, '₹'),
            ];
          });
        break;
      }

      case 'STOCK_INWARD': {
        title = 'Stock Inward (GRN) Ledger Report';
        headers = ['GRN Ref', 'Invoice No.', 'Medicine', 'Supplier', 'Date', 'Qty', 'Total Cost (₹)'];
        rows = transactions
          .filter((t) => t.type === 'INWARD' && inDateRange(t.transactionDate))
          .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
          .map((t) => {
            const med = medicines.find((m) => m.id === t.medicineId);
            const sup = suppliers.find((s) => s.id === t.supplierId);
            return [
              t.referenceNo,
              t.invoiceNumber ?? '—',
              med?.name ?? 'Unknown',
              sup?.name ?? '—',
              formatDisplayDate(t.transactionDate),
              t.quantity,
              formatCurrency(t.totalValue, '₹'),
            ];
          });
        break;
      }

      case 'STOCK_OUTWARD': {
        title = 'Stock Outward (FEFO Dispatch) Ledger Report';
        headers = ['Issue Ref', 'Medicine', 'Batch', 'Date', 'Qty', 'Value (₹)', 'Issued By'];
        rows = transactions
          .filter((t) => t.type === 'OUTWARD' && inDateRange(t.transactionDate))
          .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
          .map((t) => {
            const med = medicines.find((m) => m.id === t.medicineId);
            const bat = batches.find((b) => b.id === t.batchId);
            return [
              t.referenceNo,
              med?.name ?? 'Unknown',
              bat?.batchNumber ?? '—',
              formatDisplayDate(t.transactionDate),
              t.quantity,
              formatCurrency(t.totalValue, '₹'),
              t.performedBy,
            ];
          });
        break;
      }

      case 'SUPPLIER': {
        title = 'Supplier Network & Procurement Summary Report';
        headers = ['Code', 'Supplier', 'Company Name', 'City', 'License', 'Lead Time', 'Supplied Qty', 'Total Value (₹)'];
        rows = suppliers.map((s) => {
          const supBatches = batches.filter((b) => b.supplierId === s.id);
          const qty = supBatches.reduce((sum, b) => sum + b.initialQuantity, 0);
          const val = transactions
            .filter((t) => t.type === 'INWARD' && t.supplierId === s.id && inDateRange(t.transactionDate))
            .reduce((sum, t) => sum + t.totalValue, 0);
          return [
            s.code,
            s.name,
            s.companyName,
            s.city,
            s.licenseNumber,
            `${s.leadTimeDays}d`,
            qty,
            formatCurrency(val, '₹'),
          ];
        });
        break;
      }

      case 'INVENTORY_VALUATION': {
        title = 'Inventory Valuation (INR ₹) Report';
        headers = ['Code', 'Medicine', 'Category', 'Usable Units', 'Unit MRP (₹)', 'Valuation (₹)', 'State'];
        rows = medicines.map((m) => {
          const s = getMedicineStockSummary(m, batches);
          return [
            m.code,
            m.name,
            m.category,
            s.usableQuantity,
            formatCurrency(m.unitPrice, '₹'),
            formatCurrency(s.inventoryValue, '₹'),
            s.stockState,
          ];
        });
        break;
      }

      case 'PURCHASE_ORDERS': {
        title = 'Purchase Orders Summary Report';
        headers = ['PO Number', 'Supplier', 'Order Date', 'Expected Date', 'Items', 'Status', 'Total Value (₹)'];
        rows = purchaseOrders
          .filter((po) => inDateRange(po.orderDate))
          .map((po) => {
            const sup = suppliers.find((s) => s.id === po.supplierId);
            const total = po.items.reduce((sum, it) => sum + it.quantity * it.unitCost, 0);
            return [
              po.poNumber,
              sup?.name ?? 'Unknown',
              formatDisplayDate(po.orderDate),
              formatDisplayDate(po.expectedDate),
              po.items.length,
              po.status,
              formatCurrency(total, '₹'),
            ];
          });
        break;
      }
    }

    const q = search.trim().toLowerCase();
    const filteredRows = q
      ? rows.filter((r) => r.some((cell) => String(cell).toLowerCase().includes(q)))
      : rows;

    return { title, headers, rows: filteredRows };
  }, [reportType, medicines, batches, transactions, suppliers, purchaseOrders, search, fromDate, toDate]);

  const handleExportCsv = () => {
    exportToCsv(
      `medicare_pro_${reportType.toLowerCase()}_report.csv`,
      reportPayload.headers,
      reportPayload.rows
    );
    pushToast({
      type: 'success',
      title: 'Excel / CSV report exported',
      message: `${reportPayload.rows.length} rows downloaded.`,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            Reports &amp; Exports
          </h1>
          <p className="text-xs text-[#8190A5]">
            9 specialized operational &amp; INR valuation reports with date range filtering, Excel/CSV download, and branded PDF/Print output
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--mp-primary)' }}
          >
            <Download className="h-3.5 w-3.5" />
            Export Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-4 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:border-[var(--mp-primary)]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Report Type Selector (All 9 Types) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReportType(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                reportType === tab.id
                  ? 'text-white shadow-sm'
                  : 'bg-[#F7F9FC] dark:bg-[#0B1523] text-[#8190A5] hover:text-[#243447] dark:hover:text-white'
              }`}
              style={reportType === tab.id ? { backgroundColor: 'var(--mp-primary)' } : undefined}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
          <div className="sm:col-span-6 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8190A5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search within current report rows..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] pl-9 pr-3 py-2 text-xs text-[#243447] dark:text-white focus:border-[var(--mp-primary)] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[#8190A5] whitespace-nowrap">From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-2.5 py-2 font-mono text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div className="sm:col-span-3 flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[#8190A5] whitespace-nowrap">To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-2.5 py-2 font-mono text-xs text-[#243447] dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Report Preview / Printable Sheet */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <BrandLogo inverted={false} />
            <div className="border-l border-slate-200 dark:border-slate-700 pl-3">
              <h2 className="text-base font-bold text-[#243447] dark:text-white">
                {reportPayload.title}
              </h2>
              <p className="text-xs text-[#8190A5]">
                {settings.pharmacyName} ({settings.branchCode}) · Generated{' '}
                {new Date().toLocaleDateString('en-IN')} · {reportPayload.rows.length} record(s)
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-[var(--mp-primary)]">
            {formatCurrency(
              medicines.reduce(
                (sum, m) => sum + getMedicineStockSummary(m, batches).inventoryValue,
                0
              ),
              '₹'
            )}{' '}
            total inventory
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[#8190A5]">
                {reportPayload.headers.map((h) => (
                  <th key={h} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {reportPayload.rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="py-2.5 px-3 font-mono tabular-nums text-[#243447] dark:text-slate-200 whitespace-nowrap"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              {reportPayload.rows.length === 0 && (
                <tr>
                  <td
                    colSpan={reportPayload.headers.length}
                    className="py-10 text-center text-[#8190A5]"
                  >
                    No records match this report criteria.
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
