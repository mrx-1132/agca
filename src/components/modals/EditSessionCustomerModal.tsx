import React, { useState, useMemo } from 'react';
import { X, User, UserPlus, Users, Search, Phone, Check, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import { toPersianDigits, formatToman } from '../../utils/formatters';

interface Props {
  sessionId: string;
}

export const EditSessionCustomerModal: React.FC<Props> = ({ sessionId }) => {
  const { closeModal, sessions, customers, updateSessionCustomer } = useApp();
  const session = sessions.find((s) => s.id === sessionId);

  if (!session) return null;

  const [mode, setMode] = useState<'new' | 'existing'>('new');

  // New customer form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [saveAsNewCustomer, setSaveAsNewCustomer] = useState(true);

  // Existing customer search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) return customers.slice(0, 8);
    const q = searchQuery.toLowerCase().trim();
    return customers.filter(
      (c) =>
        c.firstName.toLowerCase().includes(q) ||
        c.lastName.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.customerCode && String(c.customerCode).includes(q))
    );
  }, [customers, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'existing') {
      if (!selectedCustomer) return;
      updateSessionCustomer(
        session.id,
        selectedCustomer.firstName,
        selectedCustomer.lastName,
        selectedCustomer.phone,
        selectedCustomer.id,
        false
      );
    } else {
      if (!firstName.trim() && !lastName.trim()) return;
      updateSessionCustomer(
        session.id,
        firstName.trim(),
        lastName.trim(),
        phone.trim() || undefined,
        undefined,
        saveAsNewCustomer
      );
    }

    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              تغییر و ثبت نام و نام‌خانوادگی مشتری
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              جلسه #{toPersianDigits(session.sessionIdNumber)} · نام فعلی:{' '}
              <span className="text-amber-400 font-semibold">{session.customerName}</span>
            </p>
          </div>
        </div>

        {/* Tab switch between New and Existing customer */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl mb-4 shrink-0">
          <button
            type="button"
            onClick={() => setMode('new')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'new'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>ثبت نام و فامیل جدید</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('existing')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'existing'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>انتخاب از باشگاه مشتریان</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden space-y-4">
          {mode === 'new' ? (
            <div className="space-y-3.5 overflow-y-auto pr-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    نام <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="مثال: علی"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    نام خانوادگی <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="مثال: حسینی"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  شماره موبایل (اختیاری)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-slate-100 font-mono text-left placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={saveAsNewCustomer}
                    onChange={(e) => setSaveAsNewCustomer(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
                  />
                  <span>ذخیره به عنوان مشتری دائمی در باشگاه مشتریان</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-hidden flex flex-col space-y-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی کد اشتراک (مثلاً ۱۰۲۴)، نام، فامیل یا شماره تلفن..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 max-h-56 pr-1">
                {filteredCustomers.length === 0 ? (
                  <div className="py-8 text-center text-slate-500">
                    مشتری با این مشخصات یافت نشد.
                  </div>
                ) : (
                  filteredCustomers.map((c) => {
                    const isSelected = selectedCustomer?.id === c.id;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setSelectedCustomer(c)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                            : 'bg-slate-950 border-slate-800/80 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-100">
                              {c.firstName} {c.lastName}
                            </span>
                            <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-mono font-bold">
                              کد: {toPersianDigits(c.customerCode)}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {c.phone ? (
                              <span className="text-slate-300 font-semibold">{toPersianDigits(c.phone)}</span>
                            ) : (
                              'بدون شماره تلفن'
                            )}{' '}
                            · {toPersianDigits(c.totalVisits)} بار مراجعه
                          </span>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-800 shrink-0 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg text-slate-400 hover:bg-slate-800 text-xs font-medium transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={
                mode === 'existing'
                  ? !selectedCustomer
                  : !firstName.trim() && !lastName.trim()
              }
              className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors shadow-sm"
            >
              تغییر و ذخیره نام مشتری
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
