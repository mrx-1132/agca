import React, { useState } from 'react';
import { PlayCircle, Search, Filter, Clock, Eye, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SessionStatus } from '../../types';
import { formatDuration, formatToman, getElapsedSeconds, getTimeString, toPersianDigits } from '../../utils/formatters';

export const SessionsView: React.FC = () => {
  const { sessions, openModal, setActiveView } = useApp();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filteredSessions = sessions.filter((s) => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        s.customerName.toLowerCase().includes(q) ||
        (s.customerPhone && s.customerPhone.includes(q)) ||
        String(s.sessionIdNumber).includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (status: SessionStatus) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            در حال بازی (فعال)
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="text-[11px] font-semibold text-slate-300 bg-slate-800 px-2 py-0.5 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            خاتمه‌یافته و تسویه
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            لغو شده
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-amber-400" />
            مدیریت و سوابق جلسات مشتریان
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            مشاهده، پیگیری و گزارش تمام نشست‌های تفریحی و بازی‌ها
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openModal('new_session')}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm"
          >
            + شروع جلسه جدید
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی مشتری، شماره موبایل یا شماره جلسه..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-1 self-start sm:self-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'همه وضعیت‌ها' },
            { id: 'ACTIVE', label: 'جلسات فعال' },
            { id: 'COMPLETED', label: 'تسویه‌شده' },
            { id: 'CANCELLED', label: 'لغوشده' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sessions Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
              <tr>
                <th className="py-3 px-4 font-semibold">شماره جلسه</th>
                <th className="py-3 px-4 font-semibold">مشتری</th>
                <th className="py-3 px-4 font-semibold">ورود / خروج</th>
                <th className="py-3 px-4 font-semibold">تعداد بازی و خدمات</th>
                <th className="py-3 px-4 font-semibold">مبلغ کل</th>
                <th className="py-3 px-4 font-semibold">وضعیت</th>
                <th className="py-3 px-4 font-semibold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    موردی یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((session) => (
                  <tr key={session.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                      #{toPersianDigits(session.sessionIdNumber)}
                    </td>
                    <td className="py-3 px-4">
                      <div
                        onClick={() => {
                          if (session.status === 'ACTIVE') {
                            openModal('edit_session_customer', { sessionId: session.id });
                          }
                        }}
                        className={`font-semibold ${
                          session.status === 'ACTIVE'
                            ? 'text-slate-100 hover:text-amber-400 cursor-pointer flex items-center gap-1.5 transition-colors flex-wrap'
                            : 'text-slate-100 flex items-center gap-1.5 flex-wrap'
                        }`}
                        title={session.status === 'ACTIVE' ? 'کلیک جهت تغییر یا ثبت مشخصات مشتری' : undefined}
                      >
                        <span>{session.customerName}</span>
                        {session.customerCode && (
                          <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 rounded font-mono font-bold">
                            کد: {toPersianDigits(session.customerCode)}
                          </span>
                        )}
                        {session.isWalkIn && (
                          <span className="text-[9px] bg-sky-500/20 text-sky-400 px-1 rounded font-normal">
                            گذار
                          </span>
                        )}
                      </div>
                      {session.customerPhone && (
                        <div className="text-[10px] text-slate-300 font-mono font-medium mt-0.5">
                          تلفن: {toPersianDigits(session.customerPhone)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      <div>{getTimeString(new Date(session.startTime))}</div>
                      {session.endTime && (
                        <div className="text-[10px] text-slate-500">
                          تا {getTimeString(new Date(session.endTime))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-300">
                        {toPersianDigits(session.items.length)} فعالیت
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      {formatToman(session.finalAmount || session.totalAmount)}
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(session.status)}</td>
                    <td className="py-3 px-4 text-center">
                      {session.status === 'ACTIVE' ? (
                        <button
                          onClick={() => setActiveView('home')}
                          className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-[11px] font-semibold transition-colors"
                        >
                          مشاهده در صفحه اصلی
                        </button>
                      ) : session.invoiceId ? (
                        <button
                          onClick={() => openModal('print_invoice', { invoiceId: session.invoiceId })}
                          className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 text-[11px] font-medium transition-colors"
                        >
                          مشاهده فاکتور
                        </button>
                      ) : (
                        <span className="text-slate-500 text-[11px]">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
