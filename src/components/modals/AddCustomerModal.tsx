import React, { useState, useEffect, useMemo } from 'react';
import { X, UserPlus, Phone, User, FileText, MessageSquare, Send, Sparkles, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import {
  isValidIranianMobile,
  normalizeIranianMobile,
  populateSmsTemplate,
} from '../../services/smsService';
import { toPersianDigits } from '../../utils/formatters';

interface Props {
  initialCustomer?: Customer;
}

export const AddCustomerModal: React.FC<Props> = ({ initialCustomer }) => {
  const {
    closeModal,
    addCustomer,
    updateCustomer,
    customers,
    customerCategories,
    settings,
    smsSettings,
    smsCredit,
  } = useApp();

  const [firstName, setFirstName] = useState(initialCustomer?.firstName || '');
  const [lastName, setLastName] = useState(initialCustomer?.lastName || '');
  const [phone, setPhone] = useState(initialCustomer?.phone || '');
  const [categoryId, setCategoryId] = useState(
    initialCustomer?.categoryId ||
      customerCategories.find((c) => c.isDefault)?.id ||
      customerCategories[0]?.id ||
      ''
  );
  const [notes, setNotes] = useState(initialCustomer?.notes || '');

  // Calculate next customer code preview
  const estimatedCode = useMemo(() => {
    if (initialCustomer?.customerCode) return initialCustomer.customerCode;
    const maxCode = customers.reduce((max, c) => Math.max(max, c.customerCode || 1000), 1000);
    return maxCode + 1;
  }, [customers, initialCustomer]);

  // SMS Welcome states
  const [sendWelcomeSms, setSendWelcomeSms] = useState(
    !initialCustomer && smsSettings.isWelcomeSmsEnabled
  );
  const [isEditingSmsText, setIsEditingSmsText] = useState(false);
  const [customWelcomeText, setCustomWelcomeText] = useState('');
  const [hasManuallyEditedText, setHasManuallyEditedText] = useState(false);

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

  // Keep customWelcomeText in sync with names unless manually edited
  useEffect(() => {
    if (!hasManuallyEditedText) {
      setCustomWelcomeText(generatedDefaultText);
    }
  }, [generatedDefaultText, hasManuallyEditedText]);

  const isValidPhone = isValidIranianMobile(phone);

  const handleResetSmsTemplate = () => {
    setCustomWelcomeText(generatedDefaultText);
    setHasManuallyEditedText(false);
  };

  const handleInsertTag = (tag: string) => {
    setCustomWelcomeText((prev) => prev + ` {${tag}}`);
    setHasManuallyEditedText(true);
  };

  const smsCharCount = customWelcomeText.length;
  // Persian SMS page calculation (70 chars first page, 67 for each additional)
  const smsPages = smsCharCount <= 70 ? 1 : Math.ceil((smsCharCount - 70) / 67) + 1;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;

    const matchedCategory = customerCategories.find((c) => c.id === categoryId);
    const categoryTitle = matchedCategory?.name || 'عادی (عمومی)';

    if (initialCustomer) {
      updateCustomer({
        ...initialCustomer,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        categoryId,
        categoryTitle,
        notes: notes.trim(),
      });
    } else {
      addCustomer(
        {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          categoryId,
          categoryTitle,
          membershipDate: '',
          notes: notes.trim(),
        },
        {
          sendWelcomeSms: sendWelcomeSms && isValidPhone,
          customWelcomeText: customWelcomeText.trim(),
        }
      );
    }
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {initialCustomer ? 'ویرایش اطلاعات مشتری' : 'ثبت مشتری جدید در باشگاه'}
            </h2>
            <p className="text-xs text-slate-400">
              {initialCustomer ? 'ویرایش مشخصات فردی' : `کد اشتراک پیشنهادی: #${toPersianDigits(estimatedCode)}`}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">نام *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="علی"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">نام خانوادگی *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="رضایی"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-medium">شماره تماس (موبایل)</label>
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
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              dir="ltr"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-right font-mono text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">دسته‌بندی و عضویت مشتری</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              {customerCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} {cat.discountPercent ? `(٪${toPersianDigits(cat.discountPercent)} تخفیف ویژه)` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* SMS.IR WELCOME SECTION (ارسال پیامک خوش‌آمدگویی با متن قابل تغییر) */}
          {!initialCustomer && (
            <div className="p-3 rounded-xl bg-slate-950 border border-indigo-500/30 space-y-2.5">
              <div className="flex items-center justify-between">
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
                      <span>متن پیامک ارسالی (قابل ویرایش و شخصی‌سازی):</span>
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
                        پیامک پس از تصحیح شماره ارسال خواهد شد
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

          <div>
            <label className="block text-slate-300 font-medium mb-1">یادداشت و اطلاعات تکمیلی</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="تعداد فرزندان، علایق، تخفیف‌های ویژه..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{initialCustomer ? 'ذخیره تغییرات' : 'ثبت در سیستم'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
