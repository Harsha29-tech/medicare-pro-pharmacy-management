import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Database,
  Info,
  LogOut,
  Moon,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { usePharmacy } from '../context/PharmacyContext';
import { SPRING_BOOT_ENDPOINTS } from '../services/pharmacyApi';
import { ThemePreset } from '../types/pharmacy';

const THEME_OPTIONS: {
  id: ThemePreset;
  name: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'fresh-mint',
    name: 'Fresh Mint',
    desc: 'White, mint green & healthcare teal (Default)',
    swatches: ['#0F9D91', '#E6F7F3', '#0D262B'],
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    desc: 'White, sky blue & clinical turquoise',
    swatches: ['#0284C7', '#EAF4FF', '#0F233A'],
  },
  {
    id: 'lavender-cloud',
    name: 'Lavender Cloud',
    desc: 'White, soft lavender & violet accents',
    swatches: ['#6D28D9', '#F0EDFF', '#1D1836'],
  },
];

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    resetAllData,
    themePreset,
    setThemePreset,
    darkMode,
    toggleDarkMode,
    authSession,
    logout,
    navigate,
  } = usePharmacy();

  const [pharmacyName, setPharmacyName] = useState(settings.pharmacyName);
  const [branchCode, setBranchCode] = useState(settings.branchCode);
  const [adminName, setAdminName] = useState(settings.adminName);
  const [expiryWarningDays, setExpiryWarningDays] = useState(String(settings.expiryWarningDays));
  const [wStock, setWStock] = useState(String(settings.healthWeightStockAvailability));
  const [wShelf, setWShelf] = useState(String(settings.healthWeightShelfLife));
  const [wExp, setWExp] = useState(String(settings.healthWeightZeroExpired));
  const [notifPrefs, setNotifPrefs] = useState(settings.notificationPrefs);
  const [apiMode, setApiMode] = useState(settings.apiMode);
  const [springBootBaseUrl, setSpringBootBaseUrl] = useState(settings.springBootBaseUrl);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      pharmacyName: pharmacyName.trim() || settings.pharmacyName,
      branchCode: branchCode.trim() || settings.branchCode,
      adminName: adminName.trim() || settings.adminName,
      expiryWarningDays: Math.max(7, Number(expiryWarningDays) || 30),
      healthWeightStockAvailability: Math.max(0, Number(wStock) || 40),
      healthWeightShelfLife: Math.max(0, Number(wShelf) || 40),
      healthWeightZeroExpired: Math.max(0, Number(wExp) || 20),
      notificationPrefs: notifPrefs,
      apiMode,
      springBootBaseUrl: springBootBaseUrl.trim() || settings.springBootBaseUrl,
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
          Settings &amp; Personalization
        </h1>
        <p className="text-xs text-[#8190A5]">
          Manage healthcare themes, profile &amp; role security, notification preferences, INR alert thresholds, and Spring Boot REST API mapping
        </p>
      </div>

      {/* 1. Profile & Role Security Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--mp-soft)] text-[var(--mp-primary)]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#243447] dark:text-white">
                  {authSession?.name || settings.adminName}
                </h2>
                <p className="text-xs text-[#8190A5]">{authSession?.email || 'admin@medicarepro.in'}</p>
                <span className="mt-1 inline-block rounded bg-[var(--mp-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--mp-deep)]">
                  {authSession?.role === 'ADMIN' ? 'Administrator Role' : 'Pharmacy Staff Role'} · {authSession?.title || settings.adminRole}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#E85D75] hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-[#8190A5]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16A779]" />
              Role-based session persistence active
            </span>
            {authSession?.role === 'ADMIN' && (
              <button
                type="button"
                onClick={() => navigate('user-management')}
                className="inline-flex items-center gap-1 font-semibold hover:underline"
                style={{ color: 'var(--mp-primary)' }}
              >
                <Users className="h-3.5 w-3.5" />
                User Management
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-[var(--mp-primary)]" />
              <h2 className="text-sm font-bold text-[#243447] dark:text-white">
                Application Information
              </h2>
            </div>
            <div className="mt-3 space-y-1.5 text-xs text-[#8190A5]">
              <div className="flex justify-between">
                <span>Platform</span>
                <span className="font-semibold text-[#243447] dark:text-slate-200">
                  MEDICARE PRO · Smart Pharmacy Intelligence
                </span>
              </div>
              <div className="flex justify-between">
                <span>Currency &amp; Locale</span>
                <span className="font-mono font-semibold text-[#243447] dark:text-slate-200">
                  INR (₹) · en-IN
                </span>
              </div>
              <div className="flex justify-between">
                <span>Data Layer</span>
                <span className="font-mono text-[#243447] dark:text-slate-200">
                  {settings.apiMode === 'LOCAL_STORAGE'
                    ? 'Sample Demo Data (Browser Storage)'
                    : 'Spring Boot REST Adapter'}
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[#8190A5]">
            Tagline: &ldquo;Smarter Inventory. Safer Medicines.&rdquo; · Inventory-management tool (not a clinical decision system).
          </p>
        </div>
      </div>

      {/* 2. Theme Selection & Light/Dark Mode */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--mp-primary)]" />
            <div>
              <h2 className="text-base font-bold text-[#243447] dark:text-white">
                Theme &amp; Appearance
              </h2>
              <p className="text-xs text-[#8190A5]">
                Select one of 3 healthcare pastel themes and Light/Dark display mode (saved automatically)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3.5 py-2 text-xs font-semibold text-[#243447] dark:text-white"
          >
            {darkMode ? (
              <>
                <Sun className="h-4 w-4 text-[#F2A93B]" />
                Switch to Light Mode
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#6D28D9]" />
                Switch to Dark Mode
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {THEME_OPTIONS.map((t) => {
            const active = themePreset === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemePreset(t.id)}
                className={`text-left rounded-2xl border p-4 transition-all ${
                  active
                    ? 'border-[var(--mp-primary)] bg-[var(--mp-soft)]/50 dark:bg-[#0B1523] ring-2 ring-[var(--mp-primary)]/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {t.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-5 w-5 rounded-full border border-white shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {active && <CheckCircle2 className="h-4 w-4 text-[var(--mp-primary)]" />}
                </div>
                <div className="mt-3 text-sm font-bold text-[#243447] dark:text-white">{t.name}</div>
                <div className="mt-0.5 text-[11px] text-[#8190A5]">{t.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Configuration Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-6 space-y-5"
      >
        <h2 className="text-base font-bold text-[#243447] dark:text-white">
          Facility &amp; Alert Configuration
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Pharmacy Name
            </label>
            <input
              type="text"
              value={pharmacyName}
              onChange={(e) => setPharmacyName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Branch Code
            </label>
            <input
              type="text"
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Administrator Name
            </label>
            <input
              type="text"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1.5">
              Expiry Warning Window (Days)
            </label>
            <input
              type="number"
              min="7"
              max="180"
              value={expiryWarningDays}
              onChange={(e) => setExpiryWarningDays(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
            />
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="h-4 w-4 text-[var(--mp-primary)]" />
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">
              Notification Preferences
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {(
              [
                { key: 'expiryAlerts', label: 'Expiry & Quarantine Alerts (Critical / ≤30d)' },
                { key: 'lowStockAlerts', label: 'Low Stock & Out-of-Stock Alerts' },
                { key: 'purchaseUpdates', label: 'Purchase Order Stage Updates' },
                { key: 'stockMovements', label: 'Stock Inward & FEFO Outward Logs' },
              ] as const
            ).map((pref) => (
              <label
                key={pref.key}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3.5 py-2.5 cursor-pointer"
              >
                <span className="font-medium text-[#243447] dark:text-slate-200">{pref.label}</span>
                <input
                  type="checkbox"
                  checked={notifPrefs[pref.key]}
                  onChange={(e) =>
                    setNotifPrefs((prev) => ({ ...prev, [pref.key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[var(--mp-primary)]"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Inventory Health Score Weights */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <h3 className="text-sm font-bold text-[#243447] dark:text-white mb-1">
            Inventory Health Score Weights
          </h3>
          <p className="text-[11px] text-[#8190A5] mb-3">
            Operational inventory-management index weights (normalized to 100%, never presented as a clinical safety metric)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Stock Availability Weight
              </label>
              <input
                type="number"
                value={wStock}
                onChange={(e) => setWStock(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Shelf-Life Buffer Weight
              </label>
              <input
                type="number"
                value={wShelf}
                onChange={(e) => setWShelf(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Zero-Expired Compliance
              </label>
              <input
                type="number"
                value={wExp}
                onChange={(e) => setWExp(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Spring Boot REST Bridge */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[var(--mp-primary)]" />
            <h3 className="text-sm font-bold text-[#243447] dark:text-white">
              Java Spring Boot + MySQL REST API Bridge
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Data Adapter Mode
              </label>
              <select
                value={apiMode}
                onChange={(e) => setApiMode(e.target.value as 'LOCAL_STORAGE' | 'SPRING_BOOT_REST')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
              >
                <option value="LOCAL_STORAGE">Local Browser Persistence</option>
                <option value="SPRING_BOOT_REST">Spring Boot REST API</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
                Spring Boot Base URL
              </label>
              <input
                type="text"
                value={springBootBaseUrl}
                onChange={(e) => setSpringBootBaseUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 font-mono text-xs text-[#243447] dark:text-white"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] p-3 text-[11px] font-mono text-[#8190A5] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {Object.entries(SPRING_BOOT_ENDPOINTS).map(([key, path]) => (
              <div key={key}>
                <span className="text-[var(--mp-primary)]">{key}:</span> {springBootBaseUrl}
                {path}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 px-4 py-2 text-xs font-semibold text-[#E85D75] hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Dataset
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--mp-primary)' }}
          >
            <Save className="h-3.5 w-3.5" />
            Save Configuration
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demo Dataset?"
        description="This restores all INR medicines, batches, suppliers, purchase orders, and stock transactions back to the initial demonstration baseline."
        confirmLabel="Reset Data"
        tone="danger"
        onConfirm={() => {
          resetAllData();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
};
