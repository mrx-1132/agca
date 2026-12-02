import React, { useState } from 'react';
import { X, Lock, ShieldCheck, UserCheck, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { toPersianDigits } from '../../utils/formatters';

interface Props {
  targetUserId: string;
}

export const SwitchUserModal: React.FC<Props> = ({ targetUserId }) => {
  const { closeModal, users, verifyAndSwitchUser } = useApp();
  const targetUser = users.find((u) => u.id === targetUserId);

  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  if (!targetUser) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin) {
      setError('لطفاً رمز عبور را وارد کنید.');
      return;
    }

    const success = verifyAndSwitchUser(targetUser.id, pin);
    if (success) {
      closeModal();
    } else {
      setError('رمز عبور وارد شده نادرست است. لطفاً مجدداً تلاش کنید.');
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl relative">
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Lock Icon Header */}
        <div className="text-center mb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-100">تأیید هویت و تغییر کاربر</h2>
          <p className="text-xs text-slate-400 mt-1">
            برای ورود به حساب کاربری پرسنل، وارد کردن رمز عبور الزامی است.
          </p>
        </div>

        {/* Target User Info Card */}
        <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl mb-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center font-bold text-sm shrink-0">
            {targetUser.role === 'admin' ? (
              <ShieldCheck className="w-5 h-5 text-rose-400" />
            ) : (
              <UserCheck className="w-5 h-5 text-amber-400" />
            )}
          </div>
          <div className="text-right">
            <div className="font-bold text-slate-100 text-xs">{targetUser.name}</div>
            <div className="text-[11px] text-amber-400 font-medium mt-0.5">
              {targetUser.roleTitle}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-slate-300 font-medium text-xs mb-1.5 text-right">
              رمز عبور / پین‌کد کاربری:
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                autoFocus
                required
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
                placeholder="رمز عبور..."
                dir="ltr"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-center text-sm font-mono tracking-widest text-slate-100 focus:outline-none focus:border-amber-500 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="text-[10px] text-slate-500 text-center mt-1.5">
              رمز پیش‌فرض تمام کاربران: <span className="font-mono text-slate-400">{toPersianDigits('1234')}</span> (قابل تغییر در بخش تنظیمات)
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors flex-1"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm flex items-center justify-center gap-1.5 flex-1"
            >
              <KeyRound className="w-4 h-4" />
              <span>تأیید و ورود</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
