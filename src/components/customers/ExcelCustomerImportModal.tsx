import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Search,
  Users,
  Check,
  FileCheck,
  ArrowRight,
  Filter,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useApp } from '../../context/AppContext';
import { normalizeIranianMobile, isValidIranianMobile } from '../../services/smsService';
import { toPersianDigits, formatToman } from '../../utils/formatters';

interface ParsedCustomerRow {
  rawIndex: number;
  firstName: string;
  lastName: string;
  phone: string;
  normalizedPhone: string;
  customerCode?: number;
  categoryTitle: string;
  categoryId?: string;
  balanceDebt: number;
  notes: string;
  status: 'valid' | 'duplicate_existing' | 'duplicate_in_file' | 'invalid_name' | 'invalid_phone';
  statusMessage: string;
  existingCustomerId?: string;
}

export const ExcelCustomerImportModal: React.FC = () => {
  const {
    closeModal,
    customerCategories,
    customers,
    importCustomersBatch,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedCustomerRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);
  const [updateDuplicates, setUpdateDuplicates] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState<string>(() => {
    const def = customerCategories.find((c) => c.isDefault) || customerCategories[0];
    return def ? def.id : '';
  });
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'duplicate' | 'error'>('all');
  const [previewSearch, setPreviewSearch] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  // Download Sample Excel Template
  const handleDownloadTemplate = () => {
    try {
      const headers = [
        'نام',
        'نام خانوادگی',
        'شماره همراه',
        'کد اشتراک',
        'دسته‌بندی',
        'مانده بدهی (تومان)',
        'یادداشت',
      ];

      const sampleRows = [
        ['امیرحسین', 'باقری', '09121112233', 1005, 'VIP / ویژه', 0, 'مشتری ثابت - متولد بهمن'],
        ['نازنین', 'حسینی', '09192223344', 1006, 'خانوادگی', 50000, 'دارای ۲ فرزند علاقه‌مند به ایرهاکی'],
        ['مهدی', 'کاظمی', '09353334455', '', 'عادی (عمومی)', 0, 'عضو جدید باشگاه'],
        ['سارا', 'عباسی', '09124445566', 1007, 'باشگاه وفاداری طلایی', 0, 'معرفی شده توسط مدیریت'],
      ];

      const sheetData = [headers, ...sampleRows];
      const ws = XLSX.utils.aoa_to_sheet(sheetData);

      // Set column widths
      ws['!cols'] = [
        { wch: 15 },
        { wch: 18 },
        { wch: 16 },
        { wch: 12 },
        { wch: 22 },
        { wch: 18 },
        { wch: 35 },
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'مشتریان');
      XLSX.writeFile(wb, 'نمونه_مشتریان_شهربازی_اتم.xlsx');

      showToast('فایل اکسل نمونه با موفقیت دانلود شد.', 'success');
    } catch (err) {
      console.error(err);
      showToast('خطا در دانلود فایل نمونه اکسل', 'error');
    }
  };

  // Helper to extract cell value with key aliases
  const findValueByAliases = (row: Record<string, any>, aliases: string[]): any => {
    for (const key of Object.keys(row)) {
      const cleanKey = key.trim().toLowerCase().replace(/[\s_\-–—]/g, '');
      for (const alias of aliases) {
        const cleanAlias = alias.trim().toLowerCase().replace(/[\s_\-–—]/g, '');
        if (cleanKey === cleanAlias) {
          return row[key];
        }
      }
    }
    return undefined;
  };

  // Process File
  const processFile = (inputFile: File) => {
    setFile(inputFile);
    setFileName(inputFile.name);
    setIsParsing(true);

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          showToast('شیت معتبری در فایل اکسل یافت نشد.', 'error');
          setIsParsing(false);
          return;
        }

        const worksheet = workbook.Sheets[sheetName];
        const rawJson: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          showToast('فایل اکسل هیچ داده‌ای ندارد.', 'warning');
          setIsParsing(false);
          return;
        }

        // Map existing customers for lookup
        const existingPhones = new Map<string, string>();
        const existingCodes = new Map<number, string>();
        customers.forEach((c) => {
          if (c.phone) existingPhones.set(c.phone, c.id);
          if (c.customerCode) existingCodes.set(c.customerCode, c.id);
        });

        const seenPhonesInFile = new Set<string>();
        const rows: ParsedCustomerRow[] = [];

        rawJson.forEach((row, index) => {
          let firstName = String(
            findValueByAliases(row, ['نام', 'نام کوچک', 'نام_کوچک', 'firstname', 'first_name', 'fname']) || ''
          ).trim();

          let lastName = String(
            findValueByAliases(row, [
              'نام خانوادگی',
              'نام_خانوادگی',
              'فامیلی',
              'نام خانوادگي',
              'lastname',
              'last_name',
              'lname',
            ]) || ''
          ).trim();

          // If single "نام و نام خانوادگی" column was provided
          if (!firstName && !lastName) {
            const fullName = String(
              findValueByAliases(row, ['نام و نام خانوادگی', 'نام_کامل', 'fullname', 'name']) || ''
            ).trim();
            if (fullName) {
              const parts = fullName.split(/\s+/);
              firstName = parts[0] || '';
              lastName = parts.slice(1).join(' ') || '—';
            }
          }

          const rawPhone = String(
            findValueByAliases(row, [
              'شماره همراه',
              'شماره تماس',
              'موبایل',
              'تلفن',
              'همراه',
              'phone',
              'mobile',
              'tel',
              'cellphone',
            ]) || ''
          ).trim();

          const rawCode = findValueByAliases(row, [
            'کد اشتراک',
            'کد مشتری',
            'کد',
            'شماره اشتراک',
            'customercode',
            'code',
            'id',
          ]);
          const customerCode = rawCode ? parseInt(String(rawCode).replace(/\D/g, ''), 10) || undefined : undefined;

          const rawCategory = String(
            findValueByAliases(row, [
              'دسته‌بندی',
              'دسته بندی',
              'دسته',
              'گروه',
              'category',
              'categoryname',
              'type',
            ]) || ''
          ).trim();

          const rawDebt = findValueByAliases(row, [
            'مانده بدهی',
            'بدهی',
            'بدهکاری',
            'debt',
            'balance',
            'balancedebt',
          ]);
          const balanceDebt = rawDebt
            ? Math.max(0, parseInt(String(rawDebt).replace(/[^\d.-]/g, ''), 10) || 0)
            : 0;

          const notes = String(
            findValueByAliases(row, ['یادداشت', 'توضیحات', 'یادداشت‌ها', 'notes', 'note', 'description']) || ''
          ).trim();

          // Match category
          let matchedCat = customerCategories.find(
            (c) => c.name.trim().toLowerCase() === rawCategory.toLowerCase()
          );
          if (!matchedCat && rawCategory) {
            matchedCat = customerCategories.find((c) =>
              c.name.toLowerCase().includes(rawCategory.toLowerCase()) ||
              rawCategory.toLowerCase().includes(c.name.toLowerCase())
            );
          }

          const categoryTitle = matchedCat?.name || rawCategory || 'عادی (عمومی)';
          const categoryId = matchedCat?.id;

          const normalizedPhone = rawPhone ? normalizeIranianMobile(rawPhone) : '';

          // Status evaluation
          let status: ParsedCustomerRow['status'] = 'valid';
          let statusMessage = 'آماده ثبت';
          let existingCustomerId: string | undefined = undefined;

          if (!firstName) {
            status = 'invalid_name';
            statusMessage = 'نام وارد نشده است';
          } else if (rawPhone && !isValidIranianMobile(rawPhone)) {
            status = 'invalid_phone';
            statusMessage = 'شماره همراه نامعتبر است (باید ۱۱ رقم با ۰۹ باشد)';
          } else if (normalizedPhone && existingPhones.has(normalizedPhone)) {
            status = 'duplicate_existing';
            existingCustomerId = existingPhones.get(normalizedPhone);
            statusMessage = 'شماره در سیستم موجود است (تکراری)';
          } else if (customerCode && existingCodes.has(customerCode)) {
            status = 'duplicate_existing';
            existingCustomerId = existingCodes.get(customerCode);
            statusMessage = `کد اشتراک #${customerCode} در سیستم موجود است`;
          } else if (normalizedPhone && seenPhonesInFile.has(normalizedPhone)) {
            status = 'duplicate_in_file';
            statusMessage = 'شماره تکراری در همین فایل اکسل';
          } else {
            if (normalizedPhone) seenPhonesInFile.add(normalizedPhone);
          }

          rows.push({
            rawIndex: index + 1,
            firstName,
            lastName,
            phone: rawPhone,
            normalizedPhone,
            customerCode,
            categoryTitle,
            categoryId,
            balanceDebt,
            notes,
            status,
            statusMessage,
            existingCustomerId,
          });
        });

        setParsedRows(rows);
        setIsParsing(false);
      } catch (err) {
        console.error(err);
        showToast('خطا در پردازش فایل اکسل. لطفاً از درستی فرمت فایل اطمینان حاصل کنید.', 'error');
        setIsParsing(false);
      }
    };

    reader.onerror = () => {
      showToast('خطا در خواندن فایل اکسل.', 'error');
      setIsParsing(false);
    };

    reader.readAsArrayBuffer(inputFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Filtered rows for preview
  const displayRows = useMemo(() => {
    return parsedRows.filter((r) => {
      // Category / Type filter
      if (previewFilter === 'valid' && r.status !== 'valid') return false;
      if (previewFilter === 'duplicate' && r.status !== 'duplicate_existing' && r.status !== 'duplicate_in_file')
        return false;
      if (previewFilter === 'error' && r.status !== 'invalid_name' && r.status !== 'invalid_phone') return false;

      // Search filter
      if (!previewSearch.trim()) return true;
      const q = previewSearch.toLowerCase().trim();
      const fullName = `${r.firstName} ${r.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        r.phone.includes(q) ||
        (r.customerCode && String(r.customerCode).includes(q)) ||
        r.categoryTitle.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
      );
    });
  }, [parsedRows, previewFilter, previewSearch]);

  // Statistics
  const stats = useMemo(() => {
    const total = parsedRows.length;
    const valid = parsedRows.filter((r) => r.status === 'valid').length;
    const duplicate = parsedRows.filter(
      (r) => r.status === 'duplicate_existing' || r.status === 'duplicate_in_file'
    ).length;
    const error = parsedRows.filter(
      (r) => r.status === 'invalid_name' || r.status === 'invalid_phone'
    ).length;

    const importableCount = updateDuplicates ? valid + duplicate : valid;

    return { total, valid, duplicate, error, importableCount };
  }, [parsedRows, updateDuplicates]);

  // Perform Final Import
  const handleStartImport = () => {
    if (stats.importableCount === 0) {
      showToast('هیچ ردیف معتبری برای وارد کردن وجود ندارد.', 'warning');
      return;
    }

    setIsImporting(true);

    const fallbackCat = customerCategories.find((c) => c.id === defaultCategory) || customerCategories[0];

    const toImport = parsedRows
      .filter((r) => {
        if (r.status === 'valid') return true;
        if (updateDuplicates && (r.status === 'duplicate_existing' || r.status === 'duplicate_in_file')) {
          return true;
        }
        return false;
      })
      .map((r) => {
        const cat = r.categoryId
          ? customerCategories.find((c) => c.id === r.categoryId)
          : customerCategories.find((c) => c.name.toLowerCase() === r.categoryTitle.toLowerCase()) ||
            fallbackCat;

        return {
          firstName: r.firstName,
          lastName: r.lastName,
          phone: r.normalizedPhone || r.phone,
          customerCode: r.customerCode,
          categoryId: cat?.id || fallbackCat?.id,
          categoryTitle: cat?.name || fallbackCat?.name,
          balanceDebt: r.balanceDebt,
          notes: r.notes,
        };
      });

    try {
      const res = importCustomersBatch(toImport, { updateDuplicates });
      showToast(
        `عملیات با موفقیت انجام شد: ${toPersianDigits(res.added)} مشتری جدید ثبت شد${
          res.updated > 0 ? ` و ${toPersianDigits(res.updated)} مشتری به‌روزرسانی گردید` : ''
        }.`,
        'success'
      );
      closeModal();
    } catch (err) {
      console.error(err);
      showToast('خطا در اجرای فرآیند ورود اطلاعات مشتریان.', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                <span>ورود و ثبت گروهی مشتریان از فایل اکسل (Excel)</span>
                <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono">
                  .xlsx / .xls / .csv
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                ورود نام، نام خانوادگی، شماره تماس، کد اشتراک، دسته‌بندی و مانده بدهی به طور خودکار
              </p>
            </div>
          </div>

          <button
            onClick={closeModal}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* STEP 1: No file loaded yet */}
          {!file && (
            <div className="space-y-4">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                  dragOver
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-700 hover:border-slate-600 bg-slate-950/60 hover:bg-slate-950'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shadow-inner">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-200">
                    فایل اکسل مشتریان را به اینجا بکشید یا برای انتخاب کلیک کنید
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    پشتیبانی از فرمت‌های Microsoft Excel (.xlsx، .xls) و فایل‌های متنی CSV
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <span className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-1.5">
                  <Upload className="w-4 h-4" />
                  <span>انتخاب فایل از کامپیوتر</span>
                </span>
              </div>

              {/* Template Download & Help Banner */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Download className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">
                      هنوز فایل اکسل مشتریان را آماده نکرده‌اید؟
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      فایل اکسل خام و نمونه استاندارد شهربازی را دانلود کرده و اطلاعات مشتریان خود را طبق ستون‌های آن تکمیل کنید.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs border border-amber-500/30 transition-colors flex items-center gap-1.5 self-start sm:self-auto flex-shrink-0 cursor-pointer shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود نمونه اکسل مشتریان</span>
                </button>
              </div>

              {/* Supported Columns Guide */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2 text-xs">
                <h4 className="font-bold text-slate-300 flex items-center gap-1.5 text-xs">
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <span>ستون‌های قابل شناسایی در فایل اکسل:</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-400">
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">نام و خانوادگی:</span>
                    <span>«نام»، «نام خانوادگی» یا «نام و نام خانوادگی»</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">شماره همراه:</span>
                    <span>«شماره همراه»، «موبایل»، «تلفن» (۱۱ رقم ایران)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">دسته‌بندی:</span>
                    <span>«دسته‌بندی»، «دسته» (VIP، خانوادگی، عادی، ...)</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="font-bold text-slate-200 block mb-0.5">کد و بدهی:</span>
                    <span>«کد اشتراک»، «مانده بدهی»، «یادداشت»</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: File loaded and parsed */}
          {file && (
            <div className="space-y-4">
              {/* File Info Bar */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-bold">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">{fileName}</span>
                    <span className="text-[10px] text-slate-400">
                      مجموع ردیف‌های خوانده شده: {toPersianDigits(stats.total)} نفر
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setParsedRows([]);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs transition-colors border border-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>انتخاب فایل دیگر</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs transition-colors border border-amber-500/30 flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>نمونه خام</span>
                  </button>
                </div>
              </div>

              {/* Summary Stats Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewFilter('all')}
                  className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                    previewFilter === 'all'
                      ? 'bg-slate-800 border-slate-600 text-white'
                      : 'bg-slate-950 border-slate-800/80 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 block">کل مشتریان فایل</span>
                  <span className="text-lg font-bold text-slate-100">{toPersianDigits(stats.total)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewFilter('valid')}
                  className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                    previewFilter === 'valid'
                      ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                      : 'bg-slate-950 border-slate-800/80 text-emerald-400 hover:border-emerald-900'
                  }`}
                >
                  <span className="text-[10px] text-emerald-400/80 block flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>جدید و معتبر</span>
                  </span>
                  <span className="text-lg font-bold text-emerald-400">{toPersianDigits(stats.valid)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewFilter('duplicate')}
                  className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                    previewFilter === 'duplicate'
                      ? 'bg-amber-950/60 border-amber-500 text-amber-200'
                      : 'bg-slate-950 border-slate-800/80 text-amber-400 hover:border-amber-900'
                  }`}
                >
                  <span className="text-[10px] text-amber-400/80 block flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>مشتریان تکراری</span>
                  </span>
                  <span className="text-lg font-bold text-amber-400">{toPersianDigits(stats.duplicate)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewFilter('error')}
                  className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                    previewFilter === 'error'
                      ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                      : 'bg-slate-950 border-slate-800/80 text-rose-400 hover:border-rose-900'
                  }`}
                >
                  <span className="text-[10px] text-rose-400/80 block flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>دارای خطا (نامعتبر)</span>
                  </span>
                  <span className="text-lg font-bold text-rose-400">{toPersianDigits(stats.error)}</span>
                </button>
              </div>

              {/* Options & Fallback Category */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    دسته‌بندی پیش‌فرض برای ردیف‌های بدون دسته:
                  </label>
                  <select
                    value={defaultCategory}
                    onChange={(e) => setDefaultCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {customerCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} {cat.discountPercent ? `(${toPersianDigits(cat.discountPercent)}٪ تخفیف)` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center">
                  <label className="flex items-center gap-2 cursor-pointer select-none bg-slate-900/70 hover:bg-slate-900 border border-slate-800 p-2.5 rounded-lg w-full transition-colors">
                    <input
                      type="checkbox"
                      checked={updateDuplicates}
                      onChange={(e) => setUpdateDuplicates(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-500 focus:ring-0 bg-slate-950 border-slate-700 cursor-pointer"
                    />
                    <div className="text-[11px]">
                      <span className="font-bold text-slate-200 block">
                        به‌روزرسانی اطلاعات مشتریان تکراری
                      </span>
                      <span className="text-slate-400 text-[10px]">
                        در صورت تطابق شماره تلفن یا کد اشتراک، دسته‌بندی و بدهی به‌روز شود
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Table Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder="جستجو در نام، شماره یا دسته‌بندی فایل..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="text-[11px] text-slate-400 flex items-center gap-1.5 self-end sm:self-auto">
                  <Filter className="w-3.5 h-3.5 text-slate-500" />
                  <span>
                    نمایش {toPersianDigits(displayRows.length)} از {toPersianDigits(parsedRows.length)} ردیف
                  </span>
                </div>
              </div>

              {/* Preview Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950 max-h-72 overflow-y-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-900/90 text-slate-400 sticky top-0 border-b border-slate-800 text-[11px]">
                    <tr>
                      <th className="py-2 px-3 font-semibold w-12 text-center">#</th>
                      <th className="py-2 px-3 font-semibold">نام و خانوادگی</th>
                      <th className="py-2 px-3 font-semibold">شماره همراه</th>
                      <th className="py-2 px-3 font-semibold">کد اشتراک</th>
                      <th className="py-2 px-3 font-semibold">دسته‌بندی</th>
                      <th className="py-2 px-3 font-semibold">بدهی</th>
                      <th className="py-2 px-3 font-semibold text-center">وضعیت ردیف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans text-[11px]">
                    {displayRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          موردی با فیلتر انتخاب شده یافت نشد.
                        </td>
                      </tr>
                    ) : (
                      displayRows.map((row) => (
                        <tr
                          key={row.rawIndex}
                          className={`hover:bg-slate-900/50 transition-colors ${
                            row.status === 'valid'
                              ? ''
                              : row.status === 'duplicate_existing' || row.status === 'duplicate_in_file'
                              ? 'bg-amber-500/[0.03]'
                              : 'bg-rose-500/[0.04]'
                          }`}
                        >
                          <td className="py-2 px-3 text-slate-500 text-center font-mono text-[10px]">
                            {toPersianDigits(row.rawIndex)}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-200">
                            {row.firstName} {row.lastName}
                          </td>
                          <td className="py-2 px-3 text-slate-300 font-mono text-[11px]" dir="ltr">
                            {row.normalizedPhone || row.phone || '—'}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-400">
                            {row.customerCode ? `#${toPersianDigits(row.customerCode)}` : <span className="text-slate-600">خودکار</span>}
                          </td>
                          <td className="py-2 px-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700/60">
                              {row.categoryTitle}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-300">
                            {row.balanceDebt > 0 ? (
                              <span className="text-rose-400 font-bold">
                                {formatToman(row.balanceDebt)}
                              </span>
                            ) : (
                              <span className="text-slate-500">۰</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-center">
                            {row.status === 'valid' && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                                <Check className="w-2.5 h-2.5" />
                                <span>جدید</span>
                              </span>
                            )}
                            {(row.status === 'duplicate_existing' || row.status === 'duplicate_in_file') && (
                              <span
                                title={row.statusMessage}
                                className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                  updateDuplicates
                                    ? 'text-sky-400 bg-sky-500/10 border border-sky-500/20'
                                    : 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
                                }`}
                              >
                                <AlertTriangle className="w-2.5 h-2.5" />
                                <span>{updateDuplicates ? 'به‌روزرسانی' : 'تکراری (صرف‌نظر)'}</span>
                              </span>
                            )}
                            {(row.status === 'invalid_name' || row.status === 'invalid_phone') && (
                              <span
                                title={row.statusMessage}
                                className="inline-flex items-center gap-1 text-[10px] text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full font-bold"
                              >
                                <AlertCircle className="w-2.5 h-2.5" />
                                <span>خطا</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            انصراف
          </button>

          {file && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 hidden sm:inline">
                {stats.importableCount > 0
                  ? `${toPersianDigits(stats.importableCount)} ردیف وارد خواهد شد`
                  : 'ردیف معتبری یافت نشد'}
              </span>

              <button
                type="button"
                disabled={stats.importableCount === 0 || isImporting}
                onClick={handleStartImport}
                className={`px-5 py-2.5 rounded-xl text-slate-950 font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer ${
                  stats.importableCount > 0 && !isImporting
                    ? 'bg-emerald-500 hover:bg-emerald-400'
                    : 'bg-slate-700 text-slate-400 opacity-60 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isImporting
                    ? 'در حال پردازش...'
                    : `شروع ثبت و ورود (${toPersianDigits(stats.importableCount)} مشتری)`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
