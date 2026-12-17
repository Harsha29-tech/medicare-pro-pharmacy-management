import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  Building2,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Layers,
  LogOut,
  Menu,
  Moon,
  Palette,
  Pill,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';
import { PageRoute, ThemePreset } from '../../types/pharmacy';

const ROUTE_TITLES: Record<PageRoute, { group: string; title: string }> = {
  overview: { group: 'Overview', title: 'Dashboard' },
  'medicine-explorer': { group: 'Inventory', title: 'Medicine Explorer' },
  'inventory-management': { group: 'Inventory', title: 'Inventory' },
  'batch-management': { group: 'Inventory', title: 'Batch Management' },
  'expiry-intelligence': { group: 'Monitoring', title: 'Expiry Intelligence' },
  'low-stock-monitor': { group: 'Monitoring', title: 'Smart Stock Monitor' },
  'fefo-management': { group: 'Monitoring', title: 'FEFO Management' },
  'stock-inward': { group: 'Operations', title: 'Stock Inward' },
  'stock-outward': { group: 'Operations', title: 'Stock Outward' },
  'purchase-management': { group: 'Operations', title: 'Purchase Management' },
  'supplier-network': { group: 'Network', title: 'Supplier Network' },
  'notification-centre': { group: 'Insights', title: 'Notifications' },
  'analytics-centre': { group: 'Insights', title: 'Analytics' },
  reports: { group: 'Insights', title: 'Reports' },
  'activity-timeline': { group: 'Administration', title: 'Activity Timeline' },
  'user-management': { group: 'Administration', title: 'User Management' },
  settings: { group: 'Administration', title: 'Settings' },
};

const THEME_OPTIONS: { id: ThemePreset; label: string; swatch: string }[] = [
  { id: 'fresh-mint', label: 'Fresh Mint', swatch: '#0F9D91' },
  { id: 'ocean-breeze', label: 'Ocean Breeze', swatch: '#0284C7' },
  { id: 'lavender-cloud', label: 'Lavender Cloud', swatch: '#6D28D9' },
];

export const TopNav: React.FC = () => {
  const {
    activeRoute,
    selectedMedicineId,
    medicines,
    navigate,
    darkMode,
    toggleDarkMode,
    themePreset,
    setThemePreset,
    setMobileMenuOpen,
    setCommandSearchOpen,
    setHelpGuideOpen,
    unreadNotificationCount,
    notifications,
    markNotificationRead,
    setQuickAddModal,
    settings,
    authSession,
    logout,
  } = usePharmacy();

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const dropdownAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownAreaRef.current && !dropdownAreaRef.current.contains(e.target as Node)) {
        setQuickAddOpen(false);
        setNotifOpen(false);
        setThemeOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const routeInfo = ROUTE_TITLES[activeRoute];
  const selectedMed = selectedMedicineId
    ? medicines.find((m) => m.id === selectedMedicineId)
    : null;

  const displayName = authSession?.name || settings.adminName;
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#10243A]/95 backdrop-blur-sm px-4 lg:px-6 theme-transition animate-mp-hdr-drop">
      {/* Left: Mobile toggle + Breadcrumbs */}
      <div
        className="flex items-center gap-3 min-w-0 animate-mp-nav-down"
        style={{ animationDelay: '300ms' }}
      >
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="rounded-lg p-2 text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav className="flex items-center gap-1.5 text-sm min-w-0" aria-label="Breadcrumb">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="hidden sm:inline font-medium text-[#8190A5] hover:text-[#243447] dark:hover:text-white transition-colors whitespace-nowrap"
          >
            {routeInfo.group}
          </button>
          <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[#8190A5] shrink-0" />
          <span className="font-semibold text-[#243447] dark:text-white truncate">
            {routeInfo.title}
          </span>
          {selectedMed && activeRoute === 'medicine-explorer' && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#8190A5] shrink-0" />
              <span
                className="font-medium truncate max-w-[160px]"
                style={{ color: 'var(--mp-primary)' }}
              >
                {selectedMed.name}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right Controls */}
      <div ref={dropdownAreaRef} className="flex items-center gap-2 shrink-0">
        {/* Global Search */}
        <button
          type="button"
          onClick={() => setCommandSearchOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-1.5 text-xs text-[#8190A5] hover:border-[var(--mp-primary)] transition-colors animate-mp-nav-down"
          style={{ animationDelay: '320ms' }}
          title="Open Global Command Centre (Ctrl+K)"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden md:inline whitespace-nowrap">Search medicines, batches...</span>
          <kbd className="hidden xl:inline-block rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-1.5 py-0.5 font-mono text-[10px]">
            Ctrl+K
          </kbd>
        </button>

        {/* Quick Create */}
        <div className="relative animate-mp-nav-down" style={{ animationDelay: '360ms' }}>
          <button
            type="button"
            onClick={() => {
              setQuickAddOpen((v) => !v);
              setNotifOpen(false);
              setThemeOpen(false);
              setProfileOpen(false);
            }}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'var(--mp-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quick Create</span>
            <ChevronDown className="h-3 w-3 opacity-80" />
          </button>

          {quickAddOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-1.5 shadow-xl z-40 animate-mp-modal-in">
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  setQuickAddModal('medicine');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Pill className="h-3.5 w-3.5 text-[#16A779]" />
                Add Medicine
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  setQuickAddModal('batch');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Layers className="h-3.5 w-3.5 text-[#0F9D91]" />
                Add Batch
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  navigate('stock-inward');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowDownToLine className="h-3.5 w-3.5 text-[#0284C7]" />
                Stock Inward
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  navigate('stock-outward');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowUpFromLine className="h-3.5 w-3.5 text-[#F2A93B]" />
                Stock Outward
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  setQuickAddModal('supplier');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Building2 className="h-3.5 w-3.5 text-[#8190A5]" />
                Add Supplier
              </button>
            </div>
          )}
        </div>

        {/* Notification Bell */}
        <div className="relative animate-mp-nav-down" style={{ animationDelay: '400ms' }}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setQuickAddOpen(false);
              setThemeOpen(false);
              setProfileOpen(false);
            }}
            className="relative rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E85D75] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] shadow-xl z-40 overflow-hidden animate-mp-modal-in">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3">
                <div>
                  <h4 className="text-sm font-bold text-[#243447] dark:text-white">
                    Notifications
                  </h4>
                  <p className="text-[11px] text-[#8190A5]">
                    {unreadNotificationCount} unread alert(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('notification-centre');
                  }}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  View All
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      setNotifOpen(false);
                      navigate(item.targetRoute, { medicineId: item.medicineId });
                    }}
                    className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                      !item.read ? 'bg-[var(--mp-soft)]/50 dark:bg-emerald-950/20' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold ${
                          item.priority === 'HIGH'
                            ? 'text-[#E85D75]'
                            : item.priority === 'MEDIUM'
                            ? 'text-[#F2A93B]'
                            : 'text-[#16A779]'
                        }`}
                      >
                        {item.category.replace('_', ' ')} · {item.priority}
                      </span>
                      {!item.read && (
                        <span
                          className="text-[10px] font-semibold"
                          style={{ color: 'var(--mp-primary)' }}
                        >
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#243447] dark:text-slate-100 line-clamp-1">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8190A5] line-clamp-2">
                      {item.message}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Theme Switcher Dropdown */}
        <div className="relative animate-mp-nav-down" style={{ animationDelay: '440ms' }}>
          <button
            type="button"
            onClick={() => {
              setThemeOpen((v) => !v);
              setQuickAddOpen(false);
              setNotifOpen(false);
              setProfileOpen(false);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Switch Pastel Theme or Light/Dark Mode"
            aria-label="Theme switcher"
          >
            <Palette className="h-4 w-4" style={{ color: 'var(--mp-primary)' }} />
          </button>

          {themeOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-2.5 shadow-xl z-40 space-y-2 animate-mp-modal-in">
              <div className="text-[11px] font-semibold text-[#8190A5] px-2">Color Theme</div>
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setThemePreset(t.id);
                    setThemeOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                    themePreset === t.id
                      ? 'bg-[var(--mp-soft)] text-[#243447] dark:bg-slate-800 dark:text-white'
                      : 'text-[#243447] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: t.swatch }}
                    />
                    {t.label}
                  </span>
                  {themePreset === t.id && (
                    <span className="text-[10px]" style={{ color: 'var(--mp-primary)' }}>
                      Active
                    </span>
                  )}
                </button>
              ))}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-2">
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    {darkMode ? (
                      <Sun className="h-3.5 w-3.5 text-[#F2A93B]" />
                    ) : (
                      <Moon className="h-3.5 w-3.5" />
                    )}
                    {darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Help Icon */}
        <button
          type="button"
          onClick={() => setHelpGuideOpen(true)}
          className="hidden sm:inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-[#8190A5] hover:text-[#243447] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors animate-mp-nav-down"
          style={{ animationDelay: '480ms' }}
          title="Help & Quick Walkthrough"
          aria-label="Help and walkthrough"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* User Avatar & Profile Dropdown */}
        <div className="relative animate-mp-nav-down" style={{ animationDelay: '520ms' }}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setQuickAddOpen(false);
              setNotifOpen(false);
              setThemeOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 py-1 pl-1.5 pr-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <div
              className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--mp-primary)' }}
            >
              {initials}
            </div>
            <div className="hidden md:block text-left leading-tight">
              <div className="text-xs font-semibold text-[#243447] dark:text-white whitespace-nowrap">
                {displayName}
              </div>
              <div className="text-[10px] text-[#8190A5] whitespace-nowrap">
                {authSession?.role === 'STAFF' ? 'Pharmacy Staff' : 'Administrator'} ·{' '}
                {settings.branchCode}
              </div>
            </div>
            <ChevronDown className="hidden md:block h-3.5 w-3.5 text-[#8190A5]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-2 shadow-xl z-40 animate-mp-modal-in">
              <div className="border-b border-slate-100 dark:border-slate-800 px-3 py-2 mb-1">
                <div className="text-xs font-bold text-[#243447] dark:text-white">{displayName}</div>
                <div className="text-[11px] text-[#8190A5]">
                  {authSession?.email || settings.adminRole}
                </div>
                <div
                  className="mt-1 text-[11px] font-mono font-semibold"
                  style={{ color: 'var(--mp-primary)' }}
                >
                  Role: {authSession?.role || 'ADMIN'} · INR (₹)
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('activity-timeline');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Activity className="h-3.5 w-3.5 text-[var(--mp-primary)]" />
                Activity Timeline
              </button>
              {authSession?.role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('user-management');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Users className="h-3.5 w-3.5 text-[#0284C7]" />
                  User Management
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('settings');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#243447] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Settings className="h-3.5 w-3.5 text-[#8190A5]" />
                Settings &amp; Themes
              </button>
              <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#E85D75] hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
