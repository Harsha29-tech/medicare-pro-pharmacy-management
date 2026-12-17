import React from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  GitCompareArrows,
  Layers,
  LayoutDashboard,
  Pill,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';
import { PageRoute } from '../../types/pharmacy';
import { BrandLogo } from '../common/BrandLogo';

interface NavItem {
  route: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC = () => {
  const {
    activeRoute,
    navigate,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    unreadNotificationCount,
    kpis,
    authSession,
  } = usePharmacy();

  const navGroups: NavGroup[] = [
    {
      title: 'Overview',
      items: [{ route: 'overview', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      title: 'Inventory',
      items: [
        { route: 'medicine-explorer', label: 'Medicine Explorer', icon: Pill },
        { route: 'inventory-management', label: 'Inventory', icon: Boxes },
        { route: 'batch-management', label: 'Batch Management', icon: Layers },
      ],
    },
    {
      title: 'Monitoring',
      items: [
        {
          route: 'expiry-intelligence',
          label: 'Expiry Intelligence',
          icon: CalendarClock,
          badge: kpis.expiredBatchesCount + kpis.expiringMedicinesCount || undefined,
        },
        {
          route: 'low-stock-monitor',
          label: 'Smart Stock Monitor',
          icon: AlertCircle,
          badge: kpis.lowStockMedicinesCount + kpis.outOfStockMedicinesCount || undefined,
        },
        { route: 'fefo-management', label: 'FEFO Management', icon: GitCompareArrows },
      ],
    },
    {
      title: 'Operations',
      items: [
        { route: 'stock-inward', label: 'Stock Inward', icon: ArrowDownToLine },
        { route: 'stock-outward', label: 'Stock Outward', icon: ArrowUpFromLine },
        { route: 'purchase-management', label: 'Purchase Management', icon: ShoppingCart },
      ],
    },
    {
      title: 'Network',
      items: [{ route: 'supplier-network', label: 'Supplier Network', icon: Building2 }],
    },
    {
      title: 'Insights',
      items: [
        {
          route: 'notification-centre',
          label: 'Notifications',
          icon: Bell,
          badge: unreadNotificationCount || undefined,
        },
        { route: 'analytics-centre', label: 'Analytics', icon: BarChart3 },
        { route: 'reports', label: 'Reports', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Administration',
      items: [
        { route: 'activity-timeline', label: 'Activity Timeline', icon: Activity },
        ...(authSession?.role === 'ADMIN'
          ? [{ route: 'user-management' as PageRoute, label: 'User Management', icon: Users }]
          : []),
        { route: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const renderNavContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div
        className="flex h-full flex-col text-slate-200 select-none theme-transition"
        style={{ backgroundColor: 'var(--mp-sidebar)' }}
      >
        {/* Brand header */}
        <div
          className={`flex h-16 items-center border-b border-white/10 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="text-left focus:outline-none animate-mp-nav-down"
            style={{ animationDelay: '220ms' }}
            title="MEDICARE PRO Dashboard"
          >
            <BrandLogo collapsed={collapsed} inverted />
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {collapsed && !isMobile && (
          <div className="flex justify-center border-b border-white/10 py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5" aria-label="Primary navigation">
          {navGroups.map((group, groupIdx) => (
            <div
              key={group.title}
              className="animate-mp-quart-up"
              style={{ animationDelay: `${200 + groupIdx * 45}ms` }}
            >
              {!collapsed && (
                <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400/90">
                  {group.title}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => navigate(item.route)}
                      title={collapsed ? item.label : undefined}
                      className={`group relative flex w-full items-center rounded-xl transition-all duration-150 ${
                        collapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2'
                      } ${
                        isActive
                          ? 'bg-white/14 text-white font-semibold shadow-sm'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white font-medium'
                      }`}
                    >
                      {isActive && !collapsed && (
                        <span
                          className="absolute left-1 top-1/2 -translate-y-1/2 h-4 w-1 rounded-full transition-all duration-200"
                          style={{ backgroundColor: 'var(--mp-primary)' }}
                        />
                      )}
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-all duration-150 ${
                            isActive
                              ? 'text-[var(--mp-primary)] scale-105'
                              : 'text-slate-400 group-hover:text-slate-200 group-hover:scale-105'
                          }`}
                        />
                        {!collapsed && (
                          <span className="truncate text-[13px] whitespace-nowrap">
                            {item.label}
                          </span>
                        )}
                      </div>
                      {!collapsed && item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`ml-2 font-mono text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md ${
                            isActive
                              ? 'bg-[var(--mp-primary)]/30 text-white'
                              : 'bg-white/10 text-slate-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {collapsed && item.badge !== undefined && item.badge > 0 && (
                        <span
                          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--mp-primary)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className="border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
            <div className="font-semibold text-slate-200">Smarter Inventory. Safer Medicines.</div>
            <div className="mt-0.5">Demo Dataset · INR (₹) Mode</div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 animate-mp-slide-left ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px] animate-mp-backdrop-in"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl animate-mp-slide-left">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
