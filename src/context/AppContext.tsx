import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  ActivityLog,
  Customer,
  Expense,
  ExpenseCategory,
  Game,
  Invoice,
  InvoiceStatus,
  PaymentMethod,
  Product,
  Role,
  Session,
  SessionItem,
  SystemSettings,
  Transaction,
  TransactionType,
  User,
  CategoryItem,
  PosDevice,
  ShiftReport,
  CreditSplitEntry,
  LoyaltyActivityRecord,
  PlayerChange,
  LoyaltyReward,
  CustomerLoyaltyCard,
  SmsSettings,
  SmsLogEntry,
  StoreReturn,
  CustomerCategoryItem,
  CustomerBalanceAdjustmentParams,
  PricingModelItem,
  DEFAULT_PRICING_MODELS,
} from '../types';
import {
  DEFAULT_SMS_SETTINGS,
  sendSmsViaSmsIr,
  populateSmsTemplate,
  getSmsIrCredit,
  normalizeIranianMobile,
  isValidIranianMobile,
} from '../services/smsService';
import {
  INITIAL_CUSTOMERS,
  INITIAL_CUSTOMER_CATEGORIES,
  INITIAL_EXPENSES,
  INITIAL_GAMES,
  INITIAL_INVOICES,
  INITIAL_LOGS,
  INITIAL_PRODUCTS,
  INITIAL_SESSIONS,
  INITIAL_SETTINGS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
  INITIAL_CATEGORIES,
  INITIAL_POS_DEVICES,
  INITIAL_STORE_RETURNS,
  INITIAL_SHIFT_REPORTS,
} from '../services/seedData';
import { PricingEngine } from '../services/pricingEngine';
import { getLoyaltyStampsForItem } from '../services/loyaltyRules';
import { getPersianDate, getTimeString } from '../utils/formatters';

interface ToastData {
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
}

export type ViewType =
  | 'home'
  | 'sessions'
  | 'games'
  | 'canteen'
  | 'store'
  | 'customers'
  | 'accounting'
  | 'expenses'
  | 'invoices'
  | 'reports'
  | 'logs'
  | 'settings';

interface AppContextType {
  // Navigation & UI State
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  toast: ToastData | null;
  showToast: (message: string, type?: ToastData['type']) => void;
  hideToast: () => void;
  confirmDialog: ConfirmDialogData | null;
  showConfirmDialog: (data: ConfirmDialogData) => void;
  hideConfirmDialog: () => void;

  // Active User / Role
  users: User[];
  currentUser: User;
  switchUser: (userId: string) => void;
  updateUserPin: (userId: string, newPin: string) => void;
  verifyAndSwitchUser: (userId: string, pin: string) => boolean;
  addUser: (name: string, role: Role, pin: string, username?: string, allowedViews?: ViewType[]) => void;
  updateUser: (user: User) => void;
  deleteUser: (userId: string) => boolean;
  canAccess: (requiredRole: Role | Role[]) => boolean;
  canAccessView: (view: ViewType) => boolean;

  // Domain State
  settings: SystemSettings;
  updateSettings: (newSettings: SystemSettings) => void;
  games: Game[];
  products: Product[];
  customers: Customer[];
  sessions: Session[];
  invoices: Invoice[];
  transactions: Transaction[];
  expenses: Expense[];
  logs: ActivityLog[];

  // Modals
  activeModal: { type: string; data?: any } | null;
  openModal: (type: string, data?: any) => void;
  closeModal: () => void;

  // Session Operations
  startNewSession: (
    firstName: string,
    lastName: string,
    phone?: string,
    notes?: string,
    customerId?: string,
    options?: {
      sendWelcomeSms?: boolean;
      customWelcomeText?: string;
    }
  ) => Session;
  startWalkInSession: () => Session;
  addActivityToSession: (
    sessionId: string,
    gameId: string,
    quantity: number,
    tariffId?: string,
    startTimerNow?: boolean,
    durationMinutes?: number,
    customManualPrice?: number,
    playerCount?: number,
    customExtraPersonPrice?: number
  ) => void;
  updateItemPlayerCount: (
    sessionId: string,
    itemId: string,
    newCountOrDelta: number,
    isDelta?: boolean
  ) => void;
  addProductToSession: (sessionId: string, productId: string, quantity: number) => void;
  startItemTimer: (sessionId: string, itemId: string) => void;
  stopItemTimer: (sessionId: string, itemId: string) => void;
  resetItemTimer: (sessionId: string, itemId: string) => void;
  removeItemFromSession: (sessionId: string, itemId: string) => void;
  checkoutSession: (
    sessionId: string,
    discount: number,
    paymentMethod: PaymentMethod,
    paidAmount: number,
    splitDetails?: { cash?: number; pos?: number; transfer?: number; posDeviceId?: string },
    notes?: string,
    posDeviceId?: string,
    overrideCustomerId?: string,
    creditSplits?: CreditSplitEntry[]
  ) => Invoice;
  cancelSession: (sessionId: string, reason?: string) => void;
  updateSessionNotes: (sessionId: string, notes: string) => void;
  updateSessionCustomer: (
    sessionId: string,
    firstName: string,
    lastName: string,
    phone?: string,
    customerId?: string,
    saveAsNewCustomer?: boolean
  ) => void;

  // POS Devices Management
  posDevices: PosDevice[];
  addPosDevice: (device: Omit<PosDevice, 'id'>) => void;
  updatePosDevice: (device: PosDevice) => void;
  deletePosDevice: (deviceId: string) => boolean;
  setDefaultPosDevice: (deviceId: string) => void;

  // Invoice & Accounting Operations
  adjustInvoice: (
    invoiceId: string,
    reason: string,
    adjustmentAmount: number,
    isRefund: boolean,
    actionType?: 'settle_debt' | 'discount' | 'refund',
    paymentMethod?: PaymentMethod,
    posDeviceId?: string
  ) => void;
  addExpense: (
    title: string,
    category: ExpenseCategory,
    amount: number,
    paymentMethod: PaymentMethod,
    notes?: string
  ) => void;

  // Games & Products Management
  gameCategories: CategoryItem[];
  addGameCategory: (label: string) => CategoryItem;
  deleteGameCategory: (categoryId: string) => void;
  pricingModels: PricingModelItem[];
  addPricingModel: (label: string, unitTitle?: string) => PricingModelItem;
  deletePricingModel: (modelId: string) => void;
  resetPricingModels: () => void;
  addGame: (game: Omit<Game, 'id'>) => void;
  updateGame: (game: Game) => void;
  deleteGame: (gameId: string) => void;
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  quickDirectSale: (
    items: { productId: string; quantity: number; unitPrice: number; name: string; unit?: string }[],
    paymentMethod: PaymentMethod,
    paidAmount: number,
    customerId?: string,
    customerName?: string,
    customerPhone?: string,
    posDeviceId?: string,
    notes?: string,
    discount?: number
  ) => Invoice;

  // Store Returns Management (بخش مرجوعی فروشگاه)
  storeReturns: StoreReturn[];
  addStoreReturn: (
    returnData: Omit<
      StoreReturn,
      'id' | 'returnNumber' | 'date' | 'time' | 'operatorName' | 'createdAt'
    >
  ) => StoreReturn;
  deleteStoreReturn: (returnId: string) => void;

  // Customer Management
  customerCategories: CustomerCategoryItem[];
  addCustomerCategory: (category: Omit<CustomerCategoryItem, 'id'>) => void;
  updateCustomerCategory: (category: CustomerCategoryItem) => void;
  deleteCustomerCategory: (categoryId: string) => boolean;
  importCustomersBatch: (
    customersList: Array<{
      firstName: string;
      lastName: string;
      phone?: string;
      customerCode?: number;
      categoryId?: string;
      categoryTitle?: string;
      notes?: string;
      balanceDebt?: number;
      membershipDate?: string;
    }>,
    options?: { updateDuplicates?: boolean }
  ) => { added: number; updated: number; skipped: number };
  addCustomer: (
    customer: Omit<
      Customer,
      'id' | 'createdAt' | 'totalVisits' | 'totalSpent' | 'balanceDebt' | 'membershipDate' | 'customerCode'
    > & {
      membershipDate?: string;
      customerCode?: number;
    },
    options?: {
      sendWelcomeSms?: boolean;
      customWelcomeText?: string;
    }
  ) => Customer;
  updateCustomer: (customer: Customer) => void;
  deleteCustomer: (customerId: string) => boolean;
  adjustCustomerBalance: (params: CustomerBalanceAdjustmentParams) => void;
  addLoyaltyActivity: (
    customerId: string,
    gameId: string,
    gameName: string,
    quantity?: number,
    sessionId?: string
  ) => void;
  redeemLoyaltyReward: (customerId: string, rewardId?: string, notes?: string) => void;

  // Logging
  addLog: (
    actionType: ActivityLog['actionType'],
    actionTitle: string,
    module: ActivityLog['module'],
    moduleTitle: string,
    recordId: string,
    description: string,
    oldValue?: string,
    newValue?: string
  ) => void;

  // Shift Management
  shiftReports: ShiftReport[];
  isShiftCompletedToday: boolean;
  activeReopenedShift: ShiftReport | null;
  setActiveReopenedShift: (shift: ShiftReport | null) => void;
  completeShift: (report: ShiftReport) => void;
  reopenTodayShift: () => void;
  reopenShift: (reportId: string) => void;
  deleteShiftReport: (reportId: string) => void;

  // System Maintenance
  resetToDefaultData: () => void;
  exportDatabaseJSON: (customFileName?: string) => void;
  importDatabaseJSON: (jsonStr: string) => boolean;

  // SMS.ir Gateway
  smsSettings: SmsSettings;
  updateSmsSettings: (newSettings: Partial<SmsSettings>) => void;
  smsLogs: SmsLogEntry[];
  smsCredit: number | null;
  refreshSmsCredit: () => Promise<number | null>;
  sendTestSms: (mobile: string, text: string) => Promise<{ success: boolean; message: string }>;
  sendCustomerSms: (
    customer: Customer,
    type: 'welcome' | 'loyalty' | 'custom',
    customText?: string
  ) => Promise<{ success: boolean; message: string }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  SETTINGS: 'indoor_playground_settings_v1',
  GAMES: 'indoor_playground_games_v1',
  PRODUCTS: 'indoor_playground_products_v1',
  CUSTOMERS: 'indoor_playground_customers_v1',
  SESSIONS: 'indoor_playground_sessions_v1',
  INVOICES: 'indoor_playground_invoices_v1',
  TRANSACTIONS: 'indoor_playground_transactions_v1',
  EXPENSES: 'indoor_playground_expenses_v1',
  LOGS: 'indoor_playground_logs_v1',
  CURRENT_USER_ID: 'indoor_playground_active_user_v1',
  USERS: 'indoor_playground_users_v1',
  GAME_CATEGORIES: 'indoor_playground_game_categories_v1',
  POS_DEVICES: 'indoor_playground_pos_devices_v1',
  SHIFT_REPORTS: 'indoor_playground_shift_reports_v1',
  THEME: 'indoor_playground_theme_v1',
  SMS_SETTINGS: 'indoor_playground_sms_settings_v1',
  SMS_LOGS: 'indoor_playground_sms_logs_v1',
  STORE_RETURNS: 'indoor_playground_store_returns_v1',
  CUSTOMER_CATEGORIES: 'indoor_playground_customer_categories_v1',
  PRICING_MODELS: 'indoor_playground_pricing_models_v1',
};

function loadStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error loading localStorage key "${key}":`, err);
    return defaultValue;
  }
}

function saveStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing to localStorage key "${key}":`, err);
  }
}

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    loadStorage<'dark' | 'light'>(STORAGE_KEYS.THEME, 'dark')
  );

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    saveStorage(STORAGE_KEYS.THEME, theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, [theme]);

  const [activeView, setActiveView] = useState<ViewType>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<ToastData | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogData | null>(null);
  const [activeModal, setActiveModal] = useState<{ type: string; data?: any } | null>(null);

  // Load Data with LocalStorage Persistence
  const [users, setUsers] = useState<User[]>(() =>
    loadStorage(STORAGE_KEYS.USERS, INITIAL_USERS)
  );
  const [currentUserId, setCurrentUserId] = useState<string>(() =>
    loadStorage(STORAGE_KEYS.CURRENT_USER_ID, INITIAL_USERS[2].id) // Default to Cashier/Operator
  );
  const [settings, setSettings] = useState<SystemSettings>(() => {
    const loaded = loadStorage(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    if (!loaded.parkName || loaded.parkName === 'شهربازی سرپوشیده سرزمین شادی') {
      return {
        ...loaded,
        parkName: 'Atom Game Club',
        parkTagline: 'باشگاه بازی و سرگرمی اتم (Atom Game Club)',
      };
    }
    return loaded;
  });
  const [games, setGames] = useState<Game[]>(() => {
    const loaded = loadStorage(STORAGE_KEYS.GAMES, INITIAL_GAMES);
    return loaded.map((g) => ({
      ...g,
      basePlayers: g.basePlayers || 2,
      extraPersonPrice:
        g.extraPersonPrice !== undefined
          ? g.extraPersonPrice
          : (g.category === 'ride' && g.capacity === 1 ? 0 : 40000),
    }));
  });
  const [gameCategories, setGameCategories] = useState<CategoryItem[]>(() =>
    loadStorage(STORAGE_KEYS.GAME_CATEGORIES, INITIAL_CATEGORIES)
  );
  const [pricingModels, setPricingModels] = useState<PricingModelItem[]>(() =>
    loadStorage(STORAGE_KEYS.PRICING_MODELS, DEFAULT_PRICING_MODELS)
  );
  const [products, setProducts] = useState<Product[]>(() =>
    loadStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS)
  );
  const [customerCategories, setCustomerCategories] = useState<CustomerCategoryItem[]>(() =>
    loadStorage<CustomerCategoryItem[]>(STORAGE_KEYS.CUSTOMER_CATEGORIES, INITIAL_CUSTOMER_CATEGORIES)
  );
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const loaded = loadStorage<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    return loaded.map((c, idx) => {
      const seedMatch = INITIAL_CUSTOMERS.find((sc) => sc.id === c.id);
      return {
        ...c,
        categoryId: c.categoryId || seedMatch?.categoryId || 'cat-regular',
        categoryTitle: c.categoryTitle || seedMatch?.categoryTitle || 'عادی (عمومی)',
        customerCode: c.customerCode || 1001 + idx,
        loyaltyCard: c.loyaltyCard || seedMatch?.loyaltyCard || {
          currentCycleActivities: [],
          earnedRewards: [],
        },
      };
    });
  });
  const [sessions, setSessions] = useState<Session[]>(() =>
    loadStorage(STORAGE_KEYS.SESSIONS, INITIAL_SESSIONS)
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const loaded = loadStorage<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
    if (!loaded || loaded.length <= 1) {
      return INITIAL_INVOICES;
    }
    return loaded;
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadStorage(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS)
  );
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    loadStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES)
  );
  const [logs, setLogs] = useState<ActivityLog[]>(() =>
    loadStorage(STORAGE_KEYS.LOGS, INITIAL_LOGS)
  );
  const [posDevices, setPosDevices] = useState<PosDevice[]>(() =>
    loadStorage(STORAGE_KEYS.POS_DEVICES, INITIAL_POS_DEVICES)
  );
  const [shiftReports, setShiftReports] = useState<ShiftReport[]>(() => {
    const loaded = loadStorage<ShiftReport[]>(STORAGE_KEYS.SHIFT_REPORTS, []);
    return loaded && loaded.length > 0 ? loaded : INITIAL_SHIFT_REPORTS;
  });
  const [activeReopenedShift, setActiveReopenedShift] = useState<ShiftReport | null>(null);
  const [smsSettings, setSmsSettings] = useState<SmsSettings>(() =>
    loadStorage<SmsSettings>(STORAGE_KEYS.SMS_SETTINGS, DEFAULT_SMS_SETTINGS)
  );
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>(() =>
    loadStorage<SmsLogEntry[]>(STORAGE_KEYS.SMS_LOGS, [])
  );
  const [storeReturns, setStoreReturns] = useState<StoreReturn[]>(() =>
    loadStorage<StoreReturn[]>(STORAGE_KEYS.STORE_RETURNS, INITIAL_STORE_RETURNS)
  );
  const [smsCredit, setSmsCredit] = useState<number | null>(null);

  // Sync state changes to LocalStorage
  useEffect(() => saveStorage(STORAGE_KEYS.CURRENT_USER_ID, currentUserId), [currentUserId]);
  useEffect(() => saveStorage(STORAGE_KEYS.USERS, users), [users]);
  useEffect(() => saveStorage(STORAGE_KEYS.SETTINGS, settings), [settings]);
  useEffect(() => saveStorage(STORAGE_KEYS.GAMES, games), [games]);
  useEffect(() => saveStorage(STORAGE_KEYS.GAME_CATEGORIES, gameCategories), [gameCategories]);
  useEffect(() => saveStorage(STORAGE_KEYS.PRICING_MODELS, pricingModels), [pricingModels]);
  useEffect(() => saveStorage(STORAGE_KEYS.POS_DEVICES, posDevices), [posDevices]);
  useEffect(() => saveStorage(STORAGE_KEYS.SHIFT_REPORTS, shiftReports), [shiftReports]);
  useEffect(() => saveStorage(STORAGE_KEYS.PRODUCTS, products), [products]);
  useEffect(() => saveStorage(STORAGE_KEYS.CUSTOMER_CATEGORIES, customerCategories), [customerCategories]);
  useEffect(() => saveStorage(STORAGE_KEYS.CUSTOMERS, customers), [customers]);
  useEffect(() => saveStorage(STORAGE_KEYS.SESSIONS, sessions), [sessions]);
  useEffect(() => saveStorage(STORAGE_KEYS.INVOICES, invoices), [invoices]);
  useEffect(() => saveStorage(STORAGE_KEYS.TRANSACTIONS, transactions), [transactions]);
  useEffect(() => saveStorage(STORAGE_KEYS.EXPENSES, expenses), [expenses]);
  useEffect(() => saveStorage(STORAGE_KEYS.LOGS, logs), [logs]);
  useEffect(() => saveStorage(STORAGE_KEYS.SMS_SETTINGS, smsSettings), [smsSettings]);
  useEffect(() => saveStorage(STORAGE_KEYS.SMS_LOGS, smsLogs), [smsLogs]);
  useEffect(() => saveStorage(STORAGE_KEYS.STORE_RETURNS, storeReturns), [storeReturns]);

  // Query SMS.ir credit balance on mount / key change
  useEffect(() => {
    if (smsSettings.apiKey) {
      getSmsIrCredit(smsSettings.apiKey)
        .then((res) => {
          if (res.success) {
            setSmsCredit(res.credit);
          }
        })
        .catch(() => {});
    }
  }, [smsSettings.apiKey]);

  const refreshSmsCredit = async (): Promise<number | null> => {
    try {
      const res = await getSmsIrCredit(smsSettings.apiKey);
      if (res.success) {
        setSmsCredit(res.credit);
        return res.credit;
      }
      return null;
    } catch {
      return null;
    }
  };

  const updateSmsSettings = (newSettings: Partial<SmsSettings>) => {
    setSmsSettings((prev) => ({ ...prev, ...newSettings }));
    showToast('تنظیمات سامانه پیامک با موفقیت ذخیره شد.', 'success');
  };

  const logSmsEvent = (entry: Omit<SmsLogEntry, 'id' | 'createdAt'>) => {
    const newEntry: SmsLogEntry = {
      ...entry,
      id: `sms-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setSmsLogs((prev) => [newEntry, ...prev.slice(0, 99)]);
  };

  const sendTestSms = async (mobile: string, text: string): Promise<{ success: boolean; message: string }> => {
    const now = new Date();
    const res = await sendSmsViaSmsIr(smsSettings.apiKey, smsSettings.lineNumber, mobile, text);
    logSmsEvent({
      mobile,
      type: 'test',
      typeTitle: 'پیامک تستی',
      message: text,
      status: res.success ? 'success' : 'failed',
      apiMessage: res.message,
      cost: res.cost,
      messageId: res.messageId,
      date: getPersianDate(now),
      time: getTimeString(now),
    });
    if (res.success) {
      refreshSmsCredit();
      showToast('پیامک تستی با موفقیت از طریق سامانه sms.ir ارسال شد.', 'success');
    } else {
      showToast(`خطا در ارسال پیامک: ${res.message}`, 'error');
    }
    return res;
  };

  const sendCustomerSms = async (
    customer: Customer,
    type: 'welcome' | 'loyalty' | 'custom',
    customText?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!customer.phone || !isValidIranianMobile(customer.phone)) {
      return { success: false, message: 'شماره موبایل مشتری معتبر نیست.' };
    }

    let textToSend = customText || '';
    if (!textToSend) {
      if (type === 'welcome') {
        textToSend = populateSmsTemplate(smsSettings.welcomeSmsTemplate, {
          name: `${customer.firstName} ${customer.lastName}`,
          code: customer.customerCode,
          club: settings.parkName || 'Atom Game Club',
          phone: settings.parkPhone || '',
        });
      } else if (type === 'loyalty') {
        const topGame = customer.loyaltyCard?.earnedRewards?.[0]?.gameName || 'ایرهاکی';
        textToSend = populateSmsTemplate(smsSettings.loyaltySmsTemplate, {
          name: `${customer.firstName} ${customer.lastName}`,
          game: topGame,
          club: settings.parkName || 'Atom Game Club',
          code: customer.customerCode,
          phone: settings.parkPhone || '',
        });
      }
    }

    const now = new Date();
    const res = await sendSmsViaSmsIr(smsSettings.apiKey, smsSettings.lineNumber, customer.phone, textToSend);

    const typeTitles: Record<string, string> = {
      welcome: 'پیامک خوش‌آمدگویی',
      loyalty: 'پیامک جایزه وفاداری',
      custom: 'پیامک اختصاصی',
    };

    logSmsEvent({
      mobile: customer.phone,
      customerName: `${customer.firstName} ${customer.lastName}`,
      type,
      typeTitle: typeTitles[type] || 'پیامک مشتری',
      message: textToSend,
      status: res.success ? 'success' : 'failed',
      apiMessage: res.message,
      cost: res.cost,
      messageId: res.messageId,
      date: getPersianDate(now),
      time: getTimeString(now),
    });

    if (res.success) {
      refreshSmsCredit();
      addLog(
        'system',
        `ارسال ${typeTitles[type]}`,
        'customers',
        'سامانه پیامک SMS.ir',
        customer.id,
        `پیامک ${typeTitles[type]} به شماره ${customer.phone} ارسال شد: "${textToSend}"`
      );
    }

    return res;
  };

  const currentUser = users.find((u) => u.id === currentUserId) || users[0];

  const showToast = (message: string, type: ToastData['type'] = 'success') => {
    setToast({ message, type });
  };

  const hideToast = () => {
    setToast(null);
  };

  const showConfirmDialog = (data: ConfirmDialogData) => {
    setConfirmDialog(data);
  };

  const hideConfirmDialog = () => {
    setConfirmDialog(null);
  };

  const openModal = (type: string, data?: any) => {
    setActiveModal({ type, data });
  };

  const closeModal = () => {
    setActiveModal(null);
  };

  const canAccess = (requiredRole: Role | Role[]): boolean => {
    if (currentUser.role === 'admin') return true;
    if (Array.isArray(requiredRole)) {
      return requiredRole.includes(currentUser.role);
    }
    return currentUser.role === requiredRole;
  };

  const canAccessView = (view: ViewType): boolean => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.allowedViews && Array.isArray(currentUser.allowedViews)) {
      return currentUser.allowedViews.includes(view);
    }
    // Default fallback based on role (for non-admin users)
    if (view === 'settings') return false;
    if (view === 'accounting' || view === 'reports') {
      return currentUser.role === 'manager' || currentUser.role === 'accountant';
    }
    if (view === 'logs') return currentUser.role === 'manager';
    return true;
  };

  const addLog = (
    actionType: ActivityLog['actionType'],
    actionTitle: string,
    module: ActivityLog['module'],
    moduleTitle: string,
    recordId: string,
    description: string,
    oldValue?: string,
    newValue?: string
  ) => {
    const now = new Date();
    const newLog: ActivityLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: now.toISOString(),
      date: getPersianDate(now),
      time: getTimeString(now),
      userName: currentUser.name,
      userRole: currentUser.role,
      actionType,
      actionTitle,
      module,
      moduleTitle,
      recordId,
      description,
      oldValue,
      newValue,
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  const switchUser = (userId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) return;
    const oldName = currentUser.name;
    setCurrentUserId(userId);

    // If new user does not have permission for the current active view, switch to their primary allowed view
    if (targetUser.role !== 'admin' && targetUser.allowedViews && targetUser.allowedViews.length > 0) {
      if (!targetUser.allowedViews.includes(activeView)) {
        setActiveView(targetUser.allowedViews[0]);
      }
    }

    addLog(
      'login',
      'تغییر کاربر',
      'auth',
      'احراز هویت',
      userId,
      `جابجایی کاربر فعال از «${oldName}» به «${targetUser.name}» (${targetUser.roleTitle})`
    );
    showToast(`کاربر فعال به «${targetUser.name}» تغییر یافت.`, 'info');
  };

  const updateUserPin = (userId: string, newPin: string) => {
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, pin: newPin.trim() } : u))
    );
    addLog(
      'update',
      'تغییر رمز عبور پرسنل',
      'auth',
      'احراز هویت',
      userId,
      `رمز عبور کاربر «${targetUser.name}» (${targetUser.roleTitle}) در تنظیمات به‌روزرسانی شد.`
    );
    showToast(`رمز عبور «${targetUser.name}» با موفقیت ذخیره شد.`);
  };

  const verifyAndSwitchUser = (userId: string, pin: string): boolean => {
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) {
      showToast('کاربر مورد نظر یافت نشد.', 'error');
      return false;
    }
    const expectedPin = targetUser.pin || '1234';
    if (pin.trim() !== expectedPin.trim()) {
      return false;
    }
    const oldName = currentUser.name;
    setCurrentUserId(userId);

    // If new user does not have permission for current view, switch to first allowed view
    if (targetUser.role !== 'admin' && targetUser.allowedViews && targetUser.allowedViews.length > 0) {
      if (!targetUser.allowedViews.includes(activeView)) {
        setActiveView(targetUser.allowedViews[0]);
      }
    }

    addLog(
      'login',
      'ورود پرسنل و تغییر کاربر',
      'auth',
      'احراز هویت',
      userId,
      `کاربر فعال با احراز هویت رمز عبور از «${oldName}» به «${targetUser.name}» (${targetUser.roleTitle}) تغییر یافت.`
    );
    showToast(`خوش‌آمدید، کاربر فعال: ${targetUser.name}`);
    return true;
  };

  const ROLE_TITLES: Record<Role, string> = {
    admin: 'مدیر کل سیستم',
    manager: 'مدیر شیفت / اجرایی',
    operator: 'اپراتور و صندوقدار',
    accountant: 'حسابدار مالی',
  };

  const addUser = (
    name: string,
    role: Role,
    pin: string,
    username?: string,
    allowedViews?: ViewType[]
  ) => {
    const newId = `u-${Date.now()}`;
    const defaultViewsByRole: Record<Role, ViewType[]> = {
      admin: ['home', 'sessions', 'games', 'canteen', 'store', 'customers', 'accounting', 'invoices', 'reports', 'logs', 'settings'],
      manager: ['home', 'sessions', 'games', 'canteen', 'store', 'customers', 'accounting', 'invoices', 'reports', 'logs'],
      operator: ['home', 'sessions', 'canteen', 'store', 'invoices', 'customers'],
      accountant: ['home', 'accounting', 'invoices', 'reports'],
    };

    const newUser: User = {
      id: newId,
      name: name.trim(),
      username: username?.trim() || `user_${Date.now().toString().slice(-4)}`,
      role,
      roleTitle: ROLE_TITLES[role] || 'اپراتور و صندوقدار',
      pin: pin.trim() || '1234',
      allowedViews: allowedViews || defaultViewsByRole[role] || ['home'],
    };
    setUsers((prev) => [...prev, newUser]);
    addLog(
      'create',
      'تعریف پرسنل جدید',
      'auth',
      'احراز هویت',
      newId,
      `کاربر جدید «${newUser.name}» با نقش «${newUser.roleTitle}» به سامانه اضافه شد.`
    );
    showToast(`پرسنل «${newUser.name}» با موفقیت اضافه شد.`);
  };

  const updateUser = (updatedUser: User) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === updatedUser.id
          ? {
              ...updatedUser,
              roleTitle: ROLE_TITLES[updatedUser.role] || updatedUser.roleTitle,
              allowedViews: updatedUser.allowedViews ?? u.allowedViews,
            }
          : u
      )
    );
    addLog(
      'update',
      'ویرایش مشخصات پرسنل',
      'auth',
      'احراز هویت',
      updatedUser.id,
      `مشخصات و مجوزهای دسترسی کاربر «${updatedUser.name}» به‌روزرسانی شد.`
    );
    showToast(`مشخصات «${updatedUser.name}» ذخیره شد.`);
  };

  const deleteUser = (userId: string): boolean => {
    if (users.length <= 1) {
      showToast('امکان حذف تنها کاربر باقیمانده در سیستم وجود ندارد.', 'warning');
      return false;
    }
    if (currentUserId === userId) {
      showToast('نمی‌توانید کاربری که هم‌اکنون با آن وارد شده‌اید را حذف کنید. ابتدا کاربر فعال را تغییر دهید.', 'error');
      return false;
    }
    const target = users.find((u) => u.id === userId);
    if (!target) return false;

    setUsers((prev) => prev.filter((u) => u.id !== userId));
    addLog(
      'delete',
      'حذف کاربر پرسنل',
      'auth',
      'احراز هویت',
      userId,
      `کاربر «${target.name}» (${target.roleTitle}) از لیست پرسنل حذف گردید.`
    );
    showToast(`کاربر «${target.name}» از لیست پرسنل حذف شد.`, 'info');
    return true;
  };

  const updateSettings = (newSettings: SystemSettings) => {
    setSettings(newSettings);
    addLog(
      'update',
      'ویرایش تنظیمات',
      'settings',
      'تنظیمات سیستم',
      'settings-1',
      'تنظیمات عمومی شهربازی و فاکتور به‌روزرسانی شد.'
    );
    showToast('تنظیمات سیستم با موفقیت ذخیره شد.');
  };

  // SESSION LOGIC

  const startNewSession = (
    firstName: string,
    lastName: string,
    phone?: string,
    notes?: string,
    explicitCustomerId?: string,
    options?: {
      sendWelcomeSms?: boolean;
      customWelcomeText?: string;
    }
  ): Session => {
    const now = new Date();
    const cleanFirstName = firstName.trim();
    const cleanLastName = lastName.trim();
    const fullName = `${cleanFirstName} ${cleanLastName}`.trim();

    const normalizedPhone = phone ? normalizeIranianMobile(phone) : '';

    // Customer matching rule:
    // If phone is identical, it's the SAME customer returning.
    // If phone is different (even with identical first & last name like two "Ali Rezaei"),
    // it is a NEW customer with a similar name who gets their own distinct customerCode!
    let matchedCustomer: Customer | undefined;
    if (explicitCustomerId) {
      matchedCustomer = customers.find((c) => c.id === explicitCustomerId);
    } else if (normalizedPhone) {
      matchedCustomer = customers.find((c) => c.phone && normalizeIranianMobile(c.phone) === normalizedPhone);
    }

    const maxCode = customers.reduce((max, c) => Math.max(max, c.customerCode || 1000), 1000);
    const assignedCode = matchedCustomer?.customerCode || maxCode + 1;

    let customerId = matchedCustomer?.id;
    if (!matchedCustomer && cleanLastName) {
      // Auto register as a new customer with their own unique customerCode
      const newCust: Customer = {
        id: `c-${Date.now()}`,
        customerCode: assignedCode,
        firstName: cleanFirstName,
        lastName: cleanLastName,
        phone: normalizedPhone,
        membershipDate: getPersianDate(now),
        totalVisits: 1,
        totalSpent: 0,
        balanceDebt: 0,
        notes: notes || '',
        createdAt: now.toISOString(),
      };
      setCustomers((prev) => [newCust, ...prev]);
      customerId = newCust.id;

      // بررسی و ارسال پیامک خوش‌آمدگویی (سامانه SMS.ir)
      const shouldSend = options?.sendWelcomeSms !== undefined ? options.sendWelcomeSms : smsSettings.isWelcomeSmsEnabled;
      if (shouldSend && normalizedPhone && isValidIranianMobile(normalizedPhone)) {
        sendCustomerSms(newCust, 'welcome', options?.customWelcomeText).then((res) => {
          if (res.success) {
            showToast(`📩 پیامک خوش‌آمدگویی به شماره ${normalizedPhone} ارسال شد.`, 'info');
          } else {
            console.warn('Welcome SMS failed:', res.message);
            showToast(`⚠️ ارسال پیامک خوش‌آمدگویی انجام نشد (${res.message})`, 'error');
          }
        });
      }
    } else if (matchedCustomer) {
      // اگر کاربر گزینه ارسال پیامک را انتخاب کرده بود
      if (options?.sendWelcomeSms && matchedCustomer.phone && isValidIranianMobile(matchedCustomer.phone)) {
        sendCustomerSms(matchedCustomer, 'welcome', options?.customWelcomeText).then((res) => {
          if (res.success) {
            showToast(`📩 پیامک به شماره ${matchedCustomer!.phone} ارسال شد.`, 'info');
          }
        });
      }
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === matchedCustomer!.id ? { ...c, totalVisits: c.totalVisits + 1 } : c
        )
      );
    }

    // Determine next unique session ID number
    const maxSessionNumber = sessions.reduce((max, s) => Math.max(max, s.sessionIdNumber || 0), 10240);
    const sessionIdNumber = maxSessionNumber + 1;

    const newSession: Session = {
      id: `s-${sessionIdNumber}`,
      sessionIdNumber,
      customerId,
      customerCode: assignedCode,
      customerName: fullName,
      customerPhone: phone?.trim(),
      isWalkIn: false,
      status: 'ACTIVE',
      startTime: now.toISOString(),
      items: [],
      notes,
      totalAmount: 0,
      discountAmount: 0,
      taxAmount: 0,
      finalAmount: 0,
      operatorName: currentUser.name,
      createdAt: now.toISOString(),
    };

    setSessions((prev) => [newSession, ...prev]);

    const customerDesc = matchedCustomer
      ? `مشتری باسابقه (کد: ${matchedCustomer.customerCode})`
      : `مشتری جدید (کد: ${assignedCode})`;

    addLog(
      'create',
      'شروع جلسه جدید',
      'sessions',
      'جلسات مشتریان',
      newSession.id,
      `جلسه جدید با شناسه #${sessionIdNumber} برای مشتری «${fullName}» [${customerDesc}] آغاز شد.`
    );

    showToast(
      matchedCustomer
        ? `جلسه #${sessionIdNumber} برای ${fullName} (مراجعه مجدد · کد: ${matchedCustomer.customerCode}) ایجاد شد.`
        : `جلسه #${sessionIdNumber} برای مشتری جدید «${fullName}» (کد: ${assignedCode}) با موفقیت ایجاد شد.`
    );
    return newSession;
  };

  const startWalkInSession = (): Session => {
    const now = new Date();
    const maxSessionNumber = sessions.reduce((max, s) => Math.max(max, s.sessionIdNumber || 0), 10240);
    const sessionIdNumber = maxSessionNumber + 1;

    const walkInSessions = sessions.filter((s) => s.isWalkIn);
    const maxWalkInNumber = walkInSessions.reduce((max, s) => Math.max(max, s.walkInNumber || 0), 1040);
    const walkInNumber = maxWalkInNumber + 1;

    const newSession: Session = {
      id: `s-${sessionIdNumber}`,
      sessionIdNumber,
      customerName: `مشتری گذری #${walkInNumber}`,
      isWalkIn: true,
      walkInNumber,
      status: 'ACTIVE',
      startTime: now.toISOString(),
      items: [],
      totalAmount: 0,
      discountAmount: 0,
      taxAmount: 0,
      finalAmount: 0,
      operatorName: currentUser.name,
      createdAt: now.toISOString(),
    };

    setSessions((prev) => [newSession, ...prev]);

    addLog(
      'create',
      'مشتری گذری سریع',
      'sessions',
      'جلسات مشتریان',
      newSession.id,
      `جلسه سریع برای «مشتری گذری #${walkInNumber}» با شناسه #${sessionIdNumber} ثبت گردید.`
    );

    showToast(`مشتری گذری #${walkInNumber} ثبت شد.`);
    return newSession;
  };

  const recalculateSessionTotals = (items: SessionItem[]): { total: number; tax: number; final: number } => {
    const total = items.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    const tax = settings.isTaxActive ? Math.round((total * settings.taxRatePercent) / 100) : 0;
    return {
      total,
      tax,
      final: total + tax,
    };
  };

  const addActivityToSession = (
    sessionId: string,
    gameId: string,
    quantity: number,
    tariffId?: string,
    startTimerNow = false,
    durationMinutes?: number,
    customManualPrice?: number,
    playerCount?: number,
    customExtraPersonPrice?: number
  ) => {
    const game = games.find((g) => g.id === gameId);
    if (!game) {
      showToast('بازی مورد نظر یافت نشد.', 'error');
      return;
    }

    const tariff = tariffId && game.tariffs ? game.tariffs.find((t) => t.id === tariffId) : null;
    const basePlayers = tariff?.basePlayers || game.basePlayers || 2;
    const finalPlayerCount = playerCount || basePlayers;
    const extraPersonsCount = Math.max(0, finalPlayerCount - basePlayers);
    const extraPersonPriceSnapshot =
      customExtraPersonPrice !== undefined
        ? customExtraPersonPrice
        : (tariff?.extraPersonPrice ?? game.extraPersonPrice ?? 0);

    const priceResult = PricingEngine.calculateGamePrice(
      game,
      quantity,
      durationMinutes,
      tariffId,
      new Date(),
      finalPlayerCount,
      extraPersonPriceSnapshot
    );

    const isManual = customManualPrice !== undefined && customManualPrice >= 0;
    const baseUnitPrice = isManual ? customManualPrice : priceResult.unitPrice;
    const effectiveUnitPrice = baseUnitPrice + extraPersonsCount * extraPersonPriceSnapshot;
    const finalTotalPrice = isManual ? effectiveUnitPrice * Math.max(1, quantity) : priceResult.totalPrice;
    const finalTariffName = isManual ? 'نرخ دستی / توافقی' : priceResult.tariffName;

    const now = Date.now();
    const isTimed =
      startTimerNow ||
      ['per_15min', 'per_30min', 'per_minute', 'per_hour', 'custom'].includes(game.pricingModel) ||
      String(game.pricingModel).includes('min') ||
      String(game.pricingModel).includes('hour');

    let unitTitle = priceResult.unitTitle;
    if (isManual) {
      if (game.pricingModel === 'per_hour') unitTitle = 'ساعت';
      else if (game.pricingModel === 'per_15min') unitTitle = '۱۵ دقیقه';
      else if (game.pricingModel === 'per_minute') unitTitle = 'دقیقه';
      else if (game.pricingModel === 'custom' || game.pricingModel === 'per_30min') unitTitle = '۳۰ دقیقه';
      else unitTitle = 'سفارشی';
    }

    const shouldRunTimer = Boolean(startTimerNow || (isTimed && startTimerNow));

    const newItem: SessionItem = {
      id: `si-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sessionId,
      type: 'game',
      itemId: game.id,
      name: game.name,
      unit: unitTitle,
      quantity: Math.max(1, quantity),
      unitPriceSnapshot: baseUnitPrice,
      appliedTariffName: finalTariffName,
      totalPrice: finalTotalPrice,
      startTime: new Date(now).toISOString(),
      durationMinutes: durationMinutes || (isTimed && !shouldRunTimer ? (game.pricingModel === 'per_hour' ? 60 : 30) : undefined),
      isTimerRunning: shouldRunTimer,
      timerStartedAt: shouldRunTimer ? now : undefined,
      accumulatedSeconds: 0,
      playerCount: finalPlayerCount,
      basePlayers,
      extraPersonsCount,
      extraPersonPriceSnapshot,
      playerHistory: [
        {
          atSeconds: 0,
          playerCount: finalPlayerCount,
          extraPersonsCount,
          at: new Date(now).toISOString(),
        },
      ],
    };

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const updatedItems = [...s.items, newItem];
        const { total, tax, final } = recalculateSessionTotals(updatedItems);
        return {
          ...s,
          items: updatedItems,
          totalAmount: total,
          taxAmount: tax,
          finalAmount: Math.max(0, final - s.discountAmount),
        };
      })
    );

    addLog(
      'update',
      'افزودن بازی به جلسه',
      'sessions',
      'جلسات مشتریان',
      sessionId,
      `افزودن «${game.name}» (${newItem.quantity} ${newItem.unit} - ${finalPlayerCount} نفره${
        extraPersonsCount > 0 ? ` شامل ${extraPersonsCount} نفر اضافه به مبلغ هر نفر ${extraPersonPriceSnapshot.toLocaleString()} ت` : ''
      }) به جلسه ${sessionId} - تعرفه: ${priceResult.tariffName}`
    );

    showToast(
      `بازی «${game.name}» (${finalPlayerCount} نفره${extraPersonsCount > 0 ? ` - شامل ${extraPersonsCount} نفر اضافه` : ''}) با موفقیت اضافه شد.`
    );
  };

  const updateItemPlayerCount = (
    sessionId: string,
    itemId: string,
    newCountOrDelta: number,
    isDelta = false
  ) => {
    let updatedItemName = '';
    let updatedPlayerCount = 2;
    let updatedExtraCount = 0;
    let appliedExtraPrice = 0;
    let itemFound = false;

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const updatedItems = s.items.map((item) => {
          if (item.id !== itemId) return item;
          itemFound = true;
          updatedItemName = item.name;
          const game = games.find((g) => g.id === item.itemId);
          const basePlayers = item.basePlayers || game?.basePlayers || 2;
          const currentCount = item.playerCount || basePlayers;
          const targetCount = isDelta ? Math.max(1, currentCount + newCountOrDelta) : Math.max(1, newCountOrDelta);

          const extraCount = Math.max(0, targetCount - basePlayers);
          const extraPrice =
            item.extraPersonPriceSnapshot !== undefined
              ? item.extraPersonPriceSnapshot
              : (game?.extraPersonPrice ?? 40000);

          updatedPlayerCount = targetCount;
          updatedExtraCount = extraCount;
          appliedExtraPrice = extraPrice;

          const effectiveUnitPrice = item.unitPriceSnapshot + extraCount * extraPrice;

          // آیا این فعالیت زمان‌دار است و تایمرش حرکت کرده؟ در این صورت تغییر نفرات فقط از «همین لحظه» اعمال می‌شود
          const elapsedSeconds = PricingEngine.getElapsedSeconds(item);
          const isSegmented =
            PricingEngine.isTimeBasedModel(game?.pricingModel) && (item.isTimerRunning || elapsedSeconds > 0);

          if (isSegmented) {
            const prevHistory: PlayerChange[] =
              item.playerHistory && item.playerHistory.length > 0
                ? [...item.playerHistory]
                : [
                    {
                      atSeconds: 0,
                      playerCount: currentCount,
                      extraPersonsCount: Math.max(0, currentCount - basePlayers),
                      at: item.startTime || new Date().toISOString(),
                    },
                  ];
            const last = prevHistory[prevHistory.length - 1];
            const change: PlayerChange = {
              atSeconds: elapsedSeconds,
              playerCount: targetCount,
              extraPersonsCount: extraCount,
              at: new Date().toISOString(),
            };
            // اگر در همان لحظه چند بار زده شد، آخرین مقدار جایگزین شود
            if (last && Math.abs(last.atSeconds - elapsedSeconds) < 1) {
              prevHistory[prevHistory.length - 1] = change;
            } else {
              prevHistory.push(change);
            }

            const updated: SessionItem = {
              ...item,
              playerCount: targetCount,
              basePlayers,
              extraPersonsCount: extraCount,
              extraPersonPriceSnapshot: extraPrice,
              playerHistory: prevHistory,
            };

            // برای تایمر متوقف‌شده، قیمت ثابت‌شده با همان تاریخچه دوباره محاسبه می‌شود (تغییر از این به بعد اثر دارد)
            if (!item.isTimerRunning) {
              const mins = Math.max(1, item.durationMinutes ?? Math.round(elapsedSeconds / 60));
              updated.totalPrice = PricingEngine.computeTimedTotal(updated, game, mins);
            }
            return updated;
          }

          // فعالیت‌های غیر زمان‌دار (مثلاً هر دست): همان محاسبه‌ی قبلی
          let newTotalPrice = item.totalPrice;
          if (game) {
            const calc = PricingEngine.calculateGamePrice(
              game,
              item.quantity,
              item.durationMinutes,
              undefined,
              new Date(),
              targetCount,
              extraPrice
            );
            newTotalPrice = calc.totalPrice;
          } else {
            newTotalPrice = effectiveUnitPrice * Math.max(1, item.quantity);
          }

          return {
            ...item,
            playerCount: targetCount,
            basePlayers,
            extraPersonsCount: extraCount,
            extraPersonPriceSnapshot: extraPrice,
            totalPrice: newTotalPrice,
            playerHistory: [
              {
                atSeconds: 0,
                playerCount: targetCount,
                extraPersonsCount: extraCount,
                at: new Date().toISOString(),
              },
            ],
          };
        });

        const { total, tax, final } = recalculateSessionTotals(updatedItems);
        return {
          ...s,
          items: updatedItems,
          totalAmount: total,
          taxAmount: tax,
          finalAmount: Math.max(0, final - s.discountAmount),
        };
      })
    );

    if (itemFound) {
      addLog(
        'update',
        'تغییر تعداد نفرات بازی',
        'sessions',
        'جلسات مشتریان',
        sessionId,
        `تعداد نفرات بازی «${updatedItemName}» در جلسه ${sessionId} به ${updatedPlayerCount} نفر تغییر یافت (${
          updatedExtraCount > 0
            ? `شامل ${updatedExtraCount} نفر اضافه به مبلغ هر نفر ${appliedExtraPrice.toLocaleString()} تومان`
            : 'نرخ پایه'
        }).`
      );

      showToast(
        `نفرات «${updatedItemName}» به ${updatedPlayerCount} نفر تغییر یافت ${
          updatedExtraCount > 0 ? `(نرخ نفر اضافه: ${appliedExtraPrice.toLocaleString()} ت اعمال شد)` : '(نرخ پایه)'
        }`,
        'info'
      );
    }
  };

  const addProductToSession = (sessionId: string, productId: string, quantity: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) {
      showToast('محصول مورد نظر یافت نشد.', 'error');
      return;
    }

    if (quantity <= 0) {
      showToast('تعداد محصول باید حداقل ۱ باشد.', 'warning');
      return;
    }

    const totalPrice = product.price * quantity;
    const newItem: SessionItem = {
      id: `si-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sessionId,
      type: product.department === 'store' ? 'product' : 'food',
      itemId: product.id,
      name: product.name,
      unit: 'عدد',
      quantity,
      unitPriceSnapshot: product.price,
      totalPrice,
    };

    // Decrement stock (if not unlimited)
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              stockQuantity: p.isUnlimited ? p.stockQuantity : Math.max(0, p.stockQuantity - quantity),
            }
          : p
      )
    );

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const updatedItems = [...s.items, newItem];
        const { total, tax, final } = recalculateSessionTotals(updatedItems);
        return {
          ...s,
          items: updatedItems,
          totalAmount: total,
          taxAmount: tax,
          finalAmount: Math.max(0, final - s.discountAmount),
        };
      })
    );

    addLog(
      'update',
      'افزودن خوراکی به جلسه',
      'sessions',
      'بوفه و جلسات',
      sessionId,
      `افزودن ${quantity} عدد «${product.name}» به مبلغ ${totalPrice.toLocaleString()} تومان`
    );

    showToast(`«${product.name}» به صورتحساب جلسه اضافه شد.`);
  };

  const startItemTimer = (sessionId: string, itemId: string) => {
    const now = Date.now();
    let wasPaused = false;
    let prevMinutes = 0;

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          items: s.items.map((item) => {
            if (item.id !== itemId) return item;

            // Preserve previously accumulated seconds so resuming doesn't reset the timer!
            const prevSecs =
              item.accumulatedSeconds !== undefined
                ? item.accumulatedSeconds
                : item.durationMinutes
                ? item.durationMinutes * 60
                : 0;

            if (prevSecs > 0) {
              wasPaused = true;
              prevMinutes = Math.round(prevSecs / 60);
            }

            return {
              ...item,
              isTimerRunning: true,
              timerStartedAt: now,
              accumulatedSeconds: prevSecs,
              startTime: item.startTime || new Date(now).toISOString(),
            };
          }),
        };
      })
    );

    addLog(
      'start_timer',
      wasPaused ? 'ادامه تایمر بازی' : 'شروع تایمر بازی',
      'sessions',
      'جلسات مشتریان',
      sessionId,
      wasPaused
        ? `تایمر بازی در جلسه ${sessionId} از زمان قبلی (${prevMinutes} دقیقه) ادامه یافت (بدون ریست).`
        : `تایمر فعالیت در جلسه ${sessionId} فعال شد.`
    );
    showToast(wasPaused ? `تایمر از دقیقه ${prevMinutes} ادامه یافت.` : 'تایمر با موفقیت شروع شد.');
  };

  const stopItemTimer = (sessionId: string, itemId: string) => {
    const now = Date.now();
    let itemName = '';
    let totalMinutes = 0;

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const updatedItems = s.items.map((item) => {
          if (item.id !== itemId) return item;
          itemName = item.name;
          const game = games.find((g) => g.id === item.itemId);
          if (game) {
            const finalized = PricingEngine.finalizeTimedItem(item, game, now);
            totalMinutes = finalized.durationMinutes || 0;
            return finalized;
          }

          const currentRunSeconds = item.timerStartedAt
            ? Math.max(0, Math.floor((now - item.timerStartedAt) / 1000))
            : 0;
          const accumulated =
            item.accumulatedSeconds !== undefined
              ? item.accumulatedSeconds
              : item.durationMinutes
              ? item.durationMinutes * 60
              : 0;
          const totalElapsedSecs = accumulated + currentRunSeconds;
          const mins = Math.max(1, Math.round(totalElapsedSecs / 60));
          totalMinutes = mins;

          return {
            ...item,
            isTimerRunning: false,
            timerStartedAt: undefined,
            accumulatedSeconds: totalElapsedSecs,
            durationMinutes: mins,
            endTime: new Date(now).toISOString(),
          };
        });

        const { total, tax, final } = recalculateSessionTotals(updatedItems);
        return {
          ...s,
          items: updatedItems,
          totalAmount: total,
          taxAmount: tax,
          finalAmount: Math.max(0, final - s.discountAmount),
        };
      })
    );

    addLog(
      'stop_timer',
      'توقف تایمر بازی',
      'sessions',
      'جلسات مشتریان',
      sessionId,
      `تایمر بازی «${itemName}» در جلسه ${sessionId} متوقف شد (مدت کل: ${totalMinutes} دقیقه).`
    );
    showToast(`تایمر متوقف شد (${totalMinutes} دقیقه ذخیره گردید).`);
  };

  const resetItemTimer = (sessionId: string, itemId: string) => {
    let itemName = '';
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const updatedItems = s.items.map((item) => {
          if (item.id !== itemId) return item;
          itemName = item.name;
          const game = games.find((g) => g.id === item.itemId);
          const basePrice = game ? game.basePrice : item.unitPriceSnapshot;
          return {
            ...item,
            isTimerRunning: false,
            timerStartedAt: undefined,
            accumulatedSeconds: 0,
            durationMinutes: 0,
            totalPrice: basePrice,
            endTime: undefined,
            // با صفر شدن تایمر، تاریخچه‌ی نفرات هم از نو شروع می‌شود
            playerHistory: [
              {
                atSeconds: 0,
                playerCount: item.playerCount || item.basePlayers || game?.basePlayers || 2,
                extraPersonsCount: item.extraPersonsCount ?? 0,
                at: new Date().toISOString(),
              },
            ],
          };
        });

        const { total, tax, final } = recalculateSessionTotals(updatedItems);
        return {
          ...s,
          items: updatedItems,
          totalAmount: total,
          taxAmount: tax,
          finalAmount: Math.max(0, final - s.discountAmount),
        };
      })
    );

    addLog(
      'update',
      'صفر کردن تایمر بازی',
      'sessions',
      'جلسات مشتریان',
      sessionId,
      `تایمر بازی «${itemName}» در جلسه ${sessionId} به صفر بازنشانی شد.`
    );
    showToast(`تایمر «${itemName}» به صفر بازنشانی شد.`, 'info');
  };

  const removeItemFromSession = (sessionId: string, itemId: string) => {
    let removedItem: SessionItem | undefined;

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        removedItem = s.items.find((item) => item.id === itemId);
        const updatedItems = s.items.filter((item) => item.id !== itemId);
        const { total, tax, final } = recalculateSessionTotals(updatedItems);
        return {
          ...s,
          items: updatedItems,
          totalAmount: total,
          taxAmount: tax,
          finalAmount: Math.max(0, final - s.discountAmount),
        };
      })
    );

    // Restore stock if food or store product
    if (removedItem && (removedItem.type === 'food' || removedItem.type === 'product')) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === removedItem!.itemId
            ? { ...p, stockQuantity: p.stockQuantity + (removedItem!.quantity || 1) }
            : p
        )
      );
    }

    if (removedItem) {
      addLog(
        'delete',
        'حذف آیتم از جلسه',
        'sessions',
        'جلسات مشتریان',
        sessionId,
        `حذف «${removedItem.name}» از جلسه ${sessionId}`
      );
      showToast(`«${removedItem.name}» از جلسه حذف شد.`, 'info');
    }
  };

  // CUSTOMER LOYALTY CARD (کارت وفاداری ۱۰ فعالیته)

  const addLoyaltyActivity = (
    customerId: string,
    gameId: string,
    gameName: string,
    quantity = 1,
    sessionId?: string
  ) => {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return;

    const now = new Date();
    const today = getPersianDate(now);
    const timeStr = getTimeString(now);

    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;

        const currentCard: CustomerLoyaltyCard = c.loyaltyCard || {
          currentCycleActivities: [],
          earnedRewards: [],
        };

        const newEntries: LoyaltyActivityRecord[] = [];
        for (let i = 0; i < quantity; i++) {
          newEntries.push({
            id: `la-${Date.now()}-${Math.random().toString(36).substr(2, 5)}-${i}`,
            gameId,
            gameName,
            quantity: 1,
            date: today,
            time: timeStr,
            sessionId,
          });
        }

        const updatedActivities = [...currentCard.currentCycleActivities, ...newEntries];
        const updatedRewards = [...currentCard.earnedRewards];

        // If milestone of 10 reached and no pending unredeemed reward
        const unredeemedReward = updatedRewards.find((r) => !r.isRedeemed);
        if (updatedActivities.length >= 10 && !unredeemedReward) {
          const cycleTen = updatedActivities.slice(0, 10);
          const counts: Record<string, { count: number; gameId: string; gameName: string }> = {};

          cycleTen.forEach((act) => {
            const key = act.gameId || act.gameName;
            if (!counts[key]) {
              counts[key] = { count: 0, gameId: act.gameId, gameName: act.gameName };
            }
            counts[key].count += 1;
          });

          let topGame = { count: 0, gameId, gameName };
          Object.values(counts).forEach((item) => {
            if (item.count > topGame.count) {
              topGame = item;
            }
          });

          const cycleNum = updatedRewards.length + 1;
          const newReward: LoyaltyReward = {
            id: `lr-${Date.now()}`,
            cycleNumber: cycleNum,
            gameId: topGame.gameId,
            gameName: topGame.gameName,
            topGameCount: topGame.count,
            totalActivitiesCount: 10,
            earnedDate: today,
            earnedTime: timeStr,
            isRedeemed: false,
          };
          updatedRewards.push(newReward);

          addLog(
            'create',
            'تعلق جایزه کارت وفاداری',
            'customers',
            'باشگاه مشتریان و کارت وفاداری',
            c.id,
            `کارت وفاداری ۱۰ فعالیته برای «${c.firstName} ${c.lastName}» تکمیل شد! جایزه: ۱ بازی رایگان «${topGame.gameName}» (بیشترین بازی با ${topGame.count} بار انجام).`
          );

          showToast(
            `🎉 تبریک! کارت وفاداری ۱۰ فعالیته برای «${c.firstName} ${c.lastName}» تکمیل شد و جایزه ۱ دست رایگان «${topGame.gameName}» تعلق گرفت!`,
            'success'
          );

          // ارسال خودکار پیامک هدیه کارت وفاداری از طریق سامانه SMS.ir
          if (smsSettings.isLoyaltySmsEnabled && c.phone && isValidIranianMobile(c.phone)) {
            const loyaltySmsText = populateSmsTemplate(smsSettings.loyaltySmsTemplate, {
              name: `${c.firstName} ${c.lastName}`,
              game: topGame.gameName,
              club: settings.parkName || 'Atom Game Club',
              code: c.customerCode,
              phone: settings.parkPhone || '',
            });
            sendCustomerSms(c, 'loyalty', loyaltySmsText).then((res) => {
              if (res.success) {
                showToast(`📩 پیامک جایزه کارت وفاداری به شماره ${c.phone} ارسال شد 🎁`, 'info');
              }
            });
          }
        } else {
          showToast(
            `فعالیت («${gameName}») در کارت وفاداری «${c.firstName} ${c.lastName}» ثبت شد (${Math.min(10, updatedActivities.length)} از ۱۰).`,
            'info'
          );
        }

        return {
          ...c,
          loyaltyCard: {
            currentCycleActivities: updatedActivities,
            earnedRewards: updatedRewards,
          },
        };
      })
    );
  };

  const redeemLoyaltyReward = (customerId: string, rewardId?: string, notes?: string) => {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer || !customer.loyaltyCard) return;

    const now = new Date();
    const today = getPersianDate(now);
    const timeStr = getTimeString(now);

    let targetReward = rewardId
      ? customer.loyaltyCard.earnedRewards.find((r) => r.id === rewardId && !r.isRedeemed)
      : customer.loyaltyCard.earnedRewards.find((r) => !r.isRedeemed);

    // If no reward in array but customer has >= 10 activities, synthesize it from top played game
    if (!targetReward && (customer.loyaltyCard.currentCycleActivities?.length || 0) >= 10) {
      const cycleTen = customer.loyaltyCard.currentCycleActivities.slice(0, 10);
      const counts: Record<string, { count: number; gameId: string; gameName: string }> = {};
      cycleTen.forEach((act) => {
        const key = act.gameId || act.gameName;
        if (!counts[key]) counts[key] = { count: 0, gameId: act.gameId, gameName: act.gameName };
        counts[key].count += 1;
      });
      let top = { count: 0, gameId: 'g-1', gameName: 'بازی' };
      Object.values(counts).forEach((item) => {
        if (item.count > top.count) top = item;
      });

      targetReward = {
        id: `lr-${Date.now()}`,
        cycleNumber: (customer.loyaltyCard.earnedRewards?.length || 0) + 1,
        gameId: top.gameId,
        gameName: top.gameName,
        topGameCount: top.count,
        totalActivitiesCount: 10,
        earnedDate: today,
        earnedTime: timeStr,
        isRedeemed: true,
        redeemedDate: today,
        redeemedTime: timeStr,
        redeemedBy: currentUser.name,
        notes: notes || 'ثبت و تحویل جایزه توسط اپراتور',
      };

      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== customerId || !c.loyaltyCard) return c;
          return {
            ...c,
            loyaltyCard: {
              currentCycleActivities: c.loyaltyCard.currentCycleActivities.slice(10),
              earnedRewards: [targetReward!, ...(c.loyaltyCard.earnedRewards || [])],
            },
          };
        })
      );
    } else if (targetReward) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== customerId || !c.loyaltyCard) return c;

          const updatedRewards = c.loyaltyCard.earnedRewards.map((r) => {
            if (r.id === targetReward!.id) {
              return {
                ...r,
                isRedeemed: true,
                redeemedDate: today,
                redeemedTime: timeStr,
                redeemedBy: currentUser.name,
                notes: notes || 'ثبت و تحویل جایزه توسط اپراتور',
              };
            }
            return r;
          });

          // Consume 10 activities from currentCycleActivities
          const remainingActivities = c.loyaltyCard.currentCycleActivities.slice(10);

          return {
            ...c,
            loyaltyCard: {
              currentCycleActivities: remainingActivities,
              earnedRewards: updatedRewards,
            },
          };
        })
      );
    } else {
      showToast('جایزه استفاده‌نشده‌ای برای این مشتری یافت نشد.', 'warning');
      return;
    }

    addLog(
      'update',
      'استفاده از جایزه وفاداری',
      'customers',
      'باشگاه مشتریان و کارت وفاداری',
      customerId,
      `جایزه دوره #${targetReward.cycleNumber} («۱ دست رایگان ${targetReward.gameName}») برای «${customer.firstName} ${customer.lastName}» توسط ${currentUser.name} تحویل و ثبت شد.`
    );

    showToast(
      `🎁 جایزه ۱ دست رایگان «${targetReward.gameName}» برای «${customer.firstName} ${customer.lastName}» تحویل و کارت برای دوره بعد آماده شد!`,
      'success'
    );
  };

  const checkoutSession = (
    sessionId: string,
    discount: number,
    paymentMethod: PaymentMethod,
    paidAmount: number,
    splitDetails?: { cash?: number; pos?: number; transfer?: number; posDeviceId?: string },
    notes?: string,
    posDeviceId?: string,
    overrideCustomerId?: string,
    creditSplits?: CreditSplitEntry[]
  ): Invoice => {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) {
      throw new Error('جلسه یافت نشد');
    }

    const now = new Date();
    const maxInvNumber = invoices.reduce((max, inv) => Math.max(max, inv.invoiceNumber || 0), 10045);
    const invoiceNumber = maxInvNumber + 1;

    // Resolve target customer (current or overridden for ledger)
    const effectiveCustomerId = overrideCustomerId || session.customerId;
    const targetCustomer = effectiveCustomerId ? customers.find((c) => c.id === effectiveCustomerId) : undefined;
    const customerName = targetCustomer
      ? `${targetCustomer.firstName} ${targetCustomer.lastName}`
      : session.customerName;
    const customerCode = targetCustomer?.customerCode || session.customerCode;
    const customerPhone = targetCustomer?.phone || session.customerPhone;

    // Finalize any items with running timers so live duration and price are locked in
    const finalizedItems = session.items.map((item) => {
      if (item.isTimerRunning && item.timerStartedAt) {
        const game = games.find((g) => g.id === item.itemId);
        if (game) {
          return PricingEngine.finalizeTimedItem(item, game, now.getTime());
        }
      }
      return item;
    });

    // Subtotals breakdown
    const subtotalGames = finalizedItems
      .filter((i) => i.type === 'game')
      .reduce((sum, i) => sum + i.totalPrice, 0);

    const subtotalFood = finalizedItems
      .filter((i) => i.type === 'food')
      .reduce((sum, i) => sum + i.totalPrice, 0);

    const subtotalOther = finalizedItems
      .filter((i) => i.type !== 'game' && i.type !== 'food')
      .reduce((sum, i) => sum + i.totalPrice, 0);

    const rawTotal = subtotalGames + subtotalFood + subtotalOther;
    const finalDiscount = Math.min(rawTotal, Math.max(0, discount));
    const taxableAmount = Math.max(0, rawTotal - finalDiscount);
    const taxRate = settings.isTaxActive ? settings.taxRatePercent : 0;
    const taxAmount = Math.round((taxableAmount * taxRate) / 100);
    const totalAmount = taxableAmount + taxAmount;

    const actualPaid = Math.min(totalAmount, Math.max(0, paidAmount));
    const balanceDue = totalAmount - actualPaid;
    const isFullyPaid = balanceDue <= 0;

    const paymentMethodTitles: Record<PaymentMethod, string> = {
      cash: 'نقدی',
      pos: 'کارتخوان (POS)',
      transfer: 'کارت به کارت / انتقال',
      split: 'پرداخت ترکیبی',
      credit: 'نسیه (حساب دفتری مشتری)',
      other: 'سایر روش‌ها',
    };

    const effectivePosDeviceId = posDeviceId || splitDetails?.posDeviceId;
    const selectedPosDevice = effectivePosDeviceId
      ? posDevices.find((p) => p.id === effectivePosDeviceId)
      : posDevices.find((p) => p.isDefault) || posDevices[0];
    const posDeviceName = selectedPosDevice ? selectedPosDevice.name : undefined;

    const hasMultiCreditSplit = creditSplits && creditSplits.length > 1;

    const newInvoice: Invoice = {
      id: `inv-${invoiceNumber}`,
      invoiceNumber,
      sessionId,
      customerId: effectiveCustomerId,
      customerCode,
      customerName,
      customerPhone,
      date: getPersianDate(now),
      time: getTimeString(now),
      subtotalGames,
      subtotalFood,
      subtotalOther,
      discount: finalDiscount,
      taxRate,
      taxAmount,
      totalAmount,
      paidAmount: actualPaid,
      balanceDue,
      status: isFullyPaid ? 'PAID' : 'DUE',
      paymentMethod,
      paymentMethodTitle: paymentMethodTitles[paymentMethod] || 'نامشخص',
      posDeviceId: selectedPosDevice?.id,
      posDeviceName,
      creditSplits: creditSplits && creditSplits.length > 0 ? creditSplits : undefined,
      paymentDetails: splitDetails
        ? {
            ...splitDetails,
            posDeviceId: selectedPosDevice?.id,
            posDeviceName,
          }
        : undefined,
      itemsSnapshot: JSON.parse(JSON.stringify(finalizedItems)),
      cashierName: currentUser.name,
      notes,
      createdAt: now.toISOString(),
    };

    // Update Session
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              customerId: effectiveCustomerId,
              customerCode,
              customerName,
              customerPhone,
              status: 'COMPLETED',
              endTime: now.toISOString(),
              invoiceId: newInvoice.id,
              discountAmount: finalDiscount,
              items: finalizedItems,
              totalAmount: rawTotal,
              taxAmount,
              finalAmount: totalAmount,
            }
          : s
      )
    );

    // Save Invoice
    setInvoices((prev) => [newInvoice, ...prev]);

    // Record Financial Transaction if money received
    if (actualPaid > 0) {
      const maxTx = transactions.reduce((max, t) => Math.max(max, t.transactionNumber || 0), 8020);
      const txNumber = maxTx + 1;
      const newTx: Transaction = {
        id: `tx-${txNumber}`,
        transactionNumber: txNumber,
        date: getPersianDate(now),
        time: getTimeString(now),
        type: 'payment',
        typeTitle: 'دریافت پرداخت صورتحساب',
        amount: actualPaid,
        paymentMethod,
        posDeviceId: selectedPosDevice?.id,
        posDeviceName,
        sessionId,
        invoiceId: newInvoice.id,
        customerId: effectiveCustomerId,
        customerName,
        recordedBy: currentUser.name,
        description: `تسویه فاکتور #${invoiceNumber} به مبلغ ${actualPaid.toLocaleString()} تومان (${newInvoice.paymentMethodTitle}${
          selectedPosDevice && (paymentMethod === 'pos' || splitDetails?.pos)
            ? ` - ${selectedPosDevice.name}`
            : ''
        })`,
        createdAt: now.toISOString(),
      };
      setTransactions((prev) => [newTx, ...prev]);
    }

    // Update Customer debt & total spent
    if (creditSplits && creditSplits.length > 0) {
      // Split debt among multiple customers
      setCustomers((prev) =>
        prev.map((c) => {
          const splitItem = creditSplits.find((cs) => cs.customerId === c.id);
          const isMainCustomer = c.id === effectiveCustomerId;
          const addedDebt = splitItem ? splitItem.amount : 0;
          const addedSpent = isMainCustomer ? actualPaid : 0;
          if (addedDebt === 0 && addedSpent === 0) return c;
          return {
            ...c,
            totalSpent: c.totalSpent + addedSpent,
            balanceDebt: c.balanceDebt + addedDebt,
          };
        })
      );
    } else if (effectiveCustomerId) {
      // Single customer debt
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== effectiveCustomerId) return c;
          return {
            ...c,
            totalSpent: c.totalSpent + actualPaid,
            balanceDebt: c.balanceDebt + balanceDue,
          };
        })
      );
    }

    // Automatically record played games on customer loyalty card
    if (effectiveCustomerId) {
      finalizedItems.forEach((item) => {
        if (item.type === 'game' && item.quantity > 0) {
          const itemGame = games.find((g) => g.id === item.itemId);
          const stamps = getLoyaltyStampsForItem(item, itemGame, settings.loyaltyStampRules);
          if (stamps > 0) {
            addLoyaltyActivity(effectiveCustomerId, item.itemId, item.name, stamps, sessionId);
          }
        }
      });
    }

    // Log Activity
    let ledgerNotice = '';
    if (hasMultiCreditSplit) {
      const splitDetailStr = creditSplits.map((cs) => `${cs.customerName}: ${cs.amount.toLocaleString()} ت`).join('، ');
      ledgerNotice = ` (نسیه بین ${creditSplits.length} نفر تقسیم شد: ${splitDetailStr})`;
    } else if (balanceDue > 0) {
      ledgerNotice = ` (مبلغ ${balanceDue.toLocaleString()} تومان نسیه به حساب دفتری «${customerName}» افزوده شد)`;
    }

    addLog(
      'checkout',
      'پایان جلسه و صدور فاکتور',
      'invoices',
      'صورتحساب‌ها',
      newInvoice.id,
      `جلسه #${session.sessionIdNumber} بسته شد. فاکتور #${invoiceNumber} صادر و روش پرداخت: ${newInvoice.paymentMethodTitle} ثبت گردید.${ledgerNotice}`
    );

    // If multi-credit split, log each debt assignment
    if (hasMultiCreditSplit) {
      creditSplits.forEach((cs) => {
        addLog(
          'create',
          'ثبت سهم نسیه مشتری',
          'customers',
          'دفتر نسیه',
          cs.customerId,
          `سهم نسیه به مبلغ ${cs.amount.toLocaleString()} تومان از فاکتور #${invoiceNumber} به حساب «${cs.customerName}» ثبت شد.`
        );
      });
    }

    showToast(
      hasMultiCreditSplit
        ? `فاکتور #${invoiceNumber} صادر شد و مبلغ ${balanceDue.toLocaleString()} تومان نسیه بین ${creditSplits.length} نفر تقسیم گردید.`
        : balanceDue > 0
        ? `فاکتور #${invoiceNumber} صادر و مبلغ ${balanceDue.toLocaleString()} تومان به عنوان نسیه در دفتر مشتری ثبت شد.`
        : `فاکتور #${invoiceNumber} برای ${customerName} با موفقیت صادر شد.`
    );
    return newInvoice;
  };

  const cancelSession = (sessionId: string, reason?: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;

    // Restore products stock
    session.items.forEach((item) => {
      if (item.type === 'food' || item.type === 'product') {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === item.itemId ? { ...p, stockQuantity: p.stockQuantity + (item.quantity || 1) } : p
          )
        );
      }
    });

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              status: 'CANCELLED',
              endTime: new Date().toISOString(),
              notes: s.notes ? `${s.notes} [لغو شد: ${reason || 'عدم استفاده'}]` : `لغو شد: ${reason || 'عدم استفاده'}`,
            }
          : s
      )
    );

    addLog(
      'delete',
      'لغو جلسه',
      'sessions',
      'جلسات مشتریان',
      sessionId,
      `جلسه #${session.sessionIdNumber} برای «${session.customerName}» لغو گردید. دلیل: ${reason || 'توسط اپراتور'}`
    );

    showToast(`جلسه #${session.sessionIdNumber} لغو شد.`, 'info');
  };

  const updateSessionNotes = (sessionId: string, notes: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, notes: notes.trim() } : s))
    );
    addLog(
      'update',
      'ویرایش یادداشت جلسه',
      'sessions',
      'جلسات مشتریان',
      sessionId,
      `یادداشت جلسه به‌روزرسانی شد: ${notes.trim() || 'بدون یادداشت'}`
    );
    showToast('یادداشت جلسه ذخیره شد.');
  };

  const updateSessionCustomer = (
    sessionId: string,
    firstName: string,
    lastName: string,
    phone?: string,
    customerId?: string,
    saveAsNewCustomer?: boolean
  ) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const fullName = `${cleanFirst} ${cleanLast}`.trim() || 'مشتری نامشخص';
    const cleanPhone = phone?.trim() || undefined;

    let targetCustomerId = customerId;
    let targetCustomerCode: number | undefined;

    // Check if phone matches an existing customer
    if (!targetCustomerId && cleanPhone) {
      const matchByPhone = customers.find((c) => c.phone && c.phone.trim() === cleanPhone);
      if (matchByPhone) {
        targetCustomerId = matchByPhone.id;
        targetCustomerCode = matchByPhone.customerCode;
      }
    }

    if (saveAsNewCustomer && !targetCustomerId && cleanFirst) {
      const newCustomer = addCustomer({
        firstName: cleanFirst,
        lastName: cleanLast,
        phone: cleanPhone || '',
        notes: `ثبت‌شده از طریق جلسه #${session.sessionIdNumber}`,
      });
      targetCustomerId = newCustomer.id;
      targetCustomerCode = newCustomer.customerCode;
    } else if (targetCustomerId && !targetCustomerCode) {
      const found = customers.find((c) => c.id === targetCustomerId);
      targetCustomerCode = found?.customerCode;
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              customerName: fullName,
              customerPhone: cleanPhone,
              customerId: targetCustomerId,
              customerCode: targetCustomerCode || s.customerCode,
              isWalkIn: false,
            }
          : s
      )
    );

    addLog(
      'update',
      'تغییر مشتری جلسه',
      'sessions',
      'جلسات مشتریان',
      sessionId,
      `مشتری جلسه #${session.sessionIdNumber} از «${session.customerName}» به «${fullName}» تغییر یافت.`
    );
    showToast(`جلسه به مشتری «${fullName}» اختصاص یافت.`);
  };

  const adjustInvoice = (
    invoiceId: string,
    reason: string,
    adjustmentAmount: number,
    isRefund: boolean,
    actionType: 'settle_debt' | 'discount' | 'refund' = isRefund ? 'refund' : 'settle_debt',
    paymentMethod: PaymentMethod = 'cash',
    posDeviceId?: string
  ) => {
    if (!canAccess(['admin', 'manager'])) {
      showToast('شما مجوز اصلاح فاکتور یا بازپرداخت را ندارید.', 'error');
      return;
    }

    const invoice = invoices.find((inv) => inv.id === invoiceId);
    if (!invoice) {
      showToast('فاکتور یافت نشد.', 'error');
      return;
    }

    if (adjustmentAmount <= 0) {
      showToast('مبلغ وارد شده باید بیشتر از صفر باشد.', 'warning');
      return;
    }

    const now = new Date();
    const todayStr = getPersianDate(now);
    const timeStr = getTimeString(now);
    const maxTx = transactions.reduce((max, t) => Math.max(max, t.transactionNumber || 0), 8030);
    const txNumber = maxTx + 1;

    const selectedPosDevice = posDeviceId ? posDevices.find((p) => p.id === posDeviceId) : undefined;
    const posDeviceName = selectedPosDevice ? `${selectedPosDevice.name} (${selectedPosDevice.bankName})` : undefined;

    const effectiveAction = isRefund ? 'refund' : actionType;

    let txType: TransactionType = 'invoice_adjustment';
    let txTitle = 'تعدیل فاکتور';
    let description = '';

    if (effectiveAction === 'settle_debt') {
      txType = 'debt_settlement';
      txTitle = 'کسر و تسویه بدهی فاکتور';
      description = `کسر بدهی فاکتور #${invoice.invoiceNumber}: مبلغ ${adjustmentAmount.toLocaleString()} تومان دریافت شد (${
        paymentMethod === 'pos' ? `کارتخوان ${posDeviceName || ''}` : paymentMethod === 'transfer' ? 'کارت به کارت' : 'نقدی'
      }). دلیل: ${reason}`;
    } else if (effectiveAction === 'discount') {
      txType = 'discount';
      txTitle = 'تخفیف روی فاکتور';
      description = `تخفیف روی فاکتور #${invoice.invoiceNumber} به مبلغ ${adjustmentAmount.toLocaleString()} تومان. دلیل: ${reason}`;
    } else {
      txType = 'refund';
      txTitle = 'بازپرداخت (Refund)';
      description = `بازپرداخت فاکتور #${invoice.invoiceNumber} به مبلغ ${adjustmentAmount.toLocaleString()} تومان. دلیل: ${reason}`;
    }

    // Create financial adjustment / collection transaction
    const newTx: Transaction = {
      id: `tx-${txNumber}`,
      transactionNumber: txNumber,
      date: todayStr,
      time: timeStr,
      type: txType,
      typeTitle: txTitle,
      amount: Math.abs(adjustmentAmount),
      paymentMethod: effectiveAction === 'settle_debt' ? paymentMethod : (invoice.paymentMethod || 'cash'),
      posDeviceId: effectiveAction === 'settle_debt' ? posDeviceId : undefined,
      posDeviceName: effectiveAction === 'settle_debt' ? posDeviceName : undefined,
      invoiceId: invoice.id,
      sessionId: invoice.sessionId,
      customerId: invoice.customerId,
      customerName: invoice.customerName,
      recordedBy: currentUser.name,
      description,
      createdAt: now.toISOString(),
    };

    setTransactions((prev) => [newTx, ...prev]);

    // Update invoice record without destroying historical snapshot
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== invoiceId) return inv;

        let newPaid = inv.paidAmount;
        let newTotal = inv.totalAmount;
        let newDiscount = inv.discount || 0;

        if (effectiveAction === 'settle_debt') {
          // کسر بدهی و دریافت وجه: پرداختی زیاد می‌شود و مانده بدهی کم می‌شود
          newPaid = inv.paidAmount + adjustmentAmount;
        } else if (effectiveAction === 'discount') {
          // تخفیف: مبلغ کل فاکتور کم می‌شود
          newTotal = Math.max(0, inv.totalAmount - adjustmentAmount);
          newDiscount += adjustmentAmount;
        } else {
          // بازپرداخت: پرداختی کم می‌شود
          newPaid = Math.max(0, inv.paidAmount - adjustmentAmount);
        }

        const newBalance = Math.max(0, newTotal - newPaid);
        const newStatus: InvoiceStatus = newBalance <= 0 ? 'PAID' : 'DUE';

        // Update creditSplits if present and customer debt was settled
        let updatedSplits = inv.creditSplits;
        if (effectiveAction === 'settle_debt' && inv.creditSplits && inv.creditSplits.length > 0) {
          let rem = adjustmentAmount;
          updatedSplits = inv.creditSplits.map((cs) => {
            if (rem <= 0) return cs;
            const deduct = Math.min(rem, cs.amount);
            rem -= deduct;
            return { ...cs, amount: Math.max(0, cs.amount - deduct) };
          });
        }

        const noteAppend = `کسر بدهی/تعدیل ${adjustmentAmount.toLocaleString()} ت (${todayStr} - ${currentUser.name})`;
        return {
          ...inv,
          isAdjusted: true,
          adjustmentReason: reason,
          totalAmount: newTotal,
          paidAmount: newPaid,
          discount: newDiscount,
          balanceDue: newBalance,
          status: newStatus,
          creditSplits: updatedSplits,
          notes: inv.notes ? `${inv.notes} | ${noteAppend}` : noteAppend,
        };
      })
    );

    // Update customer debt & totalSpent if linked
    if (invoice.customerId) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== invoice.customerId) return c;
          if (effectiveAction === 'settle_debt') {
            return {
              ...c,
              balanceDebt: Math.max(0, (c.balanceDebt || 0) - adjustmentAmount),
              totalSpent: (c.totalSpent || 0) + adjustmentAmount,
            };
          } else if (effectiveAction === 'discount') {
            return {
              ...c,
              balanceDebt: Math.max(0, (c.balanceDebt || 0) - Math.min(c.balanceDebt || 0, adjustmentAmount)),
            };
          }
          return c;
        })
      );
    }

    addLog(
      'adjustment',
      effectiveAction === 'refund'
        ? 'بازپرداخت به مشتری'
        : effectiveAction === 'settle_debt'
        ? 'کسر بدهی و تسویه فاکتور'
        : 'اصلاح و تخفیف فاکتور',
      'invoices',
      'صورتحساب‌ها',
      invoiceId,
      `فاکتور #${invoice.invoiceNumber} توسط ${currentUser.name} کسر/تعدیل شد. مبلغ: ${adjustmentAmount.toLocaleString()} تومان. علت: ${reason}`
    );

    showToast(
      effectiveAction === 'settle_debt'
        ? `مبلغ ${adjustmentAmount.toLocaleString()} تومان از بدهی فاکتور کسر شد و به فروش امروز اضافه گردید.`
        : 'اصلاح فاکتور با موفقیت در سیستم و لاگ حسابداری ثبت شد.'
    );
  };

  const addExpense = (
    title: string,
    category: ExpenseCategory,
    amount: number,
    paymentMethod: PaymentMethod,
    notes?: string
  ) => {
    const now = new Date();
    const categoryTitles: Record<ExpenseCategory, string> = {
      inventory: 'خرید مواد غذایی و بوفه',
      salary: 'حقوق و دستمزد',
      rent: 'اجاره بها',
      utilities: 'قبوض آب، برق و گاز',
      repairs: 'تعمیرات و نگهداری دستگاه‌ها',
      equipment: 'خرید تجهیزات و قطعات',
      marketing: 'تبلیغات و بازاریابی',
      other: 'سایر هزینه‌های جاری',
    };

    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      title,
      category,
      categoryTitle: categoryTitles[category] || 'سایر',
      amount,
      date: getPersianDate(now),
      time: getTimeString(now),
      paymentMethod,
      recordedBy: currentUser.name,
      notes,
      createdAt: now.toISOString(),
    };

    setExpenses((prev) => [newExpense, ...prev]);

    // Add transaction ledger entry
    const maxTx = transactions.reduce((max, t) => Math.max(max, t.transactionNumber || 0), 8035);
    const txNumber = maxTx + 1;

    const newTx: Transaction = {
      id: `tx-${txNumber}`,
      transactionNumber: txNumber,
      date: getPersianDate(now),
      time: getTimeString(now),
      type: 'expense',
      typeTitle: 'هزینه جاری',
      amount,
      paymentMethod,
      recordedBy: currentUser.name,
      description: `ثبت هزینه: ${title} (${newExpense.categoryTitle})`,
      createdAt: now.toISOString(),
    };

    setTransactions((prev) => [newTx, ...prev]);

    addLog(
      'create',
      'ثبت هزینه',
      'expenses',
      'هزینه‌ها و حسابداری',
      newExpense.id,
      `هزینه «${title}» به مبلغ ${amount.toLocaleString()} تومان ثبت گردید.`
    );

    showToast('هزینه جدید با موفقیت ثبت شد.');
  };

  // GAMES MANAGEMENT

  const addGameCategory = (label: string): CategoryItem => {
    const cleanLabel = label.trim();
    const existing = gameCategories.find(
      (c) => c.label.toLowerCase() === cleanLabel.toLowerCase()
    );
    if (existing) {
      return existing;
    }
    const newId = `cat_${Date.now()}`;
    const newCategory: CategoryItem = {
      id: newId,
      label: cleanLabel,
    };
    setGameCategories((prev) => [...prev, newCategory]);
    addLog(
      'create',
      'تعریف دسته‌بندی جدید بازی',
      'games',
      'مدیریت بازی‌ها',
      newId,
      `دسته‌بندی جدید «${cleanLabel}» ایجاد گردید.`
    );
    showToast(`دسته‌بندی جدید «${cleanLabel}» با موفقیت اضافه شد.`);
    return newCategory;
  };

  const deleteGameCategory = (categoryId: string) => {
    const target = gameCategories.find((c) => c.id === categoryId);
    if (!target) return;
    setGameCategories((prev) => prev.filter((c) => c.id !== categoryId));
    addLog(
      'delete',
      'حذف دسته‌بندی بازی',
      'games',
      'مدیریت بازی‌ها',
      categoryId,
      `دسته‌بندی «${target.label}» حذف شد.`
    );
    showToast(`دسته‌بندی «${target.label}» حذف شد.`, 'info');
  };

  const addPricingModel = (label: string, unitTitle?: string) => {
    const cleanLabel = label.trim();
    if (!cleanLabel) return DEFAULT_PRICING_MODELS[0];
    const existing = pricingModels.find(
      (m) => m.label.toLowerCase() === cleanLabel.toLowerCase()
    );
    if (existing) {
      return existing;
    }
    const newId = `pm_${Date.now()}`;
    const newModel: PricingModelItem = {
      id: newId,
      label: cleanLabel,
      unitTitle: unitTitle?.trim() || cleanLabel,
      isCustom: true,
    };
    setPricingModels((prev) => [...prev, newModel]);
    addLog(
      'create',
      'تعریف نوع محاسبه قیمت جدید',
      'games',
      'مدیریت بازی‌ها',
      newId,
      `نوع محاسبه قیمت جدید «${cleanLabel}» اضافه گردید.`
    );
    showToast(`نوع محاسبه جدید «${cleanLabel}» با موفقیت اضافه شد.`);
    return newModel;
  };

  const deletePricingModel = (modelId: string) => {
    const target = pricingModels.find((m) => m.id === modelId);
    if (!target) return;
    if (pricingModels.length <= 1) {
      showToast('حداقل یک نوع محاسبه قیمت باید در سیستم باقی بماند.', 'warning');
      return;
    }
    setPricingModels((prev) => prev.filter((m) => m.id !== modelId));
    addLog(
      'delete',
      'حذف نوع محاسبه قیمت',
      'games',
      'مدیریت بازی‌ها',
      modelId,
      `نوع محاسبه قیمت «${target.label}» حذف شد.`
    );
    showToast(`نوع محاسبه قیمت «${target.label}» حذف شد.`, 'info');
  };

  const resetPricingModels = () => {
    setPricingModels(DEFAULT_PRICING_MODELS);
    showToast('لیست انواع محاسبه به تنظیمات پیش‌فرض بازگردانی شد.', 'info');
  };

  const addGame = (gameData: Omit<Game, 'id'>) => {
    const newId = `g-${Date.now()}`;
    const newGame: Game = {
      ...gameData,
      id: newId,
    };
    setGames((prev) => [newGame, ...prev]);
    addLog(
      'create',
      'تعریف بازی جدید',
      'games',
      'مدیریت بازی‌ها',
      newId,
      `بازی «${newGame.name}» با کد ${newGame.code} و نرخ پایه ${newGame.basePrice.toLocaleString()} تومان تعریف شد.`
    );
    showToast(`بازی «${newGame.name}» افزوده شد.`);
  };

  const updateGame = (updatedGame: Game) => {
    const oldGame = games.find((g) => g.id === updatedGame.id);
    setGames((prev) => prev.map((g) => (g.id === updatedGame.id ? updatedGame : g)));

    addLog(
      'update',
      'ویرایش مشخصات یا نرخ بازی',
      'games',
      'مدیریت بازی‌ها',
      updatedGame.id,
      `مشخصات بازی «${updatedGame.name}» به‌روزرسانی شد.`,
      oldGame ? `قیمت قدیم: ${oldGame.basePrice.toLocaleString()}` : undefined,
      `قیمت جدید: ${updatedGame.basePrice.toLocaleString()}`
    );
    showToast(`بازی «${updatedGame.name}» به‌روزرسانی شد.`);
  };

  const deleteGame = (gameId: string) => {
    const game = games.find((g) => g.id === gameId);
    if (!game) return;
    setGames((prev) => prev.filter((g) => g.id !== gameId));
    addLog(
      'delete',
      'حذف بازی',
      'games',
      'مدیریت بازی‌ها',
      gameId,
      `بازی «${game.name}» از لیست بازی‌ها حذف شد.`
    );
    showToast(`بازی «${game.name}» حذف شد.`, 'info');
  };

  // POS DEVICES MANAGEMENT

  const addPosDevice = (deviceData: Omit<PosDevice, 'id'>) => {
    const newId = `pos-${Date.now()}`;
    const newDevice: PosDevice = {
      ...deviceData,
      id: newId,
      isDefault: deviceData.isDefault || posDevices.length === 0,
    };
    setPosDevices((prev) => {
      if (newDevice.isDefault) {
        return [...prev.map((d) => ({ ...d, isDefault: false })), newDevice];
      }
      return [...prev, newDevice];
    });
    addLog(
      'create',
      'تعریف دستگاه کارتخوان جدید',
      'settings',
      'تنظیمات سیستم',
      newId,
      `دستگاه کارتخوان «${newDevice.name}» (${newDevice.bankName}) تعریف شد.`
    );
    showToast(`دستگاه کارتخوان «${newDevice.name}» اضافه شد.`);
  };

  const updatePosDevice = (updatedDevice: PosDevice) => {
    setPosDevices((prev) =>
      prev.map((d) => {
        if (d.id === updatedDevice.id) return updatedDevice;
        if (updatedDevice.isDefault) return { ...d, isDefault: false };
        return d;
      })
    );
    addLog(
      'update',
      'ویرایش دستگاه کارتخوان',
      'settings',
      'تنظیمات سیستم',
      updatedDevice.id,
      `مشخصات دستگاه کارتخوان «${updatedDevice.name}» به‌روزرسانی شد.`
    );
    showToast(`دستگاه کارتخوان «${updatedDevice.name}» به‌روزرسانی شد.`);
  };

  const deletePosDevice = (deviceId: string): boolean => {
    if (posDevices.length <= 1) {
      showToast('حداقل یک دستگاه کارتخوان باید در سیستم تعریف شده باشد.', 'warning');
      return false;
    }
    const target = posDevices.find((d) => d.id === deviceId);
    if (!target) return false;

    setPosDevices((prev) => {
      const remaining = prev.filter((d) => d.id !== deviceId);
      if (target.isDefault && remaining.length > 0) {
        remaining[0].isDefault = true;
      }
      return remaining;
    });

    addLog(
      'delete',
      'حذف دستگاه کارتخوان',
      'settings',
      'تنظیمات سیستم',
      deviceId,
      `دستگاه کارتخوان «${target.name}» از سیستم حذف شد.`
    );
    showToast(`دستگاه کارتخوان «${target.name}» حذف شد.`, 'info');
    return true;
  };

  const setDefaultPosDevice = (deviceId: string) => {
    const target = posDevices.find((d) => d.id === deviceId);
    if (!target) return;
    setPosDevices((prev) =>
      prev.map((d) => ({
        ...d,
        isDefault: d.id === deviceId,
      }))
    );
    showToast(`دستگاه «${target.name}» به عنوان کارتخوان پیش‌فرض تعیین شد.`);
  };

  // PRODUCTS MANAGEMENT

  const addProduct = (productData: Omit<Product, 'id'>) => {
    const newId = `p-${Date.now()}`;
    const newProduct: Product = {
      ...productData,
      id: newId,
    };
    setProducts((prev) => [newProduct, ...prev]);
    addLog(
      'create',
      'تعریف محصول بوفه',
      'canteen',
      'بوفه و محصولات',
      newId,
      `محصول «${newProduct.name}» با قیمت ${newProduct.price.toLocaleString()} تومان به بوفه اضافه شد.`
    );
    showToast(`محصول «${newProduct.name}» اضافه شد.`);
  };

  const updateProduct = (updatedProduct: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
    addLog(
      'update',
      'ویرایش محصول بوفه',
      'canteen',
      'بوفه و محصولات',
      updatedProduct.id,
      `محصول «${updatedProduct.name}» به‌روزرسانی شد.`
    );
    showToast('مشخصات محصول به‌روزرسانی شد.');
  };

  const deleteProduct = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    addLog(
      'delete',
      'حذف محصول بوفه',
      'canteen',
      'بوفه و محصولات',
      productId,
      `محصول «${prod.name}» حذف گردید.`
    );
    showToast('محصول حذف شد.', 'info');
  };

  const quickDirectSale = (
    items: { productId: string; quantity: number; unitPrice: number; name: string; unit?: string }[],
    paymentMethod: PaymentMethod,
    paidAmount: number,
    customerId?: string,
    customerName?: string,
    customerPhone?: string,
    posDeviceId?: string,
    notes?: string,
    discount = 0
  ): Invoice => {
    if (!items || items.length === 0) {
      throw new Error('سبد خرید خالی است');
    }

    const now = new Date();
    const maxInvNumber = invoices.reduce((max, inv) => Math.max(max, inv.invoiceNumber || 0), 10045);
    const invoiceNumber = maxInvNumber + 1;

    // Target Customer
    const targetCustomer = customerId ? customers.find((c) => c.id === customerId) : undefined;
    const finalCustName = targetCustomer
      ? `${targetCustomer.firstName} ${targetCustomer.lastName}`
      : customerName?.trim() || 'مشتری آزاد / فروشگاه';
    const finalCustCode = targetCustomer?.customerCode;
    const finalCustPhone = targetCustomer?.phone || customerPhone?.trim();

    // Calculations
    const subtotalProducts = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const effectiveDiscount = Math.min(subtotalProducts, Math.max(0, discount));
    const taxableAmount = Math.max(0, subtotalProducts - effectiveDiscount);
    const taxRate = settings.isTaxActive ? settings.taxRatePercent : 0;
    const taxAmount = Math.round((taxableAmount * taxRate) / 100);
    const totalAmount = taxableAmount + taxAmount;

    const actualPaid = Math.min(totalAmount, Math.max(0, paidAmount));
    const balanceDue = totalAmount - actualPaid;
    const isFullyPaid = balanceDue <= 0;

    const selectedPosDevice = posDeviceId
      ? posDevices.find((p) => p.id === posDeviceId)
      : posDevices.find((p) => p.isDefault) || posDevices[0];

    const paymentMethodTitles: Record<PaymentMethod, string> = {
      cash: 'نقدی',
      pos: 'کارتخوان (POS)',
      transfer: 'کارت به کارت / انتقال',
      split: 'پرداخت ترکیبی',
      credit: 'نسیه (حساب دفتری مشتری)',
      other: 'سایر روش‌ها',
    };

    const sessionItemsSnapshot: SessionItem[] = items.map((i, idx) => ({
      id: `sale-item-${Date.now()}-${idx}`,
      sessionId: `store-${invoiceNumber}`,
      type: 'product',
      itemId: i.productId,
      name: i.name,
      unit: i.unit || 'عدد',
      quantity: i.quantity,
      unitPriceSnapshot: i.unitPrice,
      totalPrice: i.quantity * i.unitPrice,
    }));

    const newInvoice: Invoice = {
      id: `inv-${invoiceNumber}`,
      invoiceNumber,
      sessionId: `store-${invoiceNumber}`,
      customerId,
      customerCode: finalCustCode,
      customerName: finalCustName,
      customerPhone: finalCustPhone,
      date: getPersianDate(now),
      time: getTimeString(now),
      subtotalGames: 0,
      subtotalFood: 0,
      subtotalOther: subtotalProducts,
      discount: effectiveDiscount,
      taxRate,
      taxAmount,
      totalAmount,
      paidAmount: actualPaid,
      balanceDue,
      status: isFullyPaid ? 'PAID' : 'DUE',
      paymentMethod,
      paymentMethodTitle: paymentMethodTitles[paymentMethod] || 'نامشخص',
      posDeviceId: selectedPosDevice?.id,
      posDeviceName: selectedPosDevice?.name,
      itemsSnapshot: sessionItemsSnapshot,
      cashierName: currentUser.name,
      notes: notes || 'فروش مستقیم فروشگاه',
      createdAt: now.toISOString(),
    };

    // Deduct stock quantity (if not unlimited)
    setProducts((prev) =>
      prev.map((p) => {
        const sold = items.find((i) => i.productId === p.id);
        if (!sold || p.isUnlimited) return p;
        return {
          ...p,
          stockQuantity: Math.max(0, p.stockQuantity - sold.quantity),
        };
      })
    );

    // Save Invoice
    setInvoices((prev) => [newInvoice, ...prev]);

    // Financial Transaction if money paid
    if (actualPaid > 0) {
      const maxTx = transactions.reduce((max, t) => Math.max(max, t.transactionNumber || 0), 8020);
      const txNumber = maxTx + 1;
      const newTx: Transaction = {
        id: `tx-${txNumber}`,
        transactionNumber: txNumber,
        date: getPersianDate(now),
        time: getTimeString(now),
        type: 'payment',
        typeTitle: 'فروش مستقیم کالا در فروشگاه',
        amount: actualPaid,
        paymentMethod,
        posDeviceId: selectedPosDevice?.id,
        posDeviceName: selectedPosDevice?.name,
        sessionId: `store-${invoiceNumber}`,
        invoiceId: newInvoice.id,
        customerId,
        customerName: finalCustName,
        recordedBy: currentUser.name,
        description: `فروش مستقیم فروشگاه (فاکتور #${invoiceNumber}) به مبلغ ${actualPaid.toLocaleString()} تومان (${newInvoice.paymentMethodTitle})`,
        createdAt: now.toISOString(),
      };
      setTransactions((prev) => [newTx, ...prev]);
    }

    // Customer Debt & Total Spent update
    if (customerId) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== customerId) return c;
          return {
            ...c,
            totalSpent: c.totalSpent + actualPaid,
            balanceDebt: c.balanceDebt + balanceDue,
          };
        })
      );
    }

    // Log Activity
    addLog(
      'checkout',
      'فروش مستقیم کالا از فروشگاه',
      'canteen',
      'فروشگاه',
      newInvoice.id,
      `فاکتور #${invoiceNumber} به مبلغ ${totalAmount.toLocaleString()} تومان برای ${finalCustName} صادر شد.`
    );

    showToast(`فاکتور فروشگاه #${invoiceNumber} با موفقیت ثبت شد.`);
    return newInvoice;
  };

  // STORE RETURNS MANAGEMENT (بخش مرجوعی فروشگاه)

  const addStoreReturn = (
    returnData: Omit<
      StoreReturn,
      'id' | 'returnNumber' | 'date' | 'time' | 'operatorName' | 'createdAt'
    >
  ): StoreReturn => {
    const now = new Date();
    const maxRetNumber = storeReturns.reduce(
      (max, r) => Math.max(max, r.returnNumber || 5000),
      5000
    );
    const returnNumber = maxRetNumber + 1;
    const newId = `ret-${Date.now()}`;

    const newReturn: StoreReturn = {
      ...returnData,
      id: newId,
      returnNumber,
      date: getPersianDate(now),
      time: getTimeString(now),
      operatorName: currentUser.name,
      createdAt: now.toISOString(),
    };

    // 1. If restockInventory: increase product stock in inventory
    if (newReturn.restockInventory && newReturn.productId) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === newReturn.productId
            ? { ...p, stockQuantity: p.stockQuantity + newReturn.quantity }
            : p
        )
      );
    }

    // 2. If totalRefundAmount > 0: record financial transaction (استرداد وجه)
    if (newReturn.totalRefundAmount > 0) {
      const maxTx = transactions.reduce(
        (max, t) => Math.max(max, t.transactionNumber || 0),
        8040
      );
      const txNumber = maxTx + 1;
      const newTx: Transaction = {
        id: `tx-${txNumber}`,
        transactionNumber: txNumber,
        date: getPersianDate(now),
        time: getTimeString(now),
        type: 'refund',
        typeTitle: 'استرداد / مرجوعی فروشگاه',
        amount: newReturn.totalRefundAmount,
        paymentMethod: newReturn.refundMethod,
        posDeviceId: newReturn.posDeviceId,
        posDeviceName: newReturn.posDeviceName,
        invoiceId: newReturn.invoiceId,
        customerId: newReturn.customerId,
        customerName: newReturn.customerName,
        recordedBy: currentUser.name,
        description: `مرجوعی کالا #${returnNumber}: «${newReturn.productName}» (${newReturn.quantity} عدد) - علت: ${newReturn.reasonTitle}${
          newReturn.reasonDescription ? ` - ${newReturn.reasonDescription}` : ''
        }`,
        createdAt: now.toISOString(),
      };
      setTransactions((prev) => [newTx, ...prev]);

      // If refund method is credit (نسیه) and customer is specified: reduce customer debt
      if (newReturn.refundMethod === 'credit' && newReturn.customerId) {
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === newReturn.customerId
              ? {
                  ...c,
                  balanceDebt: Math.max(0, c.balanceDebt - newReturn.totalRefundAmount),
                }
              : c
          )
        );
      }
    }

    // 3. Save to storeReturns state
    setStoreReturns((prev) => [newReturn, ...prev]);

    // 4. Log Activity
    addLog(
      'create',
      'ثبت مرجوعی کالای فروشگاه',
      'canteen',
      'فروشگاه و انبار',
      newId,
      `مرجوعی #${returnNumber} برای کالای «${newReturn.productName}» به تعداد ${newReturn.quantity} عدد به مبلغ ${newReturn.totalRefundAmount.toLocaleString()} تومان ثبت شد. علت: ${newReturn.reasonTitle}`
    );

    showToast(
      `مرجوعی #${returnNumber} با موفقیت ثبت شد.${
        newReturn.restockInventory ? ' موجودی به انبار بازگشت داده شد.' : ''
      }`,
      'success'
    );
    return newReturn;
  };

  const deleteStoreReturn = (returnId: string) => {
    const target = storeReturns.find((r) => r.id === returnId);
    if (!target) return;

    // If restock was done, deduct back from stock
    if (target.restockInventory && target.productId) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === target.productId
            ? { ...p, stockQuantity: Math.max(0, p.stockQuantity - target.quantity) }
            : p
        )
      );
    }

    // Remove from storeReturns state
    setStoreReturns((prev) => prev.filter((r) => r.id !== returnId));

    addLog(
      'delete',
      'ابطال سند مرجوعی فروشگاه',
      'canteen',
      'فروشگاه و انبار',
      returnId,
      `سند مرجوعی #${target.returnNumber} برای «${target.productName}» ابطال شد.`
    );
    showToast(`سند مرجوعی #${target.returnNumber} با موفقیت ابطال شد.`, 'info');
  };

  // CUSTOMERS MANAGEMENT

  // CUSTOMER CATEGORIES MANAGEMENT

  const addCustomerCategory = (catData: Omit<CustomerCategoryItem, 'id'>) => {
    const newId = `cat-${Date.now()}`;
    const newCat: CustomerCategoryItem = {
      ...catData,
      id: newId,
      isDefault: catData.isDefault || customerCategories.length === 0,
    };
    setCustomerCategories((prev) => {
      if (newCat.isDefault) {
        return [...prev.map((c) => ({ ...c, isDefault: false })), newCat];
      }
      return [...prev, newCat];
    });
    addLog(
      'create',
      'تعریف دسته‌بندی جدید مشتریان',
      'customers',
      'مدیریت مشتریان',
      newId,
      `دسته‌بندی «${newCat.name}» با تخفیف ${newCat.discountPercent || 0}٪ ایجاد شد.`
    );
    showToast(`دسته‌بندی «${newCat.name}» با موفقیت اضافه شد.`, 'success');
  };

  const updateCustomerCategory = (updatedCat: CustomerCategoryItem) => {
    setCustomerCategories((prev) =>
      prev.map((c) => {
        if (c.id === updatedCat.id) return updatedCat;
        if (updatedCat.isDefault) return { ...c, isDefault: false };
        return c;
      })
    );
    // Sync categoryTitle on customers in this category
    setCustomers((prev) =>
      prev.map((c) =>
        c.categoryId === updatedCat.id ? { ...c, categoryTitle: updatedCat.name } : c
      )
    );
    addLog(
      'update',
      'ویرایش دسته‌بندی مشتریان',
      'customers',
      'مدیریت مشتریان',
      updatedCat.id,
      `مشخصات دسته‌بندی «${updatedCat.name}» به‌روزرسانی شد.`
    );
    showToast(`دسته‌بندی «${updatedCat.name}» به‌روزرسانی شد.`, 'success');
  };

  const deleteCustomerCategory = (categoryId: string): boolean => {
    if (customerCategories.length <= 1) {
      showToast('حداقل یک دسته‌بندی باید در سیستم تعریف شده باشد.', 'warning');
      return false;
    }
    const target = customerCategories.find((c) => c.id === categoryId);
    if (!target) return false;

    const remaining = customerCategories.filter((c) => c.id !== categoryId);
    if (target.isDefault && remaining.length > 0) {
      remaining[0].isDefault = true;
    }
    setCustomerCategories(remaining);

    // Fallback customers to default category
    const fallback = remaining.find((c) => c.isDefault) || remaining[0];
    setCustomers((prev) =>
      prev.map((c) =>
        c.categoryId === categoryId
          ? { ...c, categoryId: fallback.id, categoryTitle: fallback.name }
          : c
      )
    );

    addLog(
      'delete',
      'حذف دسته‌بندی مشتریان',
      'customers',
      'مدیریت مشتریان',
      categoryId,
      `دسته‌بندی «${target.name}» حذف و اعضای آن به دسته‌بندی «${fallback.name}» منتقل شدند.`
    );
    showToast(`دسته‌بندی «${target.name}» حذف شد.`, 'info');
    return true;
  };

  // BATCH IMPORT FROM EXCEL
  const importCustomersBatch = (
    customersList: Array<{
      firstName: string;
      lastName: string;
      phone?: string;
      customerCode?: number;
      categoryId?: string;
      categoryTitle?: string;
      notes?: string;
      balanceDebt?: number;
      membershipDate?: string;
    }>,
    options?: { updateDuplicates?: boolean }
  ): { added: number; updated: number; skipped: number } => {
    const now = new Date();
    const todayStr = getPersianDate(now);
    const defaultCat = customerCategories.find((cc) => cc.isDefault) || customerCategories[0];

    let maxCode = customers.reduce((max, c) => Math.max(max, c.customerCode || 1000), 1000);
    let added = 0;
    let updated = 0;
    let skipped = 0;

    const existingByPhone = new Map<string, Customer>();
    const existingByCode = new Map<number, Customer>();
    customers.forEach((c) => {
      if (c.phone) existingByPhone.set(c.phone, c);
      if (c.customerCode) existingByCode.set(c.customerCode, c);
    });

    const updatedCustomersMap = new Map<string, Customer>(customers.map((c) => [c.id, c]));

    customersList.forEach((raw) => {
      const cleanPhone = raw.phone ? normalizeIranianMobile(raw.phone) : '';
      const existingMatch = cleanPhone
        ? existingByPhone.get(cleanPhone)
        : raw.customerCode
        ? existingByCode.get(raw.customerCode)
        : undefined;

      if (existingMatch) {
        if (options?.updateDuplicates) {
          const current = updatedCustomersMap.get(existingMatch.id) || existingMatch;
          const matchedCat = raw.categoryId
            ? customerCategories.find((c) => c.id === raw.categoryId)
            : raw.categoryTitle
            ? customerCategories.find(
                (c) => c.name.trim().toLowerCase() === raw.categoryTitle?.trim().toLowerCase()
              )
            : undefined;

          const merged: Customer = {
            ...current,
            firstName: raw.firstName?.trim() || current.firstName,
            lastName: raw.lastName?.trim() || current.lastName,
            categoryId: matchedCat?.id || current.categoryId || defaultCat?.id,
            categoryTitle: matchedCat?.name || current.categoryTitle || defaultCat?.name,
            notes: raw.notes?.trim()
              ? current.notes
                ? `${current.notes} | ${raw.notes.trim()}`
                : raw.notes.trim()
              : current.notes,
            balanceDebt: raw.balanceDebt !== undefined ? raw.balanceDebt : current.balanceDebt,
          };
          updatedCustomersMap.set(existingMatch.id, merged);
          updated++;
        } else {
          skipped++;
        }
      } else {
        // New customer
        maxCode += 1;
        const assignedCode = raw.customerCode || maxCode;
        const newCustId = `c-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
        const matchedCat = raw.categoryId
          ? customerCategories.find((c) => c.id === raw.categoryId)
          : raw.categoryTitle
          ? customerCategories.find(
              (c) => c.name.trim().toLowerCase() === raw.categoryTitle?.trim().toLowerCase()
            )
          : defaultCat;

        const newCustomer: Customer = {
          id: newCustId,
          customerCode: assignedCode,
          firstName: raw.firstName.trim(),
          lastName: raw.lastName.trim(),
          phone: cleanPhone,
          categoryId: matchedCat?.id || defaultCat?.id,
          categoryTitle: matchedCat?.name || defaultCat?.name,
          membershipDate: raw.membershipDate || todayStr,
          totalVisits: 0,
          totalSpent: 0,
          balanceDebt: Math.max(0, raw.balanceDebt || 0),
          notes: raw.notes?.trim() || 'ثبت شده از طریق ورود فایل اکسل',
          createdAt: now.toISOString(),
          loyaltyCard: {
            currentCycleActivities: [],
            earnedRewards: [],
          },
        };
        updatedCustomersMap.set(newCustId, newCustomer);
        if (cleanPhone) existingByPhone.set(cleanPhone, newCustomer);
        existingByCode.set(assignedCode, newCustomer);
        added++;
      }
    });

    const finalCustomersList = Array.from(updatedCustomersMap.values()).sort(
      (a, b) => (a.customerCode || 0) - (b.customerCode || 0)
    );
    setCustomers(finalCustomersList);

    addLog(
      'create',
      'ورود گروهی مشتریان از اکسل',
      'customers',
      'مدیریت مشتریان',
      `excel-import-${Date.now()}`,
      `عملیات ورود اکسل تکمیل شد: ${added} مشتری جدید اضافه شد، ${updated} مشتری به‌روزرسانی شد، ${skipped} ردیف تکراری نادیده گرفته شد.`
    );

    return { added, updated, skipped };
  };

  const addCustomer = (
    data: Omit<
      Customer,
      'id' | 'createdAt' | 'totalVisits' | 'totalSpent' | 'balanceDebt' | 'membershipDate' | 'customerCode'
    > & {
      membershipDate?: string;
      customerCode?: number;
    },
    options?: {
      sendWelcomeSms?: boolean;
      customWelcomeText?: string;
    }
  ): Customer => {
    const now = new Date();
    const maxCode = customers.reduce((max, c) => Math.max(max, c.customerCode || 1000), 1000);
    const assignedCode = data.customerCode || maxCode + 1;

    const normalizedPhone = data.phone ? normalizeIranianMobile(data.phone) : '';

    const defaultCat = customerCategories.find((cc) => cc.isDefault) || customerCategories[0];
    const catId = data.categoryId || defaultCat?.id;
    const catTitle =
      data.categoryTitle || (catId ? customerCategories.find((c) => c.id === catId)?.name : defaultCat?.name);

    const newCustomer: Customer = {
      ...data,
      phone: normalizedPhone,
      id: `c-${Date.now()}`,
      customerCode: assignedCode,
      categoryId: catId,
      categoryTitle: catTitle,
      membershipDate: data.membershipDate || getPersianDate(now),
      totalVisits: 0,
      totalSpent: 0,
      balanceDebt: 0,
      createdAt: now.toISOString(),
      loyaltyCard: {
        currentCycleActivities: [],
        earnedRewards: [],
      },
    };
    setCustomers((prev) => [newCustomer, ...prev]);
    addLog(
      'create',
      'ثبت مشتری جدید',
      'customers',
      'مدیریت مشتریان',
      newCustomer.id,
      `مشتری جدید «${newCustomer.firstName} ${newCustomer.lastName}» (${catTitle || 'عادی'}) با کد اشتراک #${assignedCode} و شماره ${newCustomer.phone} ثبت شد.`
    );
    showToast(`مشتری «${newCustomer.firstName} ${newCustomer.lastName}» (کد: ${assignedCode}) با موفقیت اضافه شد.`);

    // بررسی و ارسال پیامک خوش‌آمدگویی از طریق سامانه SMS.ir (با متن اختصاصی یا پیش‌فرض)
    const shouldSend = options?.sendWelcomeSms !== undefined ? options.sendWelcomeSms : smsSettings.isWelcomeSmsEnabled;
    if (shouldSend && newCustomer.phone && isValidIranianMobile(newCustomer.phone)) {
      sendCustomerSms(newCustomer, 'welcome', options?.customWelcomeText).then((res) => {
        if (res.success) {
          showToast(`📩 پیامک خوش‌آمدگویی به شماره ${newCustomer.phone} ارسال شد.`, 'info');
        } else {
          console.warn('Welcome SMS failed:', res.message);
          showToast(`⚠️ هشدار: پیامک خوش‌آمدگویی ارسال نشد (${res.message})`, 'error');
        }
      });
    }

    return newCustomer;
  };

  const updateCustomer = (updatedCustomer: Customer) => {
    setCustomers((prev) => prev.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c)));
    addLog(
      'update',
      'ویرایش پروفایل مشتری',
      'customers',
      'مدیریت مشتریان',
      updatedCustomer.id,
      `اطلاعات مشتری «${updatedCustomer.firstName} ${updatedCustomer.lastName}» اصلاح گردید.`
    );
    showToast('اطلاعات مشتری به‌روزرسانی شد.');
  };

  const deleteCustomer = (customerId: string): boolean => {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return false;

    // بررسی آیا مشتری جلسه فعال باز در شهربازی دارد یا خیر
    const hasActiveSession = sessions.some(
      (s) => s.customerId === customerId && s.status === 'ACTIVE'
    );
    if (hasActiveSession) {
      showToast(
        `امکان حذف «${customer.firstName} ${customer.lastName}» وجود ندارد زیرا دارای جلسه بازی فعال در مجموعه است.`,
        'error'
      );
      return false;
    }

    setCustomers((prev) => prev.filter((c) => c.id !== customerId));
    addLog(
      'delete',
      'حذف مشتری',
      'customers',
      'مدیریت مشتریان',
      customerId,
      `مشتری «${customer.firstName} ${customer.lastName}» (کد اشتراک: #${customer.customerCode}) از سیستم حذف شد.`
    );
    showToast(`مشتری «${customer.firstName} ${customer.lastName}» با موفقیت حذف شد.`, 'success');
    return true;
  };

  const adjustCustomerBalance = (params: CustomerBalanceAdjustmentParams) => {
    const { customerId, action, amount, paymentMethod = 'cash', posDeviceId, notes, targetInvoiceId } = params;
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) {
      showToast('مشتری مورد نظر یافت نشد.', 'error');
      return;
    }

    if (amount <= 0) {
      showToast('مبلغ وارد شده باید بیشتر از صفر باشد.', 'warning');
      return;
    }

    const currentDebt = customer.balanceDebt || 0;
    // In our model: balanceDebt > 0 is Debt (بدهکار), balanceDebt < 0 is Credit (بستانکار / شارژ کیف پول)
    // action === 'credit': customer balance increases positively => net debt decreases:
    // newDebt = currentDebt - amount
    // action === 'debit': customer balance decreases negatively => net debt increases:
    // newDebt = currentDebt + amount
    const newDebt = action === 'credit' ? currentDebt - amount : currentDebt + amount;

    const now = new Date();
    const today = getPersianDate(now);
    const timeStr = getTimeString(now);

    const selectedPosDevice = posDeviceId ? posDevices.find((p) => p.id === posDeviceId) : undefined;
    const posDeviceName = selectedPosDevice ? `${selectedPosDevice.name} (${selectedPosDevice.bankName})` : undefined;

    const maxTx = transactions.reduce((max, t) => Math.max(max, t.transactionNumber || 0), 8045);
    const txNumber = maxTx + 1;

    const isCreditAction = action === 'credit';
    const typeTitle = isCreditAction
      ? currentDebt > 0
        ? 'تسویه بدهی و شارژ حساب'
        : 'شارژ کیف پول / بستانکاری مشتری'
      : 'ثبت بدهی دستی / کسر از حساب';

    const txType: TransactionType = isCreditAction ? 'debt_settlement' : 'balance_adjustment';

    const paymentMethodTitles: Record<PaymentMethod, string> = {
      cash: 'نقدی',
      pos: 'کارتخوان (POS)',
      transfer: 'کارت به کارت / واریز بانکی',
      split: 'ترکیبی',
      credit: 'سند دفتری (حساب مشتری)',
      other: 'سایر / تعدیل دستی',
    };

    const effectivePaymentMethod = isCreditAction ? paymentMethod : 'credit';
    const methodTitle = paymentMethodTitles[effectivePaymentMethod] || effectivePaymentMethod;

    // Settle / reduce due invoices of this customer in the Invoices section when debt is reduced
    const settledInvoicesSummary: {
      invoiceNumber: number;
      settledAmount: number;
      newBalance: number;
      fullyPaid: boolean;
    }[] = [];

    if (isCreditAction) {
      // Find all due invoices that belong to this customer (directly or via creditSplits)
      const dueInvoices = invoices
        .filter(
          (inv) =>
            (inv.customerId === customerId || inv.creditSplits?.some((cs) => cs.customerId === customerId)) &&
            inv.balanceDue > 0 &&
            inv.status !== 'CANCELLED'
        )
        .sort((a, b) => {
          if (targetInvoiceId) {
            if (a.id === targetInvoiceId) return -1;
            if (b.id === targetInvoiceId) return 1;
          }
          const timeA = new Date(a.createdAt || a.date).getTime() || 0;
          const timeB = new Date(b.createdAt || b.date).getTime() || 0;
          return timeA - timeB;
        });

      let remainingPool = amount;
      const invoiceUpdates = new Map<
        string,
        {
          deduction: number;
          newBalance: number;
          newPaid: number;
          newStatus: InvoiceStatus;
          newCreditSplits?: CreditSplitEntry[];
        }
      >();

      for (const inv of dueInvoices) {
        if (remainingPool <= 0) break;

        // Determine this customer's share of debt on the invoice
        let customerDebtShare = inv.balanceDue;
        if (inv.creditSplits && inv.creditSplits.length > 0) {
          const mySplit = inv.creditSplits.find((cs) => cs.customerId === customerId);
          if (mySplit) {
            customerDebtShare = Math.min(inv.balanceDue, mySplit.amount);
          }
        }

        if (customerDebtShare <= 0) continue;

        const deduction = Math.min(remainingPool, customerDebtShare);
        const newBalance = Math.max(0, inv.balanceDue - deduction);
        const newPaid = inv.paidAmount + deduction;
        const newStatus: InvoiceStatus = newBalance <= 0 ? 'PAID' : 'DUE';

        let updatedSplits: CreditSplitEntry[] | undefined = undefined;
        if (inv.creditSplits && inv.creditSplits.length > 0) {
          updatedSplits = inv.creditSplits.map((cs) => {
            if (cs.customerId === customerId) {
              return { ...cs, amount: Math.max(0, cs.amount - deduction) };
            }
            return cs;
          });
        }

        invoiceUpdates.set(inv.id, {
          deduction,
          newBalance,
          newPaid,
          newStatus,
          newCreditSplits: updatedSplits,
        });

        settledInvoicesSummary.push({
          invoiceNumber: inv.invoiceNumber,
          settledAmount: deduction,
          newBalance,
          fullyPaid: newBalance <= 0,
        });

        remainingPool -= deduction;
      }

      if (invoiceUpdates.size > 0) {
        setInvoices((prev) =>
          prev.map((inv) => {
            const update = invoiceUpdates.get(inv.id);
            if (!update) return inv;
            const settlementNote = `تسویه ${update.deduction.toLocaleString()} ت در تعدیل حساب (${today})`;
            return {
              ...inv,
              balanceDue: update.newBalance,
              paidAmount: update.newPaid,
              status: update.newStatus,
              creditSplits: update.newCreditSplits || inv.creditSplits,
              notes: inv.notes ? `${inv.notes} | ${settlementNote}` : settlementNote,
            };
          })
        );
      }
    }

    const invoiceSettledText =
      settledInvoicesSummary.length > 0
        ? ` (کسر از بدهی فاکتور(های) #${settledInvoicesSummary.map((s) => s.invoiceNumber).join('، #')})`
        : '';

    const newTx: Transaction = {
      id: `tx-${txNumber}`,
      transactionNumber: txNumber,
      date: today,
      time: timeStr,
      type: txType,
      typeTitle,
      amount,
      paymentMethod: effectivePaymentMethod,
      posDeviceId: isCreditAction ? posDeviceId : undefined,
      posDeviceName: isCreditAction ? posDeviceName : undefined,
      customerId: customer.id,
      customerName: `${customer.firstName} ${customer.lastName}`,
      recordedBy: currentUser.name,
      description:
        notes?.trim() ||
        (isCreditAction
          ? `شارژ حساب / تسویه بدهی به مبلغ ${amount.toLocaleString()} تومان (${methodTitle}${
              posDeviceName ? ` - ${posDeviceName}` : ''
            })${invoiceSettledText}`
          : `ثبت بدهی دستی / نسیه به مبلغ ${amount.toLocaleString()} تومان`),
      createdAt: now.toISOString(),
    };

    setTransactions((prev) => [newTx, ...prev]);

    // Update customer in state
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        const shouldAddSpent = isCreditAction && (paymentMethod === 'cash' || paymentMethod === 'pos' || paymentMethod === 'transfer');
        return {
          ...c,
          balanceDebt: newDebt,
          totalSpent: shouldAddSpent ? c.totalSpent + amount : c.totalSpent,
        };
      })
    );

    const prevBalanceText =
      currentDebt > 0
        ? `${currentDebt.toLocaleString()} ت بدهکار`
        : currentDebt < 0
        ? `${Math.abs(currentDebt).toLocaleString()} ت بستانکار`
        : 'تسویه (۰)';

    const newBalanceText =
      newDebt > 0
        ? `${newDebt.toLocaleString()} ت بدهکار`
        : newDebt < 0
        ? `${Math.abs(newDebt).toLocaleString()} ت بستانکار`
        : 'تسویه کامل (۰)';

    const invoiceLogDetails =
      settledInvoicesSummary.length > 0
        ? ` همچنین بدهی فاکتور(های) شماره ${settledInvoicesSummary
            .map((s) => `#${s.invoiceNumber} (${s.fullyPaid ? 'تسویه کامل' : `مانده: ${s.newBalance.toLocaleString()} ت`})`)
            .join(' و ')} در بخش فاکتورها به‌روزرسانی شد.`
        : '';

    addLog(
      'update',
      isCreditAction ? 'شارژ و تسویه حساب مشتری' : 'ثبت بدهی و منفی کردن حساب مشتری',
      'customers',
      'مدیریت مشتریان و حساب‌ها',
      customer.id,
      `حساب مشتری «${customer.firstName} ${customer.lastName}» (کد #${customer.customerCode}) توسط ${currentUser.name} تغییر یافت. مبلغ: ${amount.toLocaleString()} تومان (${isCreditAction ? '+ شارژ/تسویه بدهی' : '- ثبت بدهی/نسیه'}). مانده قبلی: [${prevBalanceText}] ➔ مانده جدید: [${newBalanceText}]. ${notes ? `توضیحات: ${notes}.` : ''}${invoiceLogDetails}`
    );

    const invoicesToastSuffix =
      settledInvoicesSummary.length > 0
        ? ` و مانده فاکتور(های) #${settledInvoicesSummary.map((s) => s.invoiceNumber).join('، #')} در بخش فاکتورها کسر/تسویه گردید.`
        : '.';

    showToast(
      isCreditAction
        ? `حساب «${customer.firstName} ${customer.lastName}» به مبلغ ${amount.toLocaleString()} تومان شارژ شد (مانده جدید: ${newBalanceText})${invoicesToastSuffix}`
        : `بدهی «${customer.firstName} ${customer.lastName}» به مبلغ ${amount.toLocaleString()} تومان ثبت شد (مانده جدید: ${newBalanceText}).`,
      'success'
    );
  };

  // SYSTEM BACKUP & RESET

  const isShiftCompletedToday = shiftReports.some((r) => r.endDate === getPersianDate());

  const completeShift = (report: ShiftReport) => {
    setShiftReports((prev) => [report, ...prev]);
    setActiveReopenedShift(null);
    // Automatically trigger full database backup download for the closed day
    const cleanDate = (report.endDate || getPersianDate()).replace(/\//g, '-');
    exportDatabaseJSON(`amusement-park-backup-${cleanDate}.json`);
    addLog(
      'system',
      'بستن شیفت کاری و پشتیبان‌گیری',
      'accounting',
      'حسابداری و صندوق',
      report.id,
      `شیفت کاری کاربر «${report.operatorName}» با موفقیت ثبت شد و نسخه پشتیبان کامل روز (${cleanDate}) ذخیره گردید.`
    );
  };

  const reopenTodayShift = () => {
    const today = getPersianDate();
    const targetReport = shiftReports.find((r) => r.endDate === today);
    if (targetReport) {
      setActiveReopenedShift(targetReport);
    }
    setShiftReports((prev) => prev.filter((r) => r.endDate !== today));
    addLog(
      'system',
      'بازگشایی و لغو پایان شیفت',
      'accounting',
      'حسابداری و صندوق',
      targetReport?.id || `reopen-${Date.now()}`,
      `شیفت کاری امروز (${today}) توسط «${currentUser.name}» بازگشایی شد و امکان ویرایش، ثبت و بستن مجدد شیفت فعال گردید.`
    );
    showToast('شیفت کاری امروز با موفقیت بازگشایی شد و قفل پایان شیفت برداشته شد.', 'success');
  };

  const reopenShift = (reportId: string) => {
    const target = shiftReports.find((r) => r.id === reportId);
    if (!target) return;
    setActiveReopenedShift(target);
    setShiftReports((prev) => prev.filter((r) => r.id !== reportId));
    addLog(
      'system',
      'بازگشایی و بازگشت به شیفت قبلی',
      'accounting',
      'حسابداری و صندوق',
      target.id,
      `شیفت کاری تاریخ ${target.endDate} (شماره #${target.shiftNumber}) توسط «${currentUser.name}» بازگشایی شد و به این شیفت کاری بازگشتید.`
    );
    showToast(`شیفت کاری تاریخ ${target.endDate} بازگشایی شد و به آن بازگشتید.`, 'success');
  };

  const deleteShiftReport = (reportId: string) => {
    setShiftReports((prev) => prev.filter((r) => r.id !== reportId));
    addLog(
      'system',
      'حذف گزارش شیفت',
      'accounting',
      'حسابداری و صندوق',
      reportId,
      `گزارش شیفت شماره شناسه ${reportId} توسط «${currentUser.name}» حذف گردید.`
    );
    showToast('گزارش شیفت حذف شد.');
  };

  const resetToDefaultData = () => {
    localStorage.clear();
    setSettings(INITIAL_SETTINGS);
    setGames(INITIAL_GAMES);
    setProducts(INITIAL_PRODUCTS);
    setCustomerCategories(INITIAL_CUSTOMER_CATEGORIES);
    setCustomers(INITIAL_CUSTOMERS);
    setSessions(INITIAL_SESSIONS);
    setInvoices(INITIAL_INVOICES);
    setTransactions(INITIAL_TRANSACTIONS);
    setExpenses(INITIAL_EXPENSES);
    setLogs(INITIAL_LOGS);
    setPosDevices(INITIAL_POS_DEVICES);
    setShiftReports(INITIAL_SHIFT_REPORTS);
    setActiveReopenedShift(null);
    setCurrentUserId(INITIAL_USERS[2].id);
    showToast('سیستم با موفقیت به داده‌های اولیه بازنشانی شد.', 'warning');
  };

  const exportDatabaseJSON = (customFileName?: string) => {
    const backup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      settings,
      games,
      products,
      customerCategories,
      customers,
      sessions,
      invoices,
      transactions,
      expenses,
      logs,
      users,
      posDevices,
      shiftReports,
    };
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = customFileName || `amusement-park-backup-${getPersianDate().replace(/\//g, '-')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('فایل پشتیبان دیتابیس با موفقیت دانلود شد.');
  };

  const importDatabaseJSON = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.settings) setSettings(parsed.settings);
      if (parsed.games) setGames(parsed.games);
      if (parsed.products) setProducts(parsed.products);
      if (parsed.customerCategories) setCustomerCategories(parsed.customerCategories);
      if (parsed.customers) setCustomers(parsed.customers);
      if (parsed.sessions) setSessions(parsed.sessions);
      if (parsed.invoices) setInvoices(parsed.invoices);
      if (parsed.transactions) setTransactions(parsed.transactions);
      if (parsed.expenses) setExpenses(parsed.expenses);
      if (parsed.logs) setLogs(parsed.logs);
      if (parsed.users) setUsers(parsed.users);
      if (parsed.posDevices) setPosDevices(parsed.posDevices);
      if (parsed.shiftReports) setShiftReports(parsed.shiftReports);
      showToast('داده‌های فایل پشتیبان با موفقیت بازیابی شدند.');
      return true;
    } catch (err) {
      console.error(err);
      showToast('فایل پشتیبان نامعتبر است.', 'error');
      return false;
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        activeView,
        setActiveView,
        searchQuery,
        setSearchQuery,
        toast,
        showToast,
        hideToast,
        confirmDialog,
        showConfirmDialog,
        hideConfirmDialog,
        users,
        currentUser,
        switchUser,
        updateUserPin,
        verifyAndSwitchUser,
        addUser,
        updateUser,
        deleteUser,
        canAccess,
        canAccessView,
        settings,
        updateSettings,
        games,
        gameCategories,
        addGameCategory,
        deleteGameCategory,
        pricingModels,
        addPricingModel,
        deletePricingModel,
        resetPricingModels,
        posDevices,
        addPosDevice,
        updatePosDevice,
        deletePosDevice,
        setDefaultPosDevice,
        products,
        customerCategories,
        addCustomerCategory,
        updateCustomerCategory,
        deleteCustomerCategory,
        importCustomersBatch,
        customers,
        sessions,
        invoices,
        transactions,
        expenses,
        logs,
        activeModal,
        openModal,
        closeModal,
        startNewSession,
        startWalkInSession,
        addActivityToSession,
        updateItemPlayerCount,
        addProductToSession,
        startItemTimer,
        stopItemTimer,
        resetItemTimer,
        removeItemFromSession,
        checkoutSession,
        cancelSession,
        updateSessionNotes,
        updateSessionCustomer,
        adjustInvoice,
        addExpense,
        addGame,
        updateGame,
        deleteGame,
        addProduct,
        updateProduct,
        deleteProduct,
        quickDirectSale,
        storeReturns,
        addStoreReturn,
        deleteStoreReturn,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        adjustCustomerBalance,
        addLoyaltyActivity,
        redeemLoyaltyReward,
        addLog,
        shiftReports,
        isShiftCompletedToday,
        activeReopenedShift,
        setActiveReopenedShift,
        completeShift,
        reopenTodayShift,
        reopenShift,
        deleteShiftReport,
        resetToDefaultData,
        exportDatabaseJSON,
        importDatabaseJSON,
        smsSettings,
        updateSmsSettings,
        smsLogs,
        smsCredit,
        refreshSmsCredit,
        sendTestSms,
        sendCustomerSms,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
