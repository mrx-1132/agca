import React, { useState, useEffect } from 'react';
import { Search, UserCheck, ShieldCheck, Clock, Sparkles, Sun, Moon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getPersianDateFull, getTimeWithSeconds, toPersianDigits } from '../utils/formatters';

export const Header: React.FC = () => {
  const { currentUser, users, searchQuery, setSearchQuery, settings, openModal, theme, toggleTheme } = useApp();
  const [currentTime, setCurrentTime] = useState<string>(getTimeWithSeconds());
  const [currentDate, setCurrentDate] = useState<string>(getPersianDateFull());

  const handleUserSelect = (targetId: string) => {
    if (targetId === currentUser.id) return;
    openModal('switch_user', { targetUserId: targetId });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(getTimeWithSeconds());
      setCurrentDate(getPersianDateFull());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-6 flex items-center justify-between gap-4 sticky top-0 z-30 select-none">
      {/* Zone 1: Brand title & Tagline */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center shadow-lg shadow-amber-500/20 text-white font-black text-xl">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-100 tracking-tight leading-tight flex items-center gap-2">
            {settings.parkName || 'Atom Game Club'}
          </h1>
          <p className="text-xs text-slate-400 font-medium hidden sm:block">
            {settings.parkTagline || 'باشگاه بازی و سرگرمی اتم'}
          </p>
        </div>
      </div>

      {/* Zone 2: Global Search Bar */}
      <div className="max-w-md w-full relative hidden md:block">
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="جستجوی سریع مشتری، شماره موبایل، شماره جلسه یا فاکتور..."
          className="w-full bg-slate-950/70 border border-slate-800 text-slate-200 placeholder-slate-500 rounded-lg pr-10 pl-4 py-2 text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-xs px-1"
          >
            ✕
          </button>
        )}
      </div>

      {/* Zone 3: Live Time & Operator Profile Switcher */}
      <div className="flex items-center gap-4 shrink-0">
        {/* Date and Time badge */}
        <div className="hidden lg:flex flex-col items-end text-left pl-3 border-l border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-amber-400 font-mono font-medium">
            <Clock className="w-3.5 h-3.5" />
            <span dir="ltr">{toPersianDigits(currentTime)}</span>
          </div>
          <span className="text-[11px] text-slate-400 font-normal">{currentDate}</span>
        </div>

        {/* Theme Toggle Button (حالت روز / شب) */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'تغییر به حالت روشن (روز)' : 'تغییر به حالت تاریک (شب)'}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-amber-500/50 text-slate-300 hover:text-amber-400 transition-all cursor-pointer text-xs font-semibold shadow-sm"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 animate-in spin-in-180 duration-200" />
              <span className="hidden sm:inline text-[11px]">حالت روشن</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-sky-500 animate-in spin-in-180 duration-200" />
              <span className="hidden sm:inline text-[11px]">حالت تاریک</span>
            </>
          )}
        </button>

        {/* Operator Switcher */}
        <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5">
          <div className="w-7 h-7 rounded-md bg-slate-800 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
            {currentUser.role === 'admin' ? (
              <ShieldCheck className="w-4 h-4 text-rose-400" />
            ) : (
              <UserCheck className="w-4 h-4 text-amber-400" />
            )}
          </div>
          <div className="flex flex-col text-right">
            <div className="flex items-center gap-1">
              <span className="text-xs font-semibold text-slate-200 leading-none">
                {currentUser.name}
              </span>
            </div>
            <select
              value={currentUser.id}
              onChange={(e) => handleUserSelect(e.target.value)}
              className="bg-transparent text-[11px] text-amber-400/90 font-medium focus:outline-none cursor-pointer pr-0 pt-0.5"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id} className="bg-slate-900 text-slate-200">
                  {u.name} ({u.roleTitle})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
};
