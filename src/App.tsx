import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { ConfirmModal } from './components/ConfirmModal';
import { ShieldAlert } from 'lucide-react';

// Views
import { HomeView } from './components/home/HomeView';
import { SessionsView } from './components/sessions/SessionsView';
import { GamesManagementView } from './components/games/GamesManagementView';
import { CanteenView } from './components/canteen/CanteenView';
import { StoreView } from './components/store/StoreView';
import { CustomersView } from './components/customers/CustomersView';
import { AccountingView } from './components/accounting/AccountingView';
import { InvoicesView } from './components/invoices/InvoicesView';
import { ReportsView } from './components/reports/ReportsView';
import { ActivityLogsView } from './components/logs/ActivityLogsView';
import { SettingsView } from './components/settings/SettingsView';

// Modals
import { NewSessionModal } from './components/modals/NewSessionModal';
import { AddActivityModal } from './components/modals/AddActivityModal';
import { AddSnackModal } from './components/modals/AddSnackModal';
import { CheckoutModal } from './components/modals/CheckoutModal';
import { InvoicePrintModal } from './components/modals/InvoicePrintModal';
import { InvoiceAdjustmentModal } from './components/modals/InvoiceAdjustmentModal';
import { AddGameModal } from './components/modals/AddGameModal';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { AddCustomerModal } from './components/modals/AddCustomerModal';
import { SwitchUserModal } from './components/modals/SwitchUserModal';
import { EditSessionCustomerModal } from './components/modals/EditSessionCustomerModal';
import { EndShiftModal } from './components/modals/EndShiftModal';
import { BatchActivityModal } from './components/modals/BatchActivityModal';
import { GroupCheckoutModal } from './components/modals/GroupCheckoutModal';
import { AddStoreProductModal } from './components/modals/AddStoreProductModal';
import { ReturnReceiptModal } from './components/modals/ReturnReceiptModal';
import { ExcelCustomerImportModal } from './components/customers/ExcelCustomerImportModal';
import { ManageCustomerCategoriesModal } from './components/customers/ManageCustomerCategoriesModal';
import { DesktopExeGuideModal } from './components/modals/DesktopExeGuideModal';

const MainLayout: React.FC = () => {
  const { activeView, activeModal, canAccessView, currentUser, setActiveView, theme } = useApp();

  const renderView = () => {
    if (!canAccessView(activeView)) {
      return (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4 max-w-md mx-auto my-12 shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">دسترسی به این بخش محدود شده است</h3>
            <p className="text-xs text-slate-400 mt-1">
              مدیر سیستم دسترسی حساب کاربری شما («{currentUser.name}») را به این بخش محدود کرده است.
            </p>
          </div>
          <button
            onClick={() => setActiveView('home')}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
          >
            بازگشت به داشبورد اصلی
          </button>
        </div>
      );
    }

    switch (activeView) {
      case 'home':
        return <HomeView />;
      case 'sessions':
        return <SessionsView />;
      case 'games':
        return <GamesManagementView />;
      case 'canteen':
        return <CanteenView />;
      case 'store':
        return <StoreView />;
      case 'customers':
        return <CustomersView />;
      case 'accounting':
        return <AccountingView />;
      case 'invoices':
        return <InvoicesView />;
      case 'reports':
        return <ReportsView />;
      case 'logs':
        return <ActivityLogsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeView />;
    }
  };

  const renderModal = () => {
    if (!activeModal) return null;

    switch (activeModal.type) {
      case 'new_session':
        return <NewSessionModal />;
      case 'add_activity':
        return <AddActivityModal sessionId={activeModal.data?.sessionId} />;
      case 'add_snack':
        return <AddSnackModal sessionId={activeModal.data?.sessionId} />;
      case 'checkout':
        return <CheckoutModal sessionId={activeModal.data?.sessionId} />;
      case 'print_invoice':
        return <InvoicePrintModal invoiceId={activeModal.data?.invoiceId} />;
      case 'adjust_invoice':
        return (
          <InvoiceAdjustmentModal
            invoiceId={activeModal.data?.invoiceId}
            defaultMode={activeModal.data?.defaultMode}
          />
        );
      case 'add_game':
        return <AddGameModal initialGame={activeModal.data?.initialGame} />;
      case 'add_expense':
        return <AddExpenseModal />;
      case 'add_customer':
        return <AddCustomerModal initialCustomer={activeModal.data?.initialCustomer} />;
      case 'switch_user':
        return <SwitchUserModal targetUserId={activeModal.data?.targetUserId} />;
      case 'edit_session_customer':
        return <EditSessionCustomerModal sessionId={activeModal.data?.sessionId} />;
      case 'end_shift':
        return (
          <EndShiftModal
            initialTab={activeModal.data?.initialTab}
            focusShiftId={activeModal.data?.shiftId}
          />
        );
      case 'batch_activity':
        return <BatchActivityModal initialSessionIds={activeModal.data?.sessionIds} />;
      case 'group_checkout':
        return <GroupCheckoutModal initialSessionIds={activeModal.data?.sessionIds} />;
      case 'add_store_product':
        return <AddStoreProductModal sessionId={activeModal.data?.sessionId} />;
      case 'print_return_receipt':
        return <ReturnReceiptModal returnId={activeModal.data?.returnId} />;
      case 'import_customers_excel':
        return <ExcelCustomerImportModal />;
      case 'manage_customer_categories':
        return <ManageCustomerCategoriesModal />;
      case 'desktop_exe_guide':
        return <DesktopExeGuideModal />;
      default:
        return null;
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'light' ? 'light' : 'dark'} bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200 transition-colors duration-150`}>
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-950/90">
          <div className="max-w-7xl mx-auto">{renderView()}</div>
        </main>
      </div>

      {renderModal()}
      <ConfirmModal />
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
