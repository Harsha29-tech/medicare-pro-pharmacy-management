/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CommandSearchModal } from './components/common/CommandSearchModal';
import { ToastContainer } from './components/common/ToastContainer';
import { WelcomeSplash } from './components/common/WelcomeSplash';
import { Sidebar } from './components/layout/Sidebar';
import { TopNav } from './components/layout/TopNav';
import { BatchFormModal } from './components/modals/BatchFormModal';
import { HelpGuideModal } from './components/modals/HelpGuideModal';
import { MedicineFormModal } from './components/modals/MedicineFormModal';
import { SupplierFormModal } from './components/modals/SupplierFormModal';
import { PharmacyProvider, usePharmacy } from './context/PharmacyContext';
import { ActivityTimelinePage } from './pages/ActivityTimelinePage';
import { AnalyticsCentrePage } from './pages/AnalyticsCentrePage';
import { BatchManagementPage } from './pages/BatchManagementPage';
import { ExpiryIntelligencePage } from './pages/ExpiryIntelligencePage';
import { FefoManagementPage } from './pages/FefoManagementPage';
import { InventoryManagementPage } from './pages/InventoryManagementPage';
import { LoginPage } from './pages/LoginPage';
import { LowStockMonitorPage } from './pages/LowStockMonitorPage';
import { MedicineExplorerPage } from './pages/MedicineExplorerPage';
import { NotificationCentrePage } from './pages/NotificationCentrePage';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { PurchaseManagementPage } from './pages/PurchaseManagementPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StockInwardPage } from './pages/StockInwardPage';
import { StockOutwardPage } from './pages/StockOutwardPage';
import { SupplierNetworkPage } from './pages/SupplierNetworkPage';
import { UserManagementPage } from './pages/UserManagementPage';

const WorkspaceShell: React.FC = () => {
  const { authSession, activeRoute, quickAddModal, setQuickAddModal } = usePharmacy();
  const [showWelcome, setShowWelcome] = useState(true);

  const renderPage = () => {
    switch (activeRoute) {
      case 'overview':
        return <OverviewDashboard />;
      case 'medicine-explorer':
        return <MedicineExplorerPage />;
      case 'inventory-management':
        return <InventoryManagementPage />;
      case 'batch-management':
        return <BatchManagementPage />;
      case 'expiry-intelligence':
        return <ExpiryIntelligencePage />;
      case 'low-stock-monitor':
        return <LowStockMonitorPage />;
      case 'fefo-management':
        return <FefoManagementPage />;
      case 'stock-inward':
        return <StockInwardPage />;
      case 'stock-outward':
        return <StockOutwardPage />;
      case 'purchase-management':
        return <PurchaseManagementPage />;
      case 'supplier-network':
        return <SupplierNetworkPage />;
      case 'notification-centre':
        return <NotificationCentrePage />;
      case 'analytics-centre':
        return <AnalyticsCentrePage />;
      case 'reports':
        return <ReportsPage />;
      case 'activity-timeline':
        return <ActivityTimelinePage />;
      case 'user-management':
        return <UserManagementPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewDashboard />;
    }
  };

  if (showWelcome) {
    return <WelcomeSplash onComplete={() => setShowWelcome(false)} />;
  }

  if (!authSession) {
    return (
      <div className="theme-transition">
        <LoginPage />
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[var(--mp-bg)] text-[#243447] dark:bg-[#0B1523] dark:text-slate-100 theme-transition">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNav />
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto overflow-x-clip">
          <div key={activeRoute} className="animate-mp-page-enter">
            {renderPage()}
          </div>
        </main>
      </div>

      <CommandSearchModal />
      <HelpGuideModal />
      <MedicineFormModal
        open={quickAddModal === 'medicine'}
        onClose={() => setQuickAddModal(null)}
      />
      <SupplierFormModal
        open={quickAddModal === 'supplier'}
        onClose={() => setQuickAddModal(null)}
      />
      <BatchFormModal
        open={quickAddModal === 'batch'}
        onClose={() => setQuickAddModal(null)}
      />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <PharmacyProvider>
      <WorkspaceShell />
    </PharmacyProvider>
  );
}
