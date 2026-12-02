import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Eye,
  EyeOff,
  Copy,
  Check,
  Sparkles,
  Smartphone,
  Gift,
  UserPlus,
  ShieldCheck,
  Hash,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { toPersianDigits, getPersianDate } from '../../utils/formatters';
import {
  populateSmsTemplate,
  isValidIranianMobile,
  normalizeIranianMobile,
  getSmsIrLines,
} from '../../services/smsService';

export const SmsSettingsSection: React.FC = () => {
  const {
    smsSettings,
    updateSmsSettings,
    smsLogs,
    smsCredit,
    refreshSmsCredit,
    sendTestSms,
    settings,
  } = useApp();

  const [form, setForm] = useState(smsSettings);
  const [showApiKey, setShowApiKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [isRefreshingCredit, setIsRefreshingCredit] = useState(false);
  const [isTestingSend, setIsTestingSend] = useState(false);

  // Test SMS form state
  const [testMobile, setTestMobile] = useState('');
  const [testText, setTestText] = useState('سلام! این یک پیامک آزمایشی از سامانه شهربازی و گیم‌کلاب اتم است.');

  // Available lines
  const [availableLines, setAvailableLines] = useState<number[]>([30002108029408]);
  const [isLoadingLines, setIsLoadingLines] = useState(false);

  useEffect(() => {
    setForm(smsSettings);
  }, [smsSettings]);

  useEffect(() => {
    if (smsSettings.apiKey) {
      setIsLoadingLines(true);
      getSmsIrLines(smsSettings.apiKey)
        .then((res) => {
          if (res.success && res.lines.length > 0) {
            setAvailableLines(res.lines);
          }
        })
        .finally(() => setIsLoadingLines(false));
    }
  }, [smsSettings.apiKey]);

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(form.apiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleRefresh = async () => {
    setIsRefreshingCredit(true);
    await refreshSmsCredit();
    setTimeout(() => setIsRefreshingCredit(false), 600);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSmsSettings(form);
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidIranianMobile(testMobile)) {
      alert('لطفاً شماره موبایل ۱۱ رقمی معتبر وارد کنید (مثال: ۰۹۱۲۳۴۵۶۷۸۹)');
      return;
    }
    setIsTestingSend(true);
    await sendTestSms(testMobile, testText);
    setIsTestingSend(false);
  };

  const insertTagIntoWelcome = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      welcomeSmsTemplate: prev.welcomeSmsTemplate + ` {${tag}}`,
    }));
  };

  const insertTagIntoLoyalty = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      loyaltySmsTemplate: prev.loyaltySmsTemplate + ` {${tag}}`,
    }));
  };

  // Live sample previews
  const sampleWelcomePreview = populateSmsTemplate(form.welcomeSmsTemplate, {
    name: 'علی رضایی',
    code: '1001',
    club: settings.parkName || 'Atom Game Club',
    phone: settings.parkPhone || '021-88888888',
  });

  const sampleLoyaltyPreview = populateSmsTemplate(form.loyaltySmsTemplate, {
    name: 'مریم سعادت',
    game: 'ایرهاکی ۲ نفره',
    club: settings.parkName || 'Atom Game Club',
    code: '1002',
    phone: settings.parkPhone || '021-88888888',
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* 1. Header & Live Connection Status Card */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-inner">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-100">
                  سامانه پیامک SMS.ir (ارسال خودکار پیامک مشتریان)
                </h3>
                <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  REST API v1 فعال
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                ارسال خودکار پیامک خوش‌آمدگویی هنگام ثبت مشتری جدید و پیامک تبریک تکمیل کارت وفاداری ۱۰ فعالیته
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshingCredit}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="استعلام مجدد اعتبار"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isRefreshingCredit ? 'animate-spin text-amber-400' : ''}`} />
              <span>استعلام اعتبار</span>
            </button>
          </div>
        </div>

        {/* Live KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-[10px] block font-medium">موجودی شارژ حساب پیامک:</span>
              <span className="text-sm font-extrabold text-emerald-400 font-mono mt-0.5 block">
                {smsCredit !== null ? `${toPersianDigits(smsCredit)} پیامک` : 'در حال بررسی...'}
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>

          <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-[10px] block font-medium">خط فرستنده اختصاصی:</span>
              <span className="text-xs font-mono font-bold text-amber-300 mt-0.5 block" dir="ltr">
                {form.lineNumber || '30002108029408'}
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Hash className="w-4 h-4" />
            </div>
          </div>

          <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-[10px] block font-medium">کل پیامک‌های ارسالی امروز:</span>
              <span className="text-sm font-extrabold text-slate-100 font-mono mt-0.5 block">
                {toPersianDigits(
                  smsLogs.filter((l) => l.date === getPersianDate()).length
                )}{' '}
                پیامک
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. API Credentials & Gateway Setup Form */}
      <form onSubmit={handleSaveSettings} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs shadow-xl">
        <h4 className="text-xs font-bold text-slate-200 border-b border-slate-800 pb-2 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-400" />
          <span>پیکربندی کلید وب‌سرویس و خط پیامکی (SMS.ir)</span>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-300 font-medium mb-1">کلید وب‌سرویس (API Key):</label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                required
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-3 pl-20 py-2 font-mono text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
              />
              <div className="absolute left-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="p-1 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
                  title={showApiKey ? 'مخفی‌سازی' : 'نمایش'}
                >
                  {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleCopyApiKey}
                  className="p-1 rounded text-slate-400 hover:text-amber-400 cursor-pointer"
                  title="کپی کلید"
                >
                  {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              کلید اختصاصی ارائه‌شده توسط SMS.ir برای احراز هویت درخواست‌های ارسال پیامک
            </p>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">شماره خط ارسال پیامک:</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={form.lineNumber}
                onChange={(e) => setForm({ ...form, lineNumber: e.target.value })}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-amber-500 text-xs text-left"
                dir="ltr"
              />
              {availableLines.length > 0 && (
                <select
                  value={form.lineNumber}
                  onChange={(e) => setForm({ ...form, lineNumber: e.target.value })}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2 text-xs text-slate-300 focus:outline-none focus:border-amber-500"
                >
                  {availableLines.map((line) => (
                    <option key={line} value={line}>
                      خط {line}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              شماره ۳۰۰۰ متصل به حساب کاربری SMS.ir شما
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-md cursor-pointer"
          >
            ذخیره تغییرات وب‌سرویس
          </button>
        </div>
      </form>

      {/* 3. Customizable Message Templates Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Template 1: Welcome SMS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3.5 text-xs shadow-xl flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-100 text-xs">۱. پیامک خوش‌آمدگویی (ثبت مشتری جدید)</h4>
                  <span className="text-[10px] text-slate-400">ارسال خودکار بلافاصله پس از ثبت مشتری در سیستم</span>
                </div>
              </div>

              {/* Toggle switch */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isWelcomeSmsEnabled}
                  onChange={(e) => setForm({ ...form, isWelcomeSmsEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500" />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-slate-300 font-medium text-[11px]">متن الگو (با امکان ویرایش):</label>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-400">درج متغیر:</span>
                  <button
                    type="button"
                    onClick={() => insertTagIntoWelcome('name')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-mono cursor-pointer"
                  >
                    نام
                  </button>
                  <button
                    type="button"
                    onClick={() => insertTagIntoWelcome('code')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-mono cursor-pointer"
                  >
                    کد اشتراک
                  </button>
                  <button
                    type="button"
                    onClick={() => insertTagIntoWelcome('club')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-mono cursor-pointer"
                  >
                    نام مجموعه
                  </button>
                </div>
              </div>

              <textarea
                rows={3}
                value={form.welcomeSmsTemplate}
                onChange={(e) => setForm({ ...form, welcomeSmsTemplate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 leading-relaxed resize-none"
              />
              <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1 font-mono">
                <span>تعداد کاراکتر: {toPersianDigits(form.welcomeSmsTemplate.length)}</span>
                <span>تعداد بخش پیامک: {toPersianDigits(Math.ceil(form.welcomeSmsTemplate.length / 70))}</span>
              </div>
            </div>

            {/* Live Mobile Mockup Preview */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 space-y-1.5">
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-medium">
                <Smartphone className="w-3.5 h-3.5 text-sky-400" />
                <span>پیش‌نمایش در موبایل مشتری:</span>
              </span>
              <div className="p-2.5 rounded-lg bg-sky-950/20 border border-sky-500/30 text-sky-100 text-[11px] leading-relaxed select-text font-sans">
                {sampleWelcomePreview}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateSmsSettings({
              isWelcomeSmsEnabled: form.isWelcomeSmsEnabled,
              welcomeSmsTemplate: form.welcomeSmsTemplate,
            })}
            className="w-full mt-2 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
          >
            ذخیره الگوی خوش‌آمدگویی
          </button>
        </div>

        {/* Template 2: Loyalty Card 10-Activity Reward SMS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3.5 text-xs shadow-xl flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                  <Gift className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-100 text-xs">۲. پیامک جایزه کارت وفاداری (۱۰ فعالیته)</h4>
                  <span className="text-[10px] text-slate-400">ارسال خودکار در لحظه تکمیل ۱۰ فعالیت و تعلق هدیه</span>
                </div>
              </div>

              {/* Toggle switch */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isLoyaltySmsEnabled}
                  onChange={(e) => setForm({ ...form, isLoyaltySmsEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500" />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-slate-300 font-medium text-[11px]">متن الگو (با امکان ویرایش):</label>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-400">درج متغیر:</span>
                  <button
                    type="button"
                    onClick={() => insertTagIntoLoyalty('name')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-mono cursor-pointer"
                  >
                    نام
                  </button>
                  <button
                    type="button"
                    onClick={() => insertTagIntoLoyalty('game')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[10px] font-mono cursor-pointer"
                  >
                    نام بازی برنده
                  </button>
                  <button
                    type="button"
                    onClick={() => insertTagIntoLoyalty('club')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-mono cursor-pointer"
                  >
                    نام مجموعه
                  </button>
                </div>
              </div>

              <textarea
                rows={3}
                value={form.loyaltySmsTemplate}
                onChange={(e) => setForm({ ...form, loyaltySmsTemplate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 leading-relaxed resize-none"
              />
              <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1 font-mono">
                <span>تعداد کاراکتر: {toPersianDigits(form.loyaltySmsTemplate.length)}</span>
                <span>تعداد بخش پیامک: {toPersianDigits(Math.ceil(form.loyaltySmsTemplate.length / 70))}</span>
              </div>
            </div>

            {/* Live Mobile Mockup Preview */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 space-y-1.5">
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-medium">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span>پیش‌نمایش در موبایل مشتری:</span>
              </span>
              <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30 text-emerald-100 text-[11px] leading-relaxed select-text font-sans">
                {sampleLoyaltyPreview}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateSmsSettings({
              isLoyaltySmsEnabled: form.isLoyaltySmsEnabled,
              loyaltySmsTemplate: form.loyaltySmsTemplate,
            })}
            className="w-full mt-2 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
          >
            ذخیره الگوی کارت وفاداری
          </button>
        </div>
      </div>

      {/* 4. Live Test SMS Sender */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs shadow-xl">
        <h4 className="text-xs font-bold text-slate-200 border-b border-slate-800 pb-2 flex items-center gap-2">
          <Send className="w-4 h-4 text-amber-400" />
          <span>ارسال پیامک آزمایشی (تست زنده اتصال به مخابرات و سرور SMS.ir)</span>
        </h4>

        <form onSubmit={handleSendTest} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-300 font-medium mb-1">شماره موبایل گیرنده تست:</label>
            <input
              type="text"
              required
              placeholder="09123456789"
              value={testMobile}
              onChange={(e) => setTestMobile(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-amber-500 text-xs text-left"
              dir="ltr"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-slate-300 font-medium mb-1">متن پیامک تستی:</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={testText}
                onChange={(e) => setTestText(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
              />
              <button
                type="submit"
                disabled={isTestingSend || !testMobile.trim()}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isTestingSend ? 'در حال ارسال...' : 'ارسال پیامک تست'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* 5. SMS Logs History Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            <span>گزارش و تاریخچه پیامک‌های ارسالی ({toPersianDigits(smsLogs.length)})</span>
          </h4>
          <span className="text-[10px] text-slate-400">ثبت خودکار کلیه پیامک‌های موفق و ناموفق</span>
        </div>

        {smsLogs.length === 0 ? (
          <div className="py-8 text-center text-slate-500">
            هنوز پیامکی در این نشست ارسال نشده است. پیامک‌های ارسالی در اینجا ثبت خواهند شد.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/80 text-slate-400 sticky top-0">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">گیرنده</th>
                  <th className="py-2.5 px-3 font-semibold">مشتری</th>
                  <th className="py-2.5 px-3 font-semibold">نوع پیامک</th>
                  <th className="py-2.5 px-3 font-semibold">متن ارسال‌شده</th>
                  <th className="py-2.5 px-3 font-semibold">تاریخ و ساعت</th>
                  <th className="py-2.5 px-3 font-semibold text-center">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {smsLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-slate-300" dir="ltr">
                      {log.mobile}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-200">
                      {log.customerName || '-'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-slate-800 text-slate-300">
                        {log.typeTitle}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 max-w-xs truncate" title={log.message}>
                      {log.message}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">
                      {log.date} {log.time}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                          log.status === 'success'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {log.status === 'success' ? 'ارسال شد ✓' : 'ناموفق'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
