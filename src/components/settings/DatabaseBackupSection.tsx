import React, { useState, useEffect, useRef } from 'react';
import {
  Database,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  FileJson,
  Layers,
  Clock,
  Trash2,
  Camera,
  RefreshCw,
  FileSpreadsheet,
  Users,
  Receipt,
  Gamepad2,
  Package,
  Wallet,
  ShieldCheck,
  History,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatToman, toPersianDigits, getPersianDate, getTimeString } from '../../utils/formatters';

interface DbSnapshot {
  id: string;
  name: string;
  timestamp: string;
  persianDate: string;
  persianTime: string;
  data: any;
  recordCounts: {
    customers: number;
    invoices: number;
    sessions: number;
    games: number;
    products: number;
    transactions: number;
    logs: number;
  };
}

const SNAPSHOTS_STORAGE_KEY = 'indoor_playground_db_snapshots_v1';

export const DatabaseBackupSection: React.FC = () => {
  const {
    customers,
    invoices,
    sessions,
    games,
    products,
    transactions,
    expenses,
    logs,
    users,
    posDevices,
    settings,
    exportDatabaseJSON,
    importDatabaseJSON,
    resetToDefaultData,
    showConfirmDialog,
    showToast,
    shiftReports,
    isShiftCompletedToday,
    reopenTodayShift,
  } = useApp();

  // Storage usage calculation
  const [storageUsageKb, setStorageUsageKb] = useState<number>(0);
  const [snapshots, setSnapshots] = useState<DbSnapshot[]>([]);
  const [snapshotName, setSnapshotName] = useState('');
  const [showAddSnapshot, setShowAddSnapshot] = useState(false);

  // File import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFileContent, setSelectedFileContent] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [parsedPreview, setParsedPreview] = useState<{
    version?: string;
    exportedAt?: string;
    counts: Record<string, number>;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Calculate local storage size
  const calculateStorageSize = () => {
    let totalBytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('indoor_playground_')) {
          const val = localStorage.getItem(key) || '';
          totalBytes += (key.length + val.length) * 2; // UTF-16 characters = 2 bytes
        }
      }
      setStorageUsageKb(Math.round(totalBytes / 1024));
    } catch {
      setStorageUsageKb(0);
    }
  };

  // Load snapshots from LocalStorage
  const loadSnapshots = () => {
    try {
      const raw = localStorage.getItem(SNAPSHOTS_STORAGE_KEY);
      if (raw) {
        setSnapshots(JSON.parse(raw));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    calculateStorageSize();
    loadSnapshots();
  }, [customers, invoices, sessions, products, transactions, expenses, logs]);

  // Handle File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readBackupFile(file);
  };

  const readBackupFile = (file: File) => {
    if (!file.name.endsWith('.json')) {
      showToast('لطفاً یک فایل پشتیبان با پسوند .json انتخاب فرمایید.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        const counts: Record<string, number> = {
          customers: Array.isArray(parsed.customers) ? parsed.customers.length : 0,
          invoices: Array.isArray(parsed.invoices) ? parsed.invoices.length : 0,
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions.length : 0,
          games: Array.isArray(parsed.games) ? parsed.games.length : 0,
          products: Array.isArray(parsed.products) ? parsed.products.length : 0,
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions.length : 0,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses.length : 0,
          logs: Array.isArray(parsed.logs) ? parsed.logs.length : 0,
          users: Array.isArray(parsed.users) ? parsed.users.length : 0,
        };

        setSelectedFileName(file.name);
        setSelectedFileContent(text);
        setParsedPreview({
          version: parsed.version || '1.0',
          exportedAt: parsed.exportedAt,
          counts,
        });
        showToast('فایل پشتیبان با موفقیت بارگذاری و تحلیل شد.');
      } catch {
        showToast('ساختار فایل JSON پشتیبان نامعتبر است.', 'error');
        setSelectedFileContent(null);
        setParsedPreview(null);
      }
    };
    reader.readAsText(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readBackupFile(file);
    }
  };

  // Execute Restore from File
  const handleApplyRestore = () => {
    if (!selectedFileContent) return;

    showConfirmDialog({
      title: 'تایید نهایی بازیابی دیتابیس',
      message:
        'توجه: با اعمال این فایل پشتیبان، داده‌های فعلی سیستم با اطلاعات فایل جایگزین خواهند شد. آیا از انجام بازیابی اطمینان دارید؟',
      confirmText: 'بله، بازیابی و جایگزین شود',
      isDestructive: true,
      onConfirm: () => {
        const success = importDatabaseJSON(selectedFileContent);
        if (success) {
          setSelectedFileContent(null);
          setParsedPreview(null);
          setSelectedFileName('');
          calculateStorageSize();
        }
      },
    });
  };

  // Create Quick Snapshot
  const handleCreateSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const defaultTitle = `نقطه بازیابی ${getPersianDate(now)} ساعت ${getTimeString(now)}`;
    const finalName = snapshotName.trim() || defaultTitle;

    const currentBackup = {
      version: '1.0',
      exportedAt: now.toISOString(),
      settings,
      games,
      products,
      customers,
      sessions,
      invoices,
      transactions,
      expenses,
      logs,
      users,
      posDevices,
    };

    const newSnapshot: DbSnapshot = {
      id: `snap-${Date.now()}`,
      name: finalName,
      timestamp: now.toISOString(),
      persianDate: getPersianDate(now),
      persianTime: getTimeString(now),
      data: currentBackup,
      recordCounts: {
        customers: customers.length,
        invoices: invoices.length,
        sessions: sessions.length,
        games: games.length,
        products: products.length,
        transactions: transactions.length,
        logs: logs.length,
      },
    };

    const updated = [newSnapshot, ...snapshots].slice(0, 10); // Keep max 10
    setSnapshots(updated);
    try {
      localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      showToast('خطا در ذخیره‌سازی اسنپ‌شات در مرورگر', 'error');
      return;
    }

    setSnapshotName('');
    setShowAddSnapshot(false);
    calculateStorageSize();
    showToast(`اسنپ‌شات «${finalName}» با موفقیت ذخیره شد.`);
  };

  // Restore from Snapshot
  const handleRestoreSnapshot = (snap: DbSnapshot) => {
    showConfirmDialog({
      title: `بازگردانی به «${snap.name}»`,
      message: `آیا از بازگردانی پایگاه داده به این نقطه (${snap.persianDate} - ${snap.persianTime}) مطمئن هستید؟`,
      confirmText: 'بله، بازگردانی شود',
      isDestructive: true,
      onConfirm: () => {
        const jsonStr = JSON.stringify(snap.data);
        importDatabaseJSON(jsonStr);
        calculateStorageSize();
      },
    });
  };

  // Download Snapshot file
  const handleDownloadSnapshotFile = (snap: DbSnapshot) => {
    const jsonStr = JSON.stringify(snap.data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `snapshot-${snap.persianDate.replace(/\//g, '-')}-${snap.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`فایل اسنپ‌شات «${snap.name}» دانلود شد.`);
  };

  // Delete Snapshot
  const handleDeleteSnapshot = (snapId: string) => {
    const updated = snapshots.filter((s) => s.id !== snapId);
    setSnapshots(updated);
    localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(updated));
    calculateStorageSize();
    showToast('اسنپ‌شات حذف شد.', 'info');
  };

  // Specific Entity Export Handlers
  const handleExportCustomersOnly = () => {
    const payload = {
      entity: 'customers',
      exportedAt: new Date().toISOString(),
      persianDate: getPersianDate(),
      total: customers.length,
      customers,
    };
    downloadCustomJson(payload, `customers-backup-${getPersianDate().replace(/\//g, '-')}.json`);
    showToast(`فایل خروجی ${toPersianDigits(customers.length)} مشتری دانلود شد.`);
  };

  const handleExportInvoicesOnly = () => {
    const payload = {
      entity: 'invoices',
      exportedAt: new Date().toISOString(),
      persianDate: getPersianDate(),
      total: invoices.length,
      invoices,
    };
    downloadCustomJson(payload, `invoices-backup-${getPersianDate().replace(/\//g, '-')}.json`);
    showToast(`فایل خروجی ${toPersianDigits(invoices.length)} فاکتور دانلود شد.`);
  };

  const handleExportProductsOnly = () => {
    const payload = {
      entity: 'products',
      exportedAt: new Date().toISOString(),
      persianDate: getPersianDate(),
      total: products.length,
      products,
    };
    downloadCustomJson(payload, `inventory-backup-${getPersianDate().replace(/\//g, '-')}.json`);
    showToast(`فایل خروجی ${toPersianDigits(products.length)} قلم کالا دانلود شد.`);
  };

  const downloadCustomJson = (obj: any, filename: string) => {
    const jsonStr = JSON.stringify(obj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Overview Stats */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <span>وضعیت سلامت و پایگاه داده (Database Status)</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  دیتابیس آنلاین و سالم
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                کلیه اطلاعات به صورت بلادرنگ و پایدار در مرورگر ذخیره می‌شوند.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
            <HardDrive className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-400">حجم ذخیره‌سازی:</span>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(storageUsageKb)} KB</span>
          </div>
        </div>

        {/* Database Tables Count Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              <span className="text-slate-300">مشتریان عضو</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(customers.length)}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span className="text-slate-300">صورتحساب‌ها</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(invoices.length)}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <span className="text-slate-300">جلسات ثبت‌شده</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(sessions.length)}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-purple-400" />
              <span className="text-slate-300">کالاها و انبار</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(products.length)}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-rose-400" />
              <span className="text-slate-300">دستگاه‌ها و بازی‌ها</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(games.length)}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-cyan-400" />
              <span className="text-slate-300">تراکنش‌های مالی</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(transactions.length)}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-400" />
              <span className="text-slate-300">لاگ فعالیت‌ها</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(logs.length)}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-amber-400" />
              <span className="text-slate-300">اسنپ‌شات‌ها</span>
            </div>
            <span className="font-mono font-bold text-slate-100">{toPersianDigits(snapshots.length)}</span>
          </div>
        </div>
      </div>

      {/* Shift Management and Reopen Banner */}
      <div className={`p-4 rounded-2xl border shadow-lg transition-all ${
        isShiftCompletedToday
          ? 'bg-amber-950/20 border-amber-500/40 ring-1 ring-amber-500/20'
          : 'bg-slate-900 border-slate-800'
      }`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isShiftCompletedToday
                ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400'
                : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
            }`}>
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-100 text-sm">مدیریت شیفت کاری روزانه:</span>
                <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                  isShiftCompletedToday
                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                    : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                }`}>
                  {isShiftCompletedToday ? 'شیفت امروز بسته شده (یک‌بار در روز)' : 'شیفت امروز فعال و باز'}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] mt-0.5">
                {isShiftCompletedToday
                  ? 'شیفت امروز قبلاً بسته شده و فایل پشتیبان ذخیره شده است. جهت بازگشایی و ادامه کار می‌توانید آن را برگردانید.'
                  : 'در پایان شیفت کاری می‌توانید از طریق داشبورد اصلی اقدام به بستن شیفت و تهیه خودکار نسخه پشتیبان فرمایید.'}
              </p>
            </div>
          </div>

          {isShiftCompletedToday && (
            <button
              onClick={() => {
                showConfirmDialog({
                  title: 'بازگشایی مجدد شیفت کاری امروز',
                  message: 'آیا اطمینان دارید؟ با بازگشایی شیفت، قفل پایان شیفت برداشته شده و امکان صدور فاکتور و ثبت مجدد پایان شیفت فراهم می‌شود.',
                  confirmText: 'بله، شیفت بازگشایی شود',
                  isDestructive: false,
                  onConfirm: () => reopenTodayShift(),
                });
              }}
              className="shrink-0 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs transition-all shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>بازگشایی و لغو پایان شیفت (برگرداندن)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Actions: Export vs Import */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Export Backup */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs shadow-xl flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <Download className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-slate-100 text-sm">پشتیبان‌گیری کامل از پایگاه داده (Export)</h4>
                <p className="text-[11px] text-slate-400">دانلود یک کپی استاندارد JSON حاوی تمام اطلاعات سیستم</p>
              </div>
            </div>

            <p className="text-slate-300 leading-relaxed text-[11px]">
              فایل پشتیبان شامل تمام جداول مشتریان، فاکتورها، بازی‌ها، انبار بوفه و فروشگاه، تراکنش‌های مالی، لاگ‌های امنیتی و کاربران است. توصیه می‌شود در پایان هر شیفت کاری این فایل دانلود شود.
            </p>

            <button
              onClick={() => exportDatabaseJSON()}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>دانلود فایل پشتیبان کامل دیتابیس (JSON)</span>
            </button>
          </div>

          {/* Selective Exports */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="text-[11px] font-semibold text-slate-400">خروجی تفکیکی بر اساس بخش:</div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={handleExportCustomersOnly}
                className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                title="دانلود فقط لیست مشتریان"
              >
                <Users className="w-3 h-3 text-blue-400" />
                <span>مشتریان</span>
              </button>
              <button
                onClick={handleExportInvoicesOnly}
                className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                title="دانلود فقط فاکتورها"
              >
                <Receipt className="w-3 h-3 text-emerald-400" />
                <span>فاکتورها</span>
              </button>
              <button
                onClick={handleExportProductsOnly}
                className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                title="دانلود فقط کالاها"
              >
                <Package className="w-3 h-3 text-purple-400" />
                <span>کالاها و انبار</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Restore / Import Backup */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs shadow-xl flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-slate-100 text-sm">بازیابی دیتابیس از فایل (Restore / Import)</h4>
                <p className="text-[11px] text-slate-400">بازگردانی سیستم با انتخاب فایل JSON پشتیبان قبلی</p>
              </div>
            </div>

            {/* Hidden Input */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Drag & Drop Area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-5 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-amber-500 bg-amber-500/10'
                  : selectedFileName
                  ? 'border-emerald-500/50 bg-emerald-500/[0.04]'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
              }`}
            >
              <FileJson className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-80" />
              {selectedFileName ? (
                <div>
                  <span className="font-bold text-emerald-400 font-mono block">{selectedFileName}</span>
                  <span className="text-[11px] text-slate-400">برای تغییر فایل، مجدداً کلیک فرمایید.</span>
                </div>
              ) : (
                <div>
                  <span className="font-bold text-slate-200 block">فایل JSON را به اینجا بکشید یا کلیک کنید</span>
                  <span className="text-[11px] text-slate-500">پشتیبانی از فرمت بک‌آپ استاندارد سیستم</span>
                </div>
              )}
            </div>

            {/* Preview of Parsed File */}
            {parsedPreview && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-[11px] animate-in fade-in">
                <div className="font-bold text-amber-300 flex items-center justify-between">
                  <span>محتوای شناسایی شده در فایل:</span>
                  <span className="font-mono text-slate-400">نسخه {parsedPreview.version}</span>
                </div>
                <div className="grid grid-cols-3 gap-1 text-slate-300 font-mono">
                  <div>مشتریان: {toPersianDigits(parsedPreview.counts.customers)}</div>
                  <div>فاکتورها: {toPersianDigits(parsedPreview.counts.invoices)}</div>
                  <div>جلسات: {toPersianDigits(parsedPreview.counts.sessions)}</div>
                  <div>بازی‌ها: {toPersianDigits(parsedPreview.counts.games)}</div>
                  <div>کالاها: {toPersianDigits(parsedPreview.counts.products)}</div>
                  <div>تراکنش: {toPersianDigits(parsedPreview.counts.transactions)}</div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFileContent(null);
                      setParsedPreview(null);
                      setSelectedFileName('');
                    }}
                    className="px-2.5 py-1 rounded-lg text-slate-400 hover:text-slate-200"
                  >
                    انصراف
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyRestore}
                    className="px-4 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>تایید و اعمال روی دیتابیس</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-2">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            <span>پیش از بازیابی، دیتابیس ساختار فایل را به طور کامل اعتبارسنجی می‌کند.</span>
          </div>
        </div>
      </div>

      {/* Quick Snapshots Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h4 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <Camera className="w-4 h-4 text-amber-400" />
              <span>نقاط بازیابی سریع در مرورگر (Quick Snapshots)</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                {toPersianDigits(snapshots.length)} اسنپ‌شات
              </span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              ذخیره یک عکس فوری از کل اطلاعات در مرورگر بدون نیاز به دانلود فایل، برای بازگشت سریع با ۱ کلیک
            </p>
          </div>

          <button
            onClick={() => setShowAddSnapshot(!showAddSnapshot)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>+ ایجاد اسنپ‌شات جدید</span>
          </button>
        </div>

        {/* Add Snapshot Accordion Form */}
        {showAddSnapshot && (
          <form
            onSubmit={handleCreateSnapshot}
            className="p-3.5 bg-slate-950 border border-amber-500/30 rounded-xl space-y-3 animate-in fade-in"
          >
            <div className="font-bold text-amber-400 text-xs">ثبت نقطه بازیابی سریع:</div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={snapshotName}
                onChange={(e) => setSnapshotName(e.target.value)}
                placeholder="عنوان دلخواه اسنپ‌شات (مثال: قبل از شروع شیفت عصر جمعه)..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSnapshot(false)}
                  className="px-3 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-md"
                >
                  ثبت اسنپ‌شات
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Snapshots Table/List */}
        {snapshots.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-slate-800 rounded-xl text-slate-500 text-xs">
            هنوز نقطه بازیابی سریعی در مرورگر ثبت نشده است. با زدن دکمه «+ ایجاد اسنپ‌شات جدید» می‌توانید وضعیت فعلی دیتابیس را در یک ثانیه ذخیره نمایید.
          </div>
        ) : (
          <div className="space-y-2">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="bg-slate-950 border border-slate-800/80 hover:border-slate-700 p-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors"
              >
                <div>
                  <div className="font-bold text-slate-100 flex items-center gap-2">
                    <span>{snap.name}</span>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">
                      {snap.persianDate} - {snap.persianTime}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono">
                    <span>مشتریان: {toPersianDigits(snap.recordCounts.customers)}</span>
                    <span>فاکتورها: {toPersianDigits(snap.recordCounts.invoices)}</span>
                    <span>جلسات: {toPersianDigits(snap.recordCounts.sessions)}</span>
                    <span>کالاها: {toPersianDigits(snap.recordCounts.products)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center">
                  <button
                    onClick={() => handleRestoreSnapshot(snap)}
                    className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title="بازگردانی دیتابیس به این نقطه"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>بازگردانی</span>
                  </button>

                  <button
                    onClick={() => handleDownloadSnapshotFile(snap)}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs transition-colors cursor-pointer"
                    title="دانلود فایل JSON این اسنپ‌شات"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteSnapshot(snap.id)}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 text-xs transition-colors cursor-pointer"
                    title="حذف اسنپ‌شات"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Danger Zone: Factory Reset */}
      <div className="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>منطقه حساس: بازنشانی کامل دیتابیس (Factory Reset)</span>
        </div>
        <p className="text-slate-300 leading-relaxed text-[11px]">
          این عملیات تمام جلسات، صورتحساب‌ها و تغییرات را پاک‌سازی کرده و پایگاه داده را به اطلاعات اولیه تستی برمی‌گرداند. پیشنهاد می‌شود قبل از انجام، حتماً یک نسخه پشتیبان JSON دانلود کنید.
        </p>
        <div className="pt-1">
          <button
            onClick={() => {
              showConfirmDialog({
                title: 'بازنشانی کامل دیتابیس به داده‌های اولیه',
                message:
                  'آیا اطمینان ۱۰۰٪ دارید؟ کلیه اطلاعات ثبت‌شده حذف شده و دیتابیس به حالت اولیه روز اول بازنشانی می‌شود.',
                confirmText: 'بله، بازنشانی قطعی انجام شود',
                isDestructive: true,
                onConfirm: () => resetToDefaultData(),
              });
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بازنشانی کامل پایگاه داده به حالت اولیه</span>
          </button>
        </div>
      </div>
    </div>
  );
};
