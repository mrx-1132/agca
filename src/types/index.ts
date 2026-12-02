export type Role = 'admin' | 'manager' | 'operator' | 'accountant';

export type AppViewId =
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

export interface User {
  id: string;
  name: string;
  username: string;
  role: Role;
  roleTitle: string;
  pin?: string;
  allowedViews?: AppViewId[]; // بخش‌ها و ماژول‌های مجاز برای این کاربر
}

export interface LoyaltyActivityRecord {
  id: string;
  gameId: string;
  gameName: string;
  quantity: number;
  date: string;
  time: string;
  sessionId?: string;
}

export interface LoyaltyReward {
  id: string;
  cycleNumber: number;
  gameId: string;
  gameName: string;
  topGameCount: number;
  totalActivitiesCount: number;
  earnedDate: string;
  earnedTime: string;
  isRedeemed: boolean;
  redeemedDate?: string;
  redeemedTime?: string;
  redeemedBy?: string;
  notes?: string;
}

export interface CustomerLoyaltyCard {
  currentCycleActivities: LoyaltyActivityRecord[];
  earnedRewards: LoyaltyReward[];
}

export interface CustomerCategoryItem {
  id: string;
  name: string;
  color: string; // 'slate' | 'amber' | 'emerald' | 'purple' | 'sky' | 'rose' | 'yellow' | 'indigo'
  discountPercent?: number; // تخفیف درصدی پیش‌فرض
  description?: string;
  isDefault?: boolean;
}

export interface Customer {
  id: string;
  customerCode: number; // کد اشتراک یکتا (مثال: ۱۰۰۱، ۱۰۰۲، ...)
  firstName: string;
  lastName: string;
  phone: string;
  categoryId?: string;
  categoryTitle?: string;
  membershipDate: string;
  totalVisits: number;
  totalSpent: number;
  balanceDebt: number;
  notes?: string;
  createdAt: string;
  loyaltyCard?: CustomerLoyaltyCard; // کارت وفاداری ۱۰ فعالیته
}

export type PricingModel = 
  | 'per_game'      // به ازای هر دست
  | 'per_person'    // به ازای هر نفر
  | 'per_minute'    // هر دقیقه (نرخ زنده)
  | 'per_15min'     // هر ۱۵ دقیقه (نرخ زنده)
  | 'per_30min'     // هر ۳۰ دقیقه (نرخ زنده)
  | 'per_hour'      // هر ساعت (نرخ زنده)
  | 'fixed'         // قیمت ثابت
  | 'tiered'        // پلکانی
  | 'custom'        // نرخ دستی و سفارشی
  | (string & {});

export interface PricingModelItem {
  id: string;
  label: string;
  unitTitle?: string;
  isCustom?: boolean;
}

export const DEFAULT_PRICING_MODELS: PricingModelItem[] = [
  { id: 'per_game', label: 'به ازای هر دست', unitTitle: 'دست' },
  { id: 'per_15min', label: 'هر ۱۵ دقیقه (محاسبه نرخ زنده)', unitTitle: '۱۵ دقیقه' },
  { id: 'per_30min', label: 'هر ۳۰ دقیقه (محاسبه نرخ زنده)', unitTitle: '۳۰ دقیقه' },
  { id: 'per_hour', label: 'هر یک ساعت (محاسبه نرخ زنده)', unitTitle: 'ساعت' },
  { id: 'per_minute', label: 'دقیقه‌ای (محاسبه نرخ زنده)', unitTitle: 'دقیقه' },
  { id: 'per_person', label: 'به ازای هر نفر', unitTitle: 'نفر' },
  { id: 'fixed', label: 'قیمت ثابت', unitTitle: 'سرویس' },
  { id: 'tiered', label: 'پلکانی', unitTitle: 'پله' },
  { id: 'custom', label: 'نرخ دستی و آزاد (ورود دستی مبلغ)', unitTitle: 'دستی' },
];

export type TariffType = 'standard' | 'weekend' | 'holiday' | 'morning' | 'night' | 'custom';

export interface GameTariff {
  id: string;
  name: string;
  type: TariffType;
  price: number;
  isWeekendOnly?: boolean;
  startHour?: number; // e.g. 10
  endHour?: number;   // e.g. 14
  basePlayers?: number; // تعداد نفرات پایه این تعرفه (پیش‌فرض ۲ نفره)
  extraPersonPrice?: number; // نرخ هر نفر اضافه / نفر سوم در این تعرفه
}

export type GameCategory = 'arcade' | 'sports' | 'ride' | 'vr_tech' | 'kids' | 'active' | string;

export interface CategoryItem {
  id: string;
  label: string;
}

export interface Game {
  id: string;
  code: string;
  name: string;
  category: GameCategory;
  categoryTitle: string;
  pricingModel: PricingModel;
  pricingModelTitle: string;
  basePrice: number;
  tariffs: GameTariff[];
  minMinutes?: number;
  maxMinutes?: number;
  capacity?: number;
  basePlayers?: number; // ظرفیت پایه استاندارد (پیش‌فرض ۲ نفره)
  extraPersonPrice?: number; // نرخ هر نفر اضافه یا نفر سوم به بعد (تومان)
  isActive: boolean;
  description?: string;
  isFrequent?: boolean; // For Quick-Add buttons on dashboard
}

export type ProductCategory =
  | 'drinks'
  | 'snacks'
  | 'ice_cream'
  | 'meals'
  | 'toys'
  | 'figures'
  | 'boardgames'
  | 'accessories';

export interface Product {
  id: string;
  code: string;
  name: string;
  category: ProductCategory;
  categoryTitle: string;
  price: number;
  costPrice?: number;
  stockQuantity: number;
  isUnlimited?: boolean; // موجودی نامحدود یا بی‌نهایت (بدون کسر انبار)
  isActive: boolean;
  isFrequent?: boolean;
  department?: 'canteen' | 'store';
}

export type SessionStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';

export type SessionItemType = 'game' | 'food' | 'product' | 'service';

// تغییر تعداد نفرات در حین بازی (برای محاسبه‌ی نفر اضافه فقط از لحظه‌ی افزوده‌شدن)
export interface PlayerChange {
  atSeconds: number; // ثانیه‌ی سپری‌شده‌ی بازی (بدون احتساب توقف‌ها) در لحظه‌ی تغییر
  playerCount: number;
  extraPersonsCount: number;
  at: string; // ISO time
}

export interface SessionItem {
  id: string;
  sessionId: string;
  type: SessionItemType;
  itemId: string; // game id or product id
  name: string;
  unit: string; // 'دست', 'دقیقه', 'عدد', 'نفر'
  quantity: number;
  unitPriceSnapshot: number; // Historical frozen price
  appliedTariffName?: string;
  totalPrice: number;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  isTimerRunning?: boolean;
  timerStartedAt?: number; // Unix timestamp in ms
  accumulatedSeconds?: number; // مجموع ثانیه‌های سپری‌شده قبل از توقف جهت ادامه بدون ریست
  notes?: string;
  playerCount?: number; // تعداد کل نفرات بازی (مثلاً ۲ نفره، ۳ نفره)
  basePlayers?: number; // تعداد نفرات پایه (پیش‌فرض ۲ نفره)
  extraPersonPriceSnapshot?: number; // نرخ هر نفر اضافه / نفر سوم
  extraPersonsCount?: number; // تعداد نفرات اضافه مازاد بر پایه (مثلاً ۱ نفر برای ۳ نفره)
  playerHistory?: PlayerChange[]; // تاریخچه‌ی تغییر نفرات؛ نفر اضافه فقط از زمان افزوده‌شدن حساب می‌شود
}

export interface Session {
  id: string;
  sessionIdNumber: number; // e.g. 10234
  customerId?: string;
  customerCode?: number; // کد اشتراک مشتری
  customerName: string;
  customerPhone?: string;
  isWalkIn: boolean;
  walkInNumber?: number;
  status: SessionStatus;
  startTime: string; // ISO string
  endTime?: string;  // ISO string
  items: SessionItem[];
  notes?: string;
  totalAmount: number;
  discountAmount: number;
  taxAmount: number;
  finalAmount: number;
  invoiceId?: string;
  operatorName: string;
  createdAt: string;
}

export type InvoiceStatus = 'PAID' | 'DUE' | 'CANCELLED' | 'REFUNDED';

export type PaymentMethod = 'cash' | 'pos' | 'transfer' | 'split' | 'credit' | 'other';

export interface PosDevice {
  id: string;
  name: string;
  bankName: string;
  terminalId?: string;
  accountNumber?: string;
  isDefault?: boolean;
  isActive: boolean;
}

export interface CreditSplitEntry {
  customerId: string;
  customerName: string;
  customerCode?: number;
  customerPhone?: string;
  amount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: number; // e.g. 10045
  sessionId: string;
  customerId?: string;
  customerCode?: number; // کد اشتراک مشتری
  customerName: string;
  customerPhone?: string;
  date: string;
  time: string;
  subtotalGames: number;
  subtotalFood: number;
  subtotalOther: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  status: InvoiceStatus;
  paymentMethod: PaymentMethod;
  paymentMethodTitle: string;
  posDeviceId?: string;
  posDeviceName?: string;
  creditSplits?: CreditSplitEntry[]; // تقسیم نسیه بین چند مشتری
  paymentDetails?: {
    cash?: number;
    pos?: number;
    transfer?: number;
    posDeviceId?: string;
    posDeviceName?: string;
  };
  itemsSnapshot: SessionItem[];
  cashierName: string;
  isAdjusted?: boolean;
  adjustmentReason?: string;
  notes?: string;
  createdAt: string;
}

export type TransactionType = 
  | 'sale' 
  | 'payment' 
  | 'refund' 
  | 'discount' 
  | 'invoice_adjustment' 
  | 'expense' 
  | 'debt_settlement'
  | 'deposit'
  | 'balance_adjustment';

export interface CustomerBalanceAdjustmentParams {
  customerId: string;
  action: 'credit' | 'debit'; // 'credit' = افزایش اعتبار / شارژ کیف پول / تسویه بدهی (+), 'debit' = افزایش بدهی / کسر از حساب (-)
  amount: number;
  paymentMethod?: PaymentMethod;
  posDeviceId?: string;
  notes?: string;
  targetInvoiceId?: string; // شناسه فاکتور هدف جهت اولویت در تسویه
}

export interface Transaction {
  id: string;
  transactionNumber: number;
  date: string;
  time: string;
  type: TransactionType;
  typeTitle: string;
  amount: number;
  paymentMethod: PaymentMethod;
  posDeviceId?: string;
  posDeviceName?: string;
  sessionId?: string;
  invoiceId?: string;
  customerId?: string;
  customerName?: string;
  recordedBy: string;
  description: string;
  createdAt: string;
}

export type ExpenseCategory = 
  | 'inventory' 
  | 'salary' 
  | 'rent' 
  | 'utilities' 
  | 'repairs' 
  | 'equipment' 
  | 'marketing' 
  | 'other';

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  categoryTitle: string;
  amount: number;
  date: string;
  time: string;
  paymentMethod: PaymentMethod;
  recordedBy: string;
  notes?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  date: string;
  time: string;
  userName: string;
  userRole: Role;
  actionType: 'create' | 'update' | 'delete' | 'start_timer' | 'stop_timer' | 'checkout' | 'payment' | 'adjustment' | 'login' | 'system';
  actionTitle: string;
  module: 'sessions' | 'games' | 'pricing' | 'invoices' | 'customers' | 'accounting' | 'expenses' | 'settings' | 'auth' | 'canteen';
  moduleTitle: string;
  recordId: string;
  description: string;
  oldValue?: string;
  newValue?: string;
}

// تعداد مهر (تمبر) کارت وفاداری به ازای هر واحد زمانی بازی
export interface LoyaltyStampRules {
  perHour: number; // بازی‌های ساعتی: مهر به ازای هر ۱ ساعت
  per30Min: number; // بازی‌های نیم‌ساعتی: مهر به ازای هر ۳۰ دقیقه
  per15Min: number; // بازی‌های ربع‌ساعتی: مهر به ازای هر ۱۵ دقیقه
}

export interface SystemSettings {
  parkName: string;
  parkTagline: string;
  parkAddress: string;
  parkPhone: string;
  taxRatePercent: number; // e.g. 0 or 10
  isTaxActive: boolean;
  currencyUnit: string;
  autoWeekendTariff: boolean;
  receiptFooterText: string;
  receiptHeaderNotice: string;
  loyaltyStampRules?: LoyaltyStampRules;
}

export interface ShiftReport {
  id: string;
  shiftNumber: number;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  operatorId: string;
  operatorName: string;
  operatorRole: string;
  // Financial totals during shift
  totalRevenue: number;
  totalCash: number;
  totalPos: number;
  totalTransfer: number;
  totalDiscount: number;
  totalTax: number;
  totalExpenses: number;
  netCashBalance: number; // cash collected - cash expenses
  // Transaction and session counts
  invoicesCount: number;
  sessionsCompletedCount: number;
  sessionsActiveCount: number;
  expensesCount: number;
  // Breakdown by POS
  posBreakdown?: { posDeviceId?: string; posName: string; amount: number }[];
  // Physical cash drawer verification
  actualCashInDrawer?: number;
  cashDifference?: number;
  notes?: string;
  invoicesSnapshot?: Invoice[];
  createdAt: string;
}

export interface SmsSettings {
  apiKey: string;
  lineNumber: string;
  isWelcomeSmsEnabled: boolean;
  welcomeSmsTemplate: string;
  isLoyaltySmsEnabled: boolean;
  loyaltySmsTemplate: string;
}

export interface SmsLogEntry {
  id: string;
  mobile: string;
  customerName?: string;
  type: 'welcome' | 'loyalty' | 'custom' | 'test';
  typeTitle: string;
  message: string;
  status: 'success' | 'failed';
  apiMessage?: string;
  cost?: number;
  messageId?: number;
  date: string;
  time: string;
  createdAt: string;
}

export type ReturnReason =
  | 'defective'
  | 'customer_regret'
  | 'exchange'
  | 'wrong_entry'
  | 'other';

export interface StoreReturn {
  id: string;
  returnNumber: number; // e.g. 5001
  date: string; // Persian date
  time: string; // HH:mm
  invoiceId?: string;
  invoiceNumber?: number;
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  unitPrice: number;
  totalRefundAmount: number;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  refundMethod: PaymentMethod;
  refundMethodTitle: string;
  posDeviceId?: string;
  posDeviceName?: string;
  reason: ReturnReason;
  reasonTitle: string;
  reasonDescription?: string;
  operatorName: string;
  restockInventory: boolean;
  createdAt: string;
}

