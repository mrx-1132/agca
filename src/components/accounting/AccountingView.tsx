import React, { useState } from 'react';
import {
  Wallet,
  DollarSign,
  TrendingUp,
  Receipt,
  CreditCard,
  Banknote,
  Landmark,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, getPersianDate, exportToCSV, toPersianDigits } from '../../utils/formatters';

export const AccountingView: React.FC = () => {
  const { transactions, invoices, expenses, openModal, customers } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'expenses'>('overview');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');

  const todayStr = getPersianDate();

  // Financial aggregates
  const totalSales = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalCollected = invoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const totalGamesRevenue = invoices.reduce((sum, inv) => sum + inv.subtotalGames, 0);
  const totalFoodRevenue = invoices.reduce((sum, inv) => sum + inv.subtotalFood, 0);
  const totalDiscounts = invoices.reduce((sum, inv) => sum + inv.discount, 0);
  const totalTax = invoices.reduce((sum, inv) => sum + inv.taxAmount, 0);

  const posTotal = transactions
    .filter((t) => t.paymentMethod === 'pos' && t.type === 'payment')
    .reduce((sum, t) => sum + t.amount, 0);

  const cashTotal = transactions
    .filter((t) => t.paymentMethod === 'cash' && t.type === 'payment')
    .reduce((sum, t) => sum + t.amount, 0);

  const transferTotal = transactions
    .filter((t) => t.paymentMethod === 'transfer' && t.type === 'payment')
    .reduce((sum, t) => sum + t.amount, 0);

  const customerDebtsTotal = customers.reduce((sum, c) => sum + (c.balanceDebt > 0 ? c.balanceDebt : 0), 0);
  const customerCreditsTotal = customers.reduce((sum, c) => sum + (c.balanceDebt < 0 ? Math.abs(c.balanceDebt) : 0), 0);
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const netProfit = totalCollected - totalExpenses;

  const handleExportTransactions = () => {
    const headers = [
      'شناسه تراکنش',
      'تاریخ',
      'ساعت',
      'نوع تراکنش',
      'مبلغ (تومان)',
      'روش پرداخت',
      'شماره فاکتور',
      'کاربر ثبت‌کننده',
      'توضیحات',
    ];
    const rows = transactions.map((t) => [
      `TX-${t.transactionNumber}`,
      t.date,
      t.time,
      t.typeTitle,
      t.amount,
      t.paymentMethod,
      t.invoiceId || '-',
      t.recordedBy,
      t.description,
    ]);
    exportToCSV(`transactions-${getPersianDate().replace(/\//g, '-')}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-400" />
            داشبورد مالی و حسابداری شهربازی
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            دفتر کل تراکنش‌ها، تفکیک درآمد بازی‌ها و بوفه، تراز مالی و ثبت مخارج جاری
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportTransactions}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>خروجی اکسل (CSV)</span>
          </button>
          <button
            onClick={() => openModal('add_expense')}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت هزینه جاری</span>
          </button>
        </div>
      </div>

      {/* Overview Stat Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>کل دریافتی ناخالص</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-base font-extrabold text-emerald-400 font-mono">
            {formatToman(totalCollected)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">از مجموع {toPersianDigits(invoices.length)} فاکتور</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>مجموع هزینه‌ها و مخارج</span>
            <ArrowUpRight className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-base font-extrabold text-rose-400 font-mono">
            {formatToman(totalExpenses)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">{toPersianDigits(expenses.length)} ردیف هزینه ثبت‌شده</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>تراز سود عملیاتی</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className={`text-base font-extrabold font-mono ${netProfit >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
            {formatToman(netProfit)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">درآمد خالص پس از کسر هزینه‌ها</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>مانده بدهی مشتریان</span>
            <CreditCard className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-base font-extrabold text-sky-400 font-mono">
            {formatToman(customerDebtsTotal)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
            <span>صورتحساب‌های نیازمند پیگیری</span>
            {customerCreditsTotal > 0 && (
              <span className="text-emerald-400 font-mono font-bold">
                شارژ اعتباری: +{formatToman(customerCreditsTotal)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Revenue & Payment Channels Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Category breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h3 className="font-bold text-xs text-slate-200 border-b border-slate-800 pb-2">
            تفکیک منابع درآمدی
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">درآمد بازی‌ها و تجهیزات تفریحی:</span>
              <span className="font-mono font-bold text-emerald-400">{formatToman(totalGamesRevenue)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">درآمد بوفه و خوراکی‌ها:</span>
              <span className="font-mono font-bold text-amber-400">{formatToman(totalFoodRevenue)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">مجموع تخفیف‌های اعطا‌شده:</span>
              <span className="font-mono font-bold text-rose-400">- {formatToman(totalDiscounts)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">مالیات ارزش افزوده وصولی:</span>
              <span className="font-mono font-bold text-slate-200">{formatToman(totalTax)}</span>
            </div>
          </div>
        </div>

        {/* Payment Methods breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h3 className="font-bold text-xs text-slate-200 border-b border-slate-800 pb-2">
            دریافتی به تفکیک روش‌های پرداخت
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-400">
                <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                کارتخوان‌های بانکی (POS):
              </span>
              <span className="font-mono font-bold text-slate-100">{formatToman(posTotal)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                وجوه نقد صندوق:
              </span>
              <span className="font-mono font-bold text-slate-100">{formatToman(cashTotal)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Landmark className="w-3.5 h-3.5 text-sky-400" />
                کارت به کارت و حواله بانکی:
              </span>
              <span className="font-mono font-bold text-slate-100">{formatToman(transferTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Transactions Ledger vs Expenses */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'overview'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            دفتر کل تراکنش‌ها ({toPersianDigits(transactions.length)})
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'expenses'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            فهرست هزینه‌ها ({toPersianDigits(expenses.length)})
          </button>
        </div>

        {activeTab === 'overview' ? (
          /* Transactions Table */
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
                  <tr>
                    <th className="py-3 px-4 font-semibold">شناسه تراکنش</th>
                    <th className="py-3 px-4 font-semibold">تاریخ و زمان</th>
                    <th className="py-3 px-4 font-semibold">نوع</th>
                    <th className="py-3 px-4 font-semibold">مبلغ</th>
                    <th className="py-3 px-4 font-semibold">روش پرداخت</th>
                    <th className="py-3 px-4 font-semibold">کاربر ثبت‌کننده</th>
                    <th className="py-3 px-4 font-semibold">شرح و توضیحات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-amber-400">
                        TX-{toPersianDigits(tx.transactionNumber)}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-300">
                        {tx.date} - {tx.time}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            tx.type === 'payment'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : tx.type === 'expense'
                              ? 'bg-rose-500/20 text-rose-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}
                        >
                          {tx.typeTitle}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold">
                        <span className={tx.type === 'expense' ? 'text-rose-400' : 'text-emerald-400'}>
                          {tx.type === 'expense' ? '-' : '+'} {formatToman(tx.amount)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{tx.paymentMethod}</td>
                      <td className="py-3 px-4 text-slate-400">{tx.recordedBy}</td>
                      <td className="py-3 px-4 text-slate-300">{tx.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Expenses Table */
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
                  <tr>
                    <th className="py-3 px-4 font-semibold">عنوان هزینه</th>
                    <th className="py-3 px-4 font-semibold">دسته‌بندی</th>
                    <th className="py-3 px-4 font-semibold">تاریخ و ساعت</th>
                    <th className="py-3 px-4 font-semibold">مبلغ هزینه</th>
                    <th className="py-3 px-4 font-semibold">ثبت‌کننده</th>
                    <th className="py-3 px-4 font-semibold">توضیحات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-100">{exp.title}</td>
                      <td className="py-3 px-4 text-slate-300">{exp.categoryTitle}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {exp.date} - {exp.time}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-rose-400">
                        {formatToman(exp.amount)}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{exp.recordedBy}</td>
                      <td className="py-3 px-4 text-slate-300">{exp.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
