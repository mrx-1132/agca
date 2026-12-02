import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Send,
  MessageSquare,
  Gift,
  UserCheck,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Hash,
  Smartphone,
  Info,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import {
  isValidIranianMobile,
  normalizeIranianMobile,
  populateSmsTemplate,
} from '../../services/smsService';
import { toPersianDigits } from '../../utils/formatters';
import { getLoyaltyCardAnalysis } from './CustomersView';

interface Props {
  customer: Customer;
  initialType?: 'welcome' | 'loyalty' | 'custom';
  onClose: () => void;
}

export const SendCustomerSmsModal: React.FC<Props> = ({
  customer,
  initialType = 'loyalty',
  onClose,
}) => {
  const {
    smsSettings,
    settings,
    sendCustomerSms,
    smsCredit,
    refreshSmsCredit,
  } = useApp();

  const [smsType, setSmsType] = useState<'loyalty' | 'welcome' | 'custom'>(initialType);
  const [phone, setPhone] = useState(customer.phone || '');
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{
    success: boolean;
    message: string;
    messageId?: number;
    cost?: number;
  } | null>(null);

  const analysis = useMemo(() => getLoyaltyCardAnalysis(customer), [customer]);
  const rewardGameName = analysis.currentRewardGameName || 'بازی برگزیده';

  // Compute pre-filled template text
  const getPreFilledText = (type: 'loyalty' | 'welcome' | 'custom') => {
    const fullName = `${customer.firstName} ${customer.lastName}`.trim();
    if (type === 'loyalty') {
      return populateSmsTemplate(smsSettings.loyaltySmsTemplate, {
        name: fullName,
        game: rewardGameName,
        club: settings.parkName || 'Atom Game Club',
        code: customer.customerCode,
        phone: settings.parkPhone || '',
      });
    } else if (type === 'welcome') {
      return populateSmsTemplate(smsSettings.welcomeSmsTemplate, {
        name: fullName,
        code: customer.customerCode,
        club: settings.parkName || 'Atom Game Club',
        phone: settings.parkPhone || '',
      });
    } else {
      return `سلام ${fullName} عزیز، `;
    }
  };

  // Initialize or update text when type changes
  useEffect(() => {
    setMessageText(getPreFilledText(smsType));
    setSendResult(null);
  }, [smsType, customer, smsSettings, rewardGameName, settings.parkName]);

  const isValidPhone = isValidIranianMobile(phone);

  const handleInsertTag = (tag: string) => {
    setMessageText((prev) => prev + ` {${tag}}`);
  };

  const handleResetToTemplate = () => {
    setMessageText(getPreFilledText(smsType));
  };

  const smsCharCount = messageText.length;
  const smsPages = smsCharCount <= 70 ? 1 : Math.ceil((smsCharCount - 70) / 67) + 1;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    if (!isValidPhone) {
      setSendResult({
        success: false,
        message: 'لطفاً شماره موبایل ۱۱ رقمی معتبر ایران با ۰۹ وارد کنید.',
      });
      return;
    }

    setIsSending(true);
    setSendResult(null);

    const customerWithCurrentPhone: Customer = {
      ...customer,
      phone: normalizeIranianMobile(phone),
    };

    const res = await sendCustomerSms(
      customerWithCurrentPhone,
      smsType,
      messageText.trim()
    );

    setIsSending(false);
    setSendResult(res);

    if (res.success) {
      refreshSmsCredit();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>ارسال پیامک از سامانه SMS.ir</span>
              <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                API مستقیم
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              ارسال پیامک اختصاصی برای «{customer.firstName} {customer.lastName}» (کد: #{toPersianDigits(customer.customerCode)})
            </p>
          </div>
        </div>

        {/* Type Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs font-bold mb-4">
          <button
            type="button"
            onClick={() => setSmsType('loyalty')}
            className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              smsType === 'loyalty'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>کارت وفاداری (هدیه)</span>
          </button>

          <button
            type="button"
            onClick={() => setSmsType('welcome')}
            className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              smsType === 'welcome'
                ? 'bg-indigo-500 text-slate-100 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>خوش‌آمدگویی</span>
          </button>

          <button
            type="button"
            onClick={() => setSmsType('custom')}
            className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              smsType === 'custom'
                ? 'bg-slate-700 text-slate-100 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>پیام دلخواه</span>
          </button>
        </div>

        {/* Loyalty reward context hint if in loyalty mode */}
        {smsType === 'loyalty' && (
          <div className="mb-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-amber-300">
              <Gift className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                جایزه برنده شده: <strong>«{rewardGameName}»</strong> (بیشترین بازی این دوره)
              </span>
            </div>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono font-bold">
              {toPersianDigits(Math.min(10, analysis.totalCount))}/۱۰ فعالیت
            </span>
          </div>
        )}

        <form onSubmit={handleSend} className="space-y-3.5 text-xs">
          {/* Mobile phone input */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-300 font-medium">شماره موبایل گیرنده:</label>
              {phone && (
                <span
                  className={`text-[10px] font-bold ${
                    isValidPhone ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isValidPhone ? '✓ شماره معتبر' : '⚠️ شماره باید ۱۱ رقم با ۰۹ باشد'}
                </span>
              )}
            </div>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              dir="ltr"
              required
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-right font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Editable SMS text area */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-300 font-medium">
                متن پیامک (قابل ویرایش و شخصی‌سازی):
              </label>
              <button
                type="button"
                onClick={handleResetToTemplate}
                className="text-[10px] text-slate-400 hover:text-amber-400 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>بازنشانی به متن قالب</span>
              </button>
            </div>

            <textarea
              rows={4}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              required
              placeholder="متن پیامک را اینجا بنویسید یا ویرایش کنید..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-xs focus:outline-none focus:border-indigo-500 leading-relaxed resize-none font-sans"
            />

            {/* Template Variables Helper */}
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span className="text-[10px] text-slate-500">افزودن برچسب خودکار:</span>
              {[
                { tag: 'name', label: 'نام مشتری' },
                { tag: 'game', label: 'بازی هدیه' },
                { tag: 'club', label: 'نام مجموعه' },
                { tag: 'code', label: 'کد اشتراک' },
              ].map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => handleInsertTag(item.tag)}
                  className="px-1.5 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-indigo-300 text-[10px] transition-colors cursor-pointer font-mono"
                >
                  +{item.label}
                </button>
              ))}
            </div>

            {/* Character & Page counter */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span>
                طول متن:{' '}
                <strong className="text-slate-200 font-mono">
                  {toPersianDigits(smsCharCount)}
                </strong>{' '}
                کاراکتر ({toPersianDigits(smsPages)} پیامک فارسی)
              </span>

              <span className="text-[10px] font-mono text-slate-400">
                خط ارسال: {smsSettings.lineNumber || '30002108029408'}
              </span>
            </div>
          </div>

          {/* Result Alert */}
          {sendResult && (
            <div
              className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs animate-in fade-in ${
                sendResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {sendResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-bold">{sendResult.message}</div>
                {sendResult.messageId && (
                  <div className="text-[10px] opacity-80 font-mono">
                    شناسه پیامک: {toPersianDigits(sendResult.messageId)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-800">
            <div className="text-[10px] text-slate-500">
              {smsCredit !== null && (
                <span>اعتبار حساب: {toPersianDigits(smsCredit)} پیامک</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                انصراف
              </button>

              <button
                type="submit"
                disabled={isSending || !isValidPhone || !messageText.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? 'در حال ارسال پیامک...' : 'ارسال پیامک با SMS.ir'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
