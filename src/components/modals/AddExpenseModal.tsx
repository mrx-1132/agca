import React, { useState } from 'react';
import { X, DollarSign, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ExpenseCategory, PaymentMethod } from '../../types';
import { formatToman, formatInputNumber, parseInputNumber } from '../../utils/formatters';

export const AddExpenseModal: React.FC<Props> = () => {
  const { closeModal, addExpense } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('inventory');
  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pos');
  const [notes, setNotes] = useState('');

  const categoryTitles: Record<ExpenseCategory, string> = {
    inventory: 'خرید مواد غذایی و بوفه',
    repairs: 'تعمیرات و نگهداری دستگاه‌ها',
    salary: 'حقوق و دستمزد پرسنل',
    rent: 'اجاره بها',
    utilities: 'قبوض آب، برق و گاز',
    equipment: 'خرید تجهیزات و قطعات',
    marketing: 'تبلیغات و بازاریابی',
    other: 'سایر هزینه‌های جاری',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) return;

    addExpense(title.trim(), category, amount, paymentMethod, notes.trim());
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">ثبت هزینه جاری</h2>
            <p className="text-xs text-slate-400">ثبت فاکتورهای خرید، قبوض و مخارج روزانه شهربازی</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">
              عنوان هزینه <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: خرید روغن کمپرسور ایرهاکی یا قبوض برق"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">دسته‌بندی هزینه</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
              >
                {Object.entries(categoryTitles).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">روش پرداخت</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="pos">کارتخوان</option>
                <option value="transfer">انتقال بانکی</option>
                <option value="cash">نقدی</option>
                <option value="other">سایر</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-slate-300 font-medium">
                مبلغ هزینه (تومان) <span className="text-rose-400">*</span>
              </label>
              {amount > 0 && (
                <span className="text-amber-400 font-mono font-bold text-xs">
                  {formatToman(amount)}
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                required
                value={formatInputNumber(amount)}
                onChange={(e) => setAmount(parseInputNumber(e.target.value))}
                placeholder="۰"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-3 pl-12 py-2 text-left font-mono font-bold text-rose-400 focus:outline-none focus:border-amber-500"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none">
                تومان
              </span>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">توضیحات و شماره فاکتور</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="شماره پیگیری، نام فروشنده یا علت..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm"
            >
              ثبت هزینه
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface Props {}
