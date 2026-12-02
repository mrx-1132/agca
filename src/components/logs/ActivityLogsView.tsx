import React, { useState } from 'react';
import { History, Search, Filter, ShieldAlert, Clock, User, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { toPersianDigits } from '../../utils/formatters';

export const ActivityLogsView: React.FC = () => {
  const { logs } = useApp();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const filteredLogs = logs.filter((log) => {
    if (moduleFilter !== 'all' && log.module !== moduleFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        log.description.toLowerCase().includes(q) ||
        log.userName.toLowerCase().includes(q) ||
        log.recordId.toLowerCase().includes(q) ||
        log.actionTitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <History className="w-5 h-5 text-amber-400" />
            لاگ فعالیت‌ها و ردپای امنیتی عملیات (Audit Trail)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            ثبت غیرقابل تغییر تمامی رویدادها، تغییرات قیمت، شروع و پایان تایمرها و صدور فاکتورها
          </p>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold self-start sm:self-auto">
          <ShieldAlert className="w-4 h-4" />
          <span>لاگینگ ضدجعل فعال است</span>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در لاگ‌ها، نام کاربر یا شناسه رکورد..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'همه ماژول‌ها' },
            { id: 'sessions', label: 'جلسات' },
            { id: 'invoices', label: 'فاکتورها' },
            { id: 'games', label: 'بازی‌ها' },
            { id: 'canteen', label: 'بوفه' },
            { id: 'expenses', label: 'هزینه‌ها' },
            { id: 'auth', label: 'کاربران' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setModuleFilter(m.id)}
              className={`px-3 py-1 text-xs rounded-lg font-medium whitespace-nowrap transition-colors ${
                moduleFilter === m.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
              <tr>
                <th className="py-3 px-4 font-semibold">زمان و تاریخ</th>
                <th className="py-3 px-4 font-semibold">کاربر / نقش</th>
                <th className="py-3 px-4 font-semibold">ماژول</th>
                <th className="py-3 px-4 font-semibold">نوع عملیات</th>
                <th className="py-3 px-4 font-semibold">شناسه رکورد</th>
                <th className="py-3 px-4 font-semibold">شرح کامل عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                    <div>{log.time}</div>
                    <div className="text-[10px] text-slate-500">{log.date}</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-slate-200">{log.userName}</div>
                    <div className="text-[10px] text-amber-400/90 font-mono">{log.userRole}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium">
                      {log.moduleTitle}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        log.actionType === 'create'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : log.actionType === 'delete'
                          ? 'bg-rose-500/20 text-rose-400'
                          : log.actionType === 'start_timer'
                          ? 'bg-sky-500/20 text-sky-400'
                          : log.actionType === 'checkout'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {log.actionTitle}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                    {log.recordId}
                  </td>
                  <td className="py-3 px-4 text-slate-200 max-w-md">
                    <div>{log.description}</div>
                    {log.oldValue && log.newValue && (
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">
                        <span className="text-rose-400 line-through">{log.oldValue}</span>
                        {' → '}
                        <span className="text-emerald-400">{log.newValue}</span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
