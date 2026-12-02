import React from 'react';
import {
  LayoutDashboard,
  PlayCircle,
  Gamepad2,
  Coffee,
  ShoppingBag,
  Users,
  Wallet,
  Receipt,
  FileSpreadsheet,
  History,
  Settings,
} from 'lucide-react';
import { useApp, ViewType } from '../context/AppContext';
import { toPersianDigits } from '../utils/formatters';

interface NavItem {
  id: ViewType;
  label: string;
  icon: React.ElementType;
  badge?: number;
  badgeColor?: string;
  minRole?: string[];
}

export const Sidebar: React.FC = () => {
  const { activeView, setActiveView, sessions, invoices, canAccessView, openModal } = useApp();

  const activeSessionsCount = sessions.filter((s) => s.status === 'ACTIVE').length;
  const unpaidInvoicesCount = invoices.filter((i) => i.status === 'DUE').length;

  const navItems: NavItem[] = [
    {
      id: 'home',
      label: 'داشبورد اصلی',
      icon: LayoutDashboard,
      badge: activeSessionsCount > 0 ? activeSessionsCount : undefined,
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    },
    {
      id: 'sessions',
      label: 'مدیریت جلسات',
      icon: PlayCircle,
    },
    {
      id: 'games',
      label: 'بازی‌ها و تعرفه‌ها',
      icon: Gamepad2,
    },
    {
      id: 'canteen',
      label: 'بوفه و خوراکی‌ها',
      icon: Coffee,
    },
    {
      id: 'store',
      label: 'فروشگاه',
      icon: ShoppingBag,
    },
    {
      id: 'customers',
      label: 'مدیریت مشتریان',
      icon: Users,
    },
    {
      id: 'accounting',
      label: 'حسابداری و مالی',
      icon: Wallet,
    },
    {
      id: 'invoices',
      label: 'فاکتورها و تسویه',
      icon: Receipt,
      badge: unpaidInvoicesCount > 0 ? unpaidInvoicesCount : undefined,
      badgeColor: 'bg-rose-500/20 text-rose-400 border border-rose-500/30',
    },
    {
      id: 'reports',
      label: 'گزارش‌ها و تحلیل',
      icon: FileSpreadsheet,
    },
    {
      id: 'logs',
      label: 'لاگ فعالیت‌ها',
      icon: History,
    },
    {
      id: 'settings',
      label: 'تنظیمات و پشتیبان',
      icon: Settings,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col justify-between shrink-0 h-[calc(100vh-4rem)] select-none sticky top-16">
      <div className="p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          منوی ناوبری
        </div>

        {navItems.map((item) => {
          if (!canAccessView(item.id)) {
            return null;
          }

          const isActive = activeView === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 font-semibold shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-amber-400' : 'text-slate-400 group-hover:text-slate-300'
                  }`}
                />
                <span>{item.label}</span>
              </div>

              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-bold tabular-nums ${item.badgeColor}`}
                >
                  {toPersianDigits(item.badge)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
