import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Gamepad2,
  TrendingUp,
  Clock,
  Award,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, toPersianDigits, exportToCSV, getPersianDate } from '../../utils/formatters';

export const ReportsView: React.FC = () => {
  const { sessions, invoices, games, products } = useApp();
  const [reportType, setReportType] = useState<'games' | 'canteen' | 'sessions' | 'hourly'>('games');

  // Aggregation: Games sales
  const gamesStats = games.map((game) => {
    let playCount = 0;
    let totalRevenue = 0;

    invoices.forEach((inv) => {
      inv.itemsSnapshot.forEach((item) => {
        if (item.itemId === game.id) {
          playCount += item.quantity || 1;
          totalRevenue += item.totalPrice || 0;
        }
      });
    });

    return {
      game,
      playCount,
      totalRevenue,
    };
  }).sort((a, b) => b.totalRevenue - a.totalRevenue);

  // Aggregation: Food sales
  const foodStats = products.map((prod) => {
    let quantitySold = 0;
    let totalRevenue = 0;

    invoices.forEach((inv) => {
      inv.itemsSnapshot.forEach((item) => {
        if (item.itemId === prod.id) {
          quantitySold += item.quantity || 0;
          totalRevenue += item.totalPrice || 0;
        }
      });
    });

    return {
      product: prod,
      quantitySold,
      totalRevenue,
    };
  }).sort((a, b) => b.totalRevenue - a.totalRevenue);

  // General KPIs
  const totalSessionsCount = sessions.length;
  const totalInvoicesCount = invoices.length;
  const totalRevenue = invoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const avgSessionTicket = totalInvoicesCount > 0 ? Math.round(totalRevenue / totalInvoicesCount) : 0;

  const handleExportGamesReport = () => {
    const headers = ['نام بازی', 'دسته‌بندی', 'کد دستگاه', 'تعداد دفعات بازی', 'مجموع درآمد (تومان)'];
    const rows = gamesStats.map((item) => [
      item.game.name,
      item.game.categoryTitle,
      item.game.code,
      item.playCount,
      item.totalRevenue,
    ]);
    exportToCSV(`games-report-${getPersianDate().replace(/\//g, '-')}`, headers, rows);
  };

  const handleExportFoodReport = () => {
    const headers = ['نام کالا', 'دسته‌بندی', 'کد کالا', 'تعداد فروخته‌شده', 'مجموع درآمد (تومان)'];
    const rows = foodStats.map((item) => [
      item.product.name,
      item.product.categoryTitle,
      item.product.code,
      item.quantitySold,
      item.totalRevenue,
    ]);
    exportToCSV(`canteen-report-${getPersianDate().replace(/\//g, '-')}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-amber-400" />
            مرکز گزارش‌ها و آمارهای مدیریتی
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            تحلیل بازی‌های پرطرفدار، درآمد بوفه، عملکرد ساعتی و خروجی آماری
          </p>
        </div>

        <button
          onClick={reportType === 'games' ? handleExportGamesReport : handleExportFoodReport}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>دانلود فایل اکسل گزارش جاری</span>
        </button>
      </div>

      {/* KPI Metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="text-slate-400 text-xs mb-1">تعداد کل جلسات ثبت‌شده</div>
          <div className="text-xl font-extrabold text-slate-100 font-mono">
            {toPersianDigits(totalSessionsCount)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">مشتریان گذری و ثبت‌نامی</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="text-slate-400 text-xs mb-1">میانگین هر فاکتور</div>
          <div className="text-base font-extrabold text-amber-400 font-mono">
            {formatToman(avgSessionTicket)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">سرانه هزینه هر خانواده</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="text-slate-400 text-xs mb-1">محبوب‌ترین بازی شهربازی</div>
          <div className="text-xs font-bold text-emerald-400 truncate">
            {gamesStats[0]?.game.name || '-'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            بیشترین استقبال ({toPersianDigits(gamesStats[0]?.playCount || 0)} دست)
          </span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="text-slate-400 text-xs mb-1">پرفروش‌ترین خوراکی بوفه</div>
          <div className="text-xs font-bold text-sky-400 truncate">
            {foodStats[0]?.product.name || '-'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {toPersianDigits(foodStats[0]?.quantitySold || 0)} بسته / عدد
          </span>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setReportType('games')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            reportType === 'games'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          گزارش درآمد بازی‌ها
        </button>
        <button
          onClick={() => setReportType('canteen')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            reportType === 'canteen'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          گزارش فروش بوفه و خوراکی
        </button>
      </div>

      {/* Report Data Table */}
      {reportType === 'games' ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
                <tr>
                  <th className="py-3 px-4 font-semibold">رتبه</th>
                  <th className="py-3 px-4 font-semibold">نام بازی</th>
                  <th className="py-3 px-4 font-semibold">دسته‌بندی</th>
                  <th className="py-3 px-4 font-semibold">مدل محاسبه</th>
                  <th className="py-3 px-4 font-semibold">دفعات بازی‌شده</th>
                  <th className="py-3 px-4 font-semibold">مجموع درآمد حاصله</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {gamesStats.map((item, idx) => (
                  <tr key={item.game.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-400">
                      #{toPersianDigits(idx + 1)}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-100">{item.game.name}</td>
                    <td className="py-3 px-4 text-slate-400">{item.game.categoryTitle}</td>
                    <td className="py-3 px-4 text-slate-300">{item.game.pricingModelTitle}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-200">
                      {toPersianDigits(item.playCount)} بار
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      {formatToman(item.totalRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 select-none">
                <tr>
                  <th className="py-3 px-4 font-semibold">رتبه</th>
                  <th className="py-3 px-4 font-semibold">نام محصول</th>
                  <th className="py-3 px-4 font-semibold">دسته‌بندی</th>
                  <th className="py-3 px-4 font-semibold">تعداد فروخته‌شده</th>
                  <th className="py-3 px-4 font-semibold">موجودی فعلی انبار</th>
                  <th className="py-3 px-4 font-semibold">مجموع فروش</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {foodStats.map((item, idx) => (
                  <tr key={item.product.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-400">
                      #{toPersianDigits(idx + 1)}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-100">{item.product.name}</td>
                    <td className="py-3 px-4 text-slate-400">{item.product.categoryTitle}</td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                      {toPersianDigits(item.quantitySold)} عدد
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {toPersianDigits(item.product.stockQuantity)}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      {formatToman(item.totalRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
