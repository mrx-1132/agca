import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  UserPlus,
  Users,
  Search,
  Phone,
  FileText,
  User,
  Check,
  Sparkles,
  AlertCircle,
  CreditCard,
  Info,
  CheckCircle2,
  Gift,
  MessageSquare,
  Send,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import { formatToman, toPersianDigits } from '../../utils/formatters';
import {
  isValidIranianMobile,
  normalizeIranianMobile,
  populateSmsTemplate,
} from '../../services/smsService';

export const NewSessionModal: React.FC = () => {
  const { closeModal, startNewSession, customers, settings, smsSettings, smsCredit } = useApp();

  const [activeTab, setActiveTab] = useState<'club' | 'new'>('club');

  // Customer Club Selection State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // New Customer Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');

  // Calculate next customer code preview
  const estimatedCode = useMemo(() => {
    const maxCode = customers.reduce((max, c) => Math.max(max, c.customerCode || 1000), 1000);
    return maxCode + 1;
  }, [customers]);

  // SMS Welcome states for new customer registration
  const [sendWelcomeSms, setSendWelcomeSms] = useState(smsSettings.isWelcomeSmsEnabled);
  const [customWelcomeText, setCustomWelcomeText] = useState('');
  const [hasManuallyEditedText, setHasManuallyEditedText] = useState(false);

  const isValidPhone = isValidIranianMobile(phone);

  // Generate default populated welcome message
  const generatedDefaultText = useMemo(() => {
    const fullName = `${firstName.trim() || 'مشتری'} ${lastName.trim()}`.trim();
    return populateSmsTemplate(smsSettings.welcomeSmsTemplate, {
      name: fullName,
      code: estimatedCode,
      club: settings.parkName || 'Atom Game Club',
      phone: settings.parkPhone || '',
    });
  }, [firstName, lastName, estimatedCode, settings.parkName, settings.parkPhone, smsSettings.welcomeSmsTemplate]);

  // Keep customWelcomeText in sync with name changes unless operator customized it
  useEffect(() => {
    if (!hasManuallyEditedText) {
      setCustomWelcomeText(generatedDefaultText);
    }
  }, [generatedDefaultText, hasManuallyEditedText]);

  const handleResetSmsTemplate = () => {
    setCustomWelcomeText(generatedDefaultText);
    setHasManuallyEditedText(false);
  };

  const handleInsertTag = (tag: string) => {
    setCustomWelcomeText((prev) => prev + ` {${tag}}`);
    setHasManuallyEditedText(true);
  };

  const smsCharCount = customWelcomeText.length;
  const smsPages = smsCharCount <= 70 ? 1 : Math.ceil((smsCharCount - 70) / 67) + 1;

  // Common State
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  // Filtered club members
  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) {
      // Sort by recent / most visits
      return [...customers].sort((a, b) => b.totalVisits - a.totalVisits).slice(0, 10);
    }
    const q = searchQuery.toLowerCase().trim();
    return customers.filter(
      (c) =>
        c.firstName.toLowerCase().includes(q) ||
        c.lastName.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.customerCode && String(c.customerCode).includes(q))
    );
  }, [customers, searchQuery]);

  const cleanEnteredPhone = phone.trim();
  const enteredFullName = `${firstName.trim()} ${lastName.trim()}`.trim();

  // Find if phone matches an existing customer
  const phoneMatchedCustomer = useMemo(() => {
    if (!cleanEnteredPhone) return null;
    return customers.find((c) => c.phone && c.phone.trim() === cleanEnteredPhone) || null;
  }, [customers, cleanEnteredPhone]);

  // Find if there are existing customers with the EXACT SAME full name but DIFFERENT phone
  const sameNameExistingCustomers = useMemo(() => {
    if (!enteredFullName) return [];
    return customers.filter(
      (c) =>
        `${c.firstName} ${c.lastName}`.trim().toLowerCase() === enteredFullName.toLowerCase() &&
        (!cleanEnteredPhone || (c.phone && c.phone.trim() !== cleanEnteredPhone))
    );
  }, [customers, enteredFullName, cleanEnteredPhone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (activeTab === 'club') {
      if (!selectedCustomer) {
        setError('لطفاً یک مشتری از باشگاه مشتریان انتخاب کنید یا به تب «ثبت مشتری جدید» بروید.');
        return;
      }
      startNewSession(
        selectedCustomer.firstName,
        selectedCustomer.lastName,
        selectedCustomer.phone,
        notes,
        selectedCustomer.id
      );
      closeModal();
    } else {
      if (!firstName.trim() || !lastName.trim()) {
        setError('لطفاً نام و نام خانوادگی مشتری را وارد کنید.');
        return;
      }
      startNewSession(
        firstName.trim(),
        lastName.trim(),
        phone.trim() || undefined,
        notes,
        undefined,
        {
          sendWelcomeSms: sendWelcomeSms && isValidPhone,
          customWelcomeText: customWelcomeText.trim(),
        }
      );
      closeModal();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[92vh] flex flex-col">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">شروع جلسه جدید</h2>
            <p className="text-xs text-slate-400">
              افتتاح کارت حضور و ثبت مشخصات مشتری در شهربازی
            </p>
          </div>
        </div>

        {/* Tab Switcher: Club vs New */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl mb-4 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('club');
              setError('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'club'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>انتخاب از باشگاه مشتریان</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'club' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {toPersianDigits(customers.length)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('new');
              setError('');
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'new'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>ثبت مشتری جدید</span>
          </button>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col space-y-3.5">
          {activeTab === 'club' ? (
            /* TAB 1: Select from Customer Club */
            <div className="flex-1 overflow-hidden flex flex-col space-y-3">
              {/* Search input */}
              <div className="relative shrink-0">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی کد اشتراک (مثلاً ۱۰۰۱)، نام خانوادگی یا شماره تلفن..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Selected Customer Highlight (if any) */}
              {selectedCustomer && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-slate-200 shrink-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-amber-400">
                          {selectedCustomer.firstName} {selectedCustomer.lastName}
                        </span>
                        <span className="text-[10px] bg-amber-500 text-slate-950 font-mono font-bold px-1.5 py-0.2 rounded">
                          کد اشتراک: {toPersianDigits(selectedCustomer.customerCode)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                        شماره تماس: {selectedCustomer.phone ? toPersianDigits(selectedCustomer.phone) : 'بدون شماره'} ·{' '}
                        {toPersianDigits(selectedCustomer.totalVisits)} بار حضور
                      </div>

                      {/* Loyalty Badge in NewSessionModal */}
                      {(() => {
                        const unredeemed = selectedCustomer.loyaltyCard?.earnedRewards?.find((r) => !r.isRedeemed);
                        const acts = selectedCustomer.loyaltyCard?.currentCycleActivities || [];
                        if (unredeemed || acts.length >= 10) {
                          const rewardGame = unredeemed?.gameName || 'بازی برگزیده';
                          return (
                            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-emerald-300 font-bold bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 rounded-lg w-fit">
                              <Gift className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>جایزه کارت وفاداری آماده: ۱ دست رایگان «{rewardGame}»</span>
                            </div>
                          );
                        } else if (acts.length > 0) {
                          return (
                            <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-300/90 font-medium">
                              <span>کارت وفاداری: {toPersianDigits(acts.length)} از ۱۰ فعالیت ثبت‌شده</span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    className="text-xs text-slate-400 hover:text-rose-400 transition-colors p-1"
                  >
                    تغییر
                  </button>
                </div>
              )}

              {/* Customers list */}
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-56">
                {filteredCustomers.length === 0 ? (
                  <div className="py-8 text-center text-slate-500 text-xs">
                    مشتری در باشگاه با این مشخصات یافت نشد.
                    <button
                      type="button"
                      onClick={() => setActiveTab('new')}
                      className="block mx-auto mt-2 text-amber-400 hover:underline font-semibold"
                    >
                      + ثبت به عنوان مشتری جدید
                    </button>
                  </div>
                ) : (
                  filteredCustomers.map((c) => {
                    const isSelected = selectedCustomer?.id === c.id;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setSelectedCustomer(c)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 text-xs ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-slate-100 ring-1 ring-amber-500/30'
                            : 'bg-slate-950 border-slate-800/80 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                              isSelected
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-900 border border-slate-800 text-slate-400'
                            }`}
                          >
                            <User className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-100">
                                {c.firstName} {c.lastName}
                              </span>
                              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-mono font-bold">
                                کد: {toPersianDigits(c.customerCode)}
                              </span>
                              {c.balanceDebt > 0 && (
                                <span className="text-[10px] bg-rose-500/15 border border-rose-500/30 text-rose-400 px-1 rounded font-mono">
                                  بدهی: {formatToman(c.balanceDebt)}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                              <span className="text-slate-300 font-bold">{c.phone ? toPersianDigits(c.phone) : 'بدون تلفن'}</span>
                              <span>·</span>
                              <span>{toPersianDigits(c.totalVisits)} بار مراجعه</span>
                            </div>
                          </div>
                        </div>

                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-slate-700 shrink-0" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* TAB 2: Register New Customer */
            <div className="space-y-3 overflow-y-auto pr-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    نام مشتری <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      autoFocus
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="مثال: علی"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    نام خانوادگی <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="مثال: رضایی"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    شماره موبایل <span className="text-slate-500 text-[11px]">(جهت باشگاه مشتریان و ارسال پیامک)</span>
                  </label>
                  {phone && (
                    <span
                      className={`text-[10px] font-bold ${
                        isValidPhone ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isValidPhone ? '✓ شماره معتبر ایران' : '⚠️ نامعتبر (۱۱ رقم با ۰۹)'}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    dir="ltr"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-2 text-xs text-slate-100 placeholder-slate-500 text-right focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              {/* SMS.IR WELCOME SECTION - بخش اختصاصی ارسال پیامک خوش‌آمدگویی سامانه SMS.ir */}
              {!phoneMatchedCustomer && (
                <div className="p-3 rounded-xl bg-slate-950 border border-indigo-500/30 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={sendWelcomeSms}
                        onChange={(e) => setSendWelcomeSms(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-500 focus:ring-0 bg-slate-900 border-slate-700 cursor-pointer"
                      />
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                        <span>ارسال پیامک خوش‌آمدگویی (سامانه SMS.ir)</span>
                      </span>
                    </label>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded font-mono">
                        خط: {smsSettings.lineNumber || '30002108029408'}
                      </span>
                      {smsCredit !== null && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          اعتبار: {toPersianDigits(smsCredit)}
                        </span>
                      )}
                    </div>
                  </div>

                  {sendWelcomeSms && (
                    <div className="space-y-2 pt-2 border-t border-slate-800/80 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-300 font-semibold flex items-center gap-1">
                          <span>متن پیامک خوش‌آمدگویی (قابل ویرایش):</span>
                        </span>

                        <button
                          type="button"
                          onClick={handleResetSmsTemplate}
                          title="بازنشانی به متن پیش‌فرض قالب"
                          className="text-[10px] text-slate-400 hover:text-amber-400 flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>متن پیش‌فرض</span>
                        </button>
                      </div>

                      <textarea
                        rows={3}
                        value={customWelcomeText}
                        onChange={(e) => {
                          setCustomWelcomeText(e.target.value);
                          setHasManuallyEditedText(true);
                        }}
                        placeholder="متن پیامک خوش‌آمدگویی..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 leading-relaxed resize-none font-sans"
                      />

                      {/* Template Variable Tags */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10px] text-slate-500">افزودن متغیر:</span>
                        {[
                          { tag: 'name', label: 'نام مشتری' },
                          { tag: 'code', label: 'کد اشتراک' },
                          { tag: 'club', label: 'نام شهربازی' },
                          { tag: 'phone', label: 'تلفن تماس' },
                        ].map((item) => (
                          <button
                            key={item.tag}
                            type="button"
                            onClick={() => handleInsertTag(item.tag)}
                            className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-indigo-300 text-[10px] transition-colors cursor-pointer font-mono"
                          >
                            +{item.label}
                          </button>
                        ))}
                      </div>

                      {/* Character count & status */}
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                        <span>
                          طول پیام:{' '}
                          <strong className="text-slate-200 font-mono">
                            {toPersianDigits(smsCharCount)}
                          </strong>{' '}
                          کاراکتر ({toPersianDigits(smsPages)} پیامک فارسی)
                        </span>
                        {!isValidPhone && phone && (
                          <span className="text-rose-400">
                            شماره نامعتبر است (پیامک ارسال نخواهد شد)
                          </span>
                        )}
                        {isValidPhone && (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <Send className="w-3 h-3" />
                            آماده ارسال به {phone}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Case 1: Phone matches an existing customer in club */}
              {phoneMatchedCustomer && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold flex items-center gap-1.5 flex-wrap">
                      <span>شماره متعلق به مشتری عضو باشگاه است:</span>
                      <span className="text-emerald-200">
                        «{phoneMatchedCustomer.firstName} {phoneMatchedCustomer.lastName}»
                      </span>
                      <span className="bg-emerald-500/20 text-emerald-300 px-1 rounded font-mono font-bold">
                        کد: {toPersianDigits(phoneMatchedCustomer.customerCode)}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-400/90 leading-relaxed">
                      جلسه به عنوان <strong>مراجعه مجدد</strong> همین مشتری ثبت شده و سابقه حضور ایشان به{' '}
                      {toPersianDigits(phoneMatchedCustomer.totalVisits + 1)} بار افزایش می‌یابد.
                    </p>
                  </div>
                </div>
              )}

              {/* Case 2: Same Name detected, but Phone is Different or New */}
              {!phoneMatchedCustomer && sameNameExistingCustomers.length > 0 && (
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold text-sky-200">
                      تشخیص تشابه اسمی با شماره تماس متفاوت:
                    </div>
                    <p className="text-[11px] text-sky-300/90 leading-relaxed">
                      مشتری دیگری با همین نام «{enteredFullName}» (کد اشتراک:{' '}
                      {toPersianDigits(sameNameExistingCustomers[0].customerCode)} با شماره{' '}
                      {sameNameExistingCustomers[0].phone
                        ? toPersianDigits(sameNameExistingCustomers[0].phone)
                        : 'بدون شماره'}
                      ) در سیستم ثبت است.
                      <br />
                      چون شماره تماس متفاوت است، سیستم این فرد را به عنوان{' '}
                      <strong>مشتری جدید با کد اشتراک اختصاصی مجزا</strong> ثبت خواهد کرد.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Common Field: Notes (کد دستبند، همراهان و...) */}
          <div className="shrink-0 pt-1">
            <label className="block text-[11px] font-medium text-slate-300 mb-1">
              توضیحات یا کد دستبند <span className="text-slate-500">(اختیاری)</span>
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-slate-500 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="تعداد همراهان، کد دستبند، موارد ویژه..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800 shrink-0">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={activeTab === 'club' ? !selectedCustomer : !firstName.trim() || !lastName.trim()}
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {activeTab === 'club' && selectedCustomer
                  ? `شروع جلسه برای ${selectedCustomer.firstName} ${selectedCustomer.lastName}`
                  : phoneMatchedCustomer
                  ? `ثبت مراجعه مجدد ${phoneMatchedCustomer.firstName} ${phoneMatchedCustomer.lastName} (کد: ${toPersianDigits(phoneMatchedCustomer.customerCode)})`
                  : sameNameExistingCustomers.length > 0
                  ? `ثبت مشتری جدید با کد اختصاصی (${enteredFullName})`
                  : 'ایجاد و شروع جلسه'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
