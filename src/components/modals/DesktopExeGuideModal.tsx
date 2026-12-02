import React, { useState } from 'react';
import {
  X,
  Monitor,
  Terminal,
  Download,
  Copy,
  Check,
  Package,
  Layers,
  Sparkles,
  ExternalLink,
  Laptop,
  Printer,
  ShieldCheck,
  FileCode,
  Play,
  HelpCircle,
  HardDrive,
  Cpu,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { toPersianDigits } from '../../utils/formatters';

export const DesktopExeGuideModal: React.FC = () => {
  const { closeModal } = useApp();
  const [activeTab, setActiveTab] = useState<'build' | 'script' | 'dev' | 'pwa' | 'specs'>('build');
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => {
      setCopiedIndex(null);
    }, 2000);
  };

  const handleDownloadBatchScript = () => {
    const scriptContent = `@echo off
chcp 65001 > nul
title ساخت فایل اجرایی ویندوز (EXE) - سامانه مدیریت شهربازی
color 0b

echo ======================================================================
echo           سامانه جامع مدیریت و صندوق شهربازی و گیم‌کلاب
echo                 اسکریپت خودکار ساخت خروجی ویندوز (EXE)
echo ======================================================================
echo.
echo  [1/3] در حال بررسی و نصب بسته‌های مورد نیاز (npm install)...
call npm install
if %errorlevel% neq 0 (
    echo.
    echo [خطا] در نصب بسته‌ها مشکلی پیش آمد. لطفاً از اتصال اینترنت خود اطمینان حاصل کنید.
    pause
    exit /b %errorlevel%
)

echo.
echo  [2/3] در حال کامپایل پروژه فرانت‌اند با Vite (npm run build)...
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo [خطا] در بیلد پروژه مشکلی رخ داد.
    pause
    exit /b %errorlevel%
)

echo.
echo  [3/3] در حال ساخت فایل نصبی و پرتابل ویندوز با Electron Builder...
call npx electron-builder --win nsis portable
if %errorlevel% neq 0 (
    echo.
    echo [خطا] ساخت فایل EXE با خطا مواجه شد.
    pause
    exit /b %errorlevel%
)

echo.
echo ======================================================================
echo  عملیات با موفقیت به پایان رسید!
echo.
echo  فایل‌های خروجی در پوشه release قرار دارند:
echo   1. فایل نصبی Setup (همراه با شورتکات دسکتاپ و منوی استارت):
echo      release\\AmusementPark-Setup-1.0.0.exe
echo.
echo   2. فایل پرتابل بدون نیاز به نصب (Portable):
echo      release\\AmusementPark-Portable-1.0.0.exe
echo ======================================================================
echo.
explorer release
pause
`;
    const blob = new Blob([scriptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'build-exe.bat';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={closeModal}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-800 shrink-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/20 shrink-0">
            <Monitor className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-100">
                راهنمای ساخت و دریافت فایل اجرایی ویندوز (EXE)
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                نسخه دسکتاپ Electron
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              تبدیل سامانه مدیریت شهربازی به نرم‌افزار ویندوز آفلاین بدون نیاز به مرورگر و اینترنت
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl mb-4 overflow-x-auto shrink-0 select-none">
          <button
            type="button"
            onClick={() => setActiveTab('build')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'build'
                ? 'bg-sky-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>دستورات بیلد (پیش‌فرض)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('script')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'script'
                ? 'bg-sky-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>اسکریپت خودکار (build-exe.bat)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dev')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'dev'
                ? 'bg-sky-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>تست زنده دسکتاپ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pwa')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'pwa'
                ? 'bg-sky-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>نصب سریع بدون کدنویسی (PWA)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('specs')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'specs'
                ? 'bg-sky-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>امکانات نسخه EXE</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          {/* TAB 1: BUILD COMMANDS */}
          {activeTab === 'build' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-200 leading-relaxed">
                سامانه شهربازی از قبل با <strong>Electron</strong> و <strong>Electron Builder</strong> پیکربندی شده است.
                تنها با اجرای یک دستور در ترمینال سیستم، فایل‌های اجرایی <code className="font-mono text-amber-300">.exe</code> ویندوز در پوشه <code className="font-mono text-amber-300">release</code> ایجاد می‌شوند.
              </div>

              {/* Step 1 */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-mono text-[11px] font-bold">
                      ۱
                    </span>
                    <span>دانلود یا کلون کردن سورس‌کد:</span>
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">
                  پروژه را بر روی سیستم یا لپ‌تاپ مقصد دانلود کرده و با ترمینال (Command Prompt یا PowerShell یا VS Code) وارد پوشه اصلی پروژه شوید.
                </p>
              </div>

              {/* Step 2 */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-mono text-[11px] font-bold">
                      ۲
                    </span>
                    <span>نصب پیش‌نیازها (فقط یک‌بار):</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard('npm install', 'step2')}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-mono flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedIndex === 'step2' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedIndex === 'step2' ? 'کپی شد' : 'کپی'}</span>
                  </button>
                </div>
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg font-mono text-emerald-400 text-xs flex items-center justify-between" dir="ltr">
                  <span>npm install</span>
                </div>
              </div>

              {/* Step 3: Main Command */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-mono text-[11px] font-bold">
                      ۳
                    </span>
                    <span>دستور اصلی ساخت فایل‌های EXE ویندوز:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard('npm run electron:build:win', 'step3')}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-mono flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedIndex === 'step3' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedIndex === 'step3' ? 'کپی شد' : 'کپی'}</span>
                  </button>
                </div>

                <div className="p-3 bg-slate-900 border border-emerald-500/30 rounded-lg font-mono text-emerald-300 text-xs flex items-center justify-between shadow-inner" dir="ltr">
                  <span>npm run electron:build:win</span>
                </div>

                <p className="text-slate-400 text-[11px] leading-relaxed">
                  این دستور ابتدا برنامه را برای پروداکشن کامپایل کرده و سپس هر دو نسخه نصبی و پرتابل ویندوز را در پوشه <code className="text-amber-400 font-mono">release/</code> می‌سازد.
                </p>
              </div>

              {/* Result Files */}
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <span className="font-bold text-slate-300 block">فایل‌های نهایی ایجاد شده در پوشه release:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start gap-2">
                    <Package className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-slate-100 block font-mono">AmusementPark-Setup-1.0.0.exe</strong>
                      <span className="text-slate-400">فایل نصب ویزاردی با شورتکات دسکتاپ و منوی استارت</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start gap-2">
                    <HardDrive className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-slate-100 block font-mono">AmusementPark-Portable-1.0.0.exe</strong>
                      <span className="text-slate-400">فایل پرتابل آماده اجرا روی هر سیستم بدون نیاز به نصب</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AUTOMATED BATCH SCRIPT */}
          {activeTab === 'script' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 leading-relaxed">
                اگر مایل به تایپ دستورات در ترمینال نیستید، یک اسکریپت آماده با پسوند <code className="font-mono text-white">.bat</code> تهیه شده است.
                با دابل‌کلیک روی این فایل، تمام مراحل نصب، کامپایل و خروجی‌گیری به طور کاملاً خودکار در چند ثانیه انجام می‌شود.
              </div>

              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
                  <FileCode className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-100">فایل اسکریپت خودکار build-exe.bat</h4>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-md mx-auto">
                    این فایل در ریشه پروژه قرار دارد. همچنین می‌توانید آن را هم‌اکنون مستقیماً دانلود نمایید.
                  </p>
                </div>

                <div className="pt-2 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadBatchScript}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-900/30 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>دانلود فایل build-exe.bat</span>
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-[11px] text-slate-400">
                <strong className="text-slate-200 block">نحوه استفاده در ویندوز:</strong>
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed pr-1">
                  <li>فایل <code className="text-slate-200 font-mono">build-exe.bat</code> را درون پوشه اصلی پروژه شهربازی قرار دهید.</li>
                  <li>روی آن دو بار کلیک کنید (یا راست کلیک و Run as Administrator).</li>
                  <li>پنجره مشکی باز شده و مراحل را انجام می‌دهد.</li>
                  <li>در انتها پوشه <code className="text-emerald-400 font-mono">release</code> حاوی فایل‌های EXE به طور خودکار باز می‌شود.</li>
                </ol>
              </div>
            </div>
          )}

          {/* TAB 3: DEV PREVIEW */}
          {activeTab === 'dev' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 leading-relaxed">
                قبل از ساخت نهایی فایل EXE، می‌توانید برنامه را مستقیماً در پنجره دسکتاپ الکترون اجرا کرده و تست نمایید:
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">اجرای همزمان الکترون و سرور توسعه:</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard('npm run electron:dev', 'devcmd')}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-mono flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedIndex === 'devcmd' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedIndex === 'devcmd' ? 'کپی شد' : 'کپی'}</span>
                  </button>
                </div>

                <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg font-mono text-indigo-400 text-xs" dir="ltr">
                  npm run electron:dev
                </div>
              </div>

              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <span className="font-bold text-slate-300 block">کلیدهای میانبر در نسخه دسکتاپ:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between">
                    <span className="text-slate-400">حالت کیوسک و تمام صفحه:</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono font-bold border border-slate-700">F11</kbd>
                  </div>
                  <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between">
                    <span className="text-slate-400">ابزار توسعه‌دهنده (DevTools):</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono font-bold border border-slate-700" dir="ltr">Ctrl+Shift+I</kbd>
                  </div>
                  <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between">
                    <span className="text-slate-400">چاپ فیش فاکتور:</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono font-bold border border-slate-700" dir="ltr">Ctrl+P</kbd>
                  </div>
                  <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between">
                    <span className="text-slate-400">بارگذاری مجدد:</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono font-bold border border-slate-700" dir="ltr">Ctrl+R</kbd>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PWA (NO-CODE QUICK DESKTOP) */}
          {activeTab === 'pwa' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-200 leading-relaxed">
                <strong>روش فوق‌سریع بدون نیاز به کامپایل یا ترمینال:</strong>
                اگر روی کامپیوتر مقصد نمی‌خواهید Node.js یا ابزار بیلد نصب کنید، می‌توانید با مرورگر کروم یا اج برنامه را در ۱ ثانیه به شکل یک برنامه مستقل دسکتاپ نصب کنید.
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                <span className="font-bold text-slate-200 block text-xs">مراحل نصب در Google Chrome یا Microsoft Edge:</span>
                <ol className="list-decimal list-inside space-y-2 text-[11px] text-slate-300 leading-relaxed pr-1">
                  <li>آدرس سامانه را در مرورگر سیستم خود باز کنید.</li>
                  <li>
                    در نوار آدرس بالا سمت چپ/راست، روی آیکون <strong>«نصب برنامه (Install App)»</strong> یا شکل کامپیوتر کلیک کنید.
                    (یا منوی سه نقطه مرورگر را باز کرده و گزینه <span className="text-amber-400 font-mono">Install site as app</span> یا <span className="text-amber-400 font-mono">Save and share &gt; Create shortcut</span> را بزنید).
                  </li>
                  <li>گزینه <strong>«Open as window»</strong> را علامت بزنید و تأیید کنید.</li>
                  <li>یک آیکون اختصاصی روی دسکتاپ ویندوز و منوی استارت ایجاد می‌شود و برنامه در پنجره‌ای مجزا بدون کادر مرورگر اجرا خواهد شد.</li>
                </ol>
              </div>
            </div>
          )}

          {/* TAB 5: SPECS */}
          {activeTab === 'specs' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] block">سیستم‌عامل مقصد:</span>
                  <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
                    <Laptop className="w-4 h-4 text-sky-400" />
                    <span>ویندوز 7، 8.1، 10 و 11 (64 بیتی و 32 بیتی)</span>
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] block">نوع ذخیره‌سازی داده‌ها:</span>
                  <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
                    <HardDrive className="w-4 h-4 text-emerald-400" />
                    <span>آفلاین کامل محلی (بدون نیاز به اینترنت)</span>
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] block">پشتیبانی از سخت‌افزار:</span>
                  <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
                    <Printer className="w-4 h-4 text-amber-400" />
                    <span>فیش‌پرینتر حرارتی POS، کارتخوان، بارکدخوان</span>
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] block">انواع خروجی فایل:</span>
                  <span className="font-bold text-slate-100 flex items-center gap-1.5 text-xs">
                    <Package className="w-4 h-4 text-indigo-400" />
                    <span>نصبی (NSIS Installer) + پرتابل بدون نصب (Portable)</span>
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1 text-[11px] text-slate-400">
                <span className="font-bold text-slate-300 block">پیکربندی فایل package.json:</span>
                <p className="leading-relaxed">
                  تنظیمات نام برنامه، شناسه پکیج، آیکون و آرشیو ویندوز در بخش <code className="font-mono text-amber-300">build</code> فایل <code className="font-mono text-amber-300">package.json</code> ثبت شده است و بدون هیچ تغییر اضافه‌ای قابل کامپایل می‌باشد.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 border-t border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadBatchScript}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer border border-slate-700 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>دانلود اسکریپت build-exe.bat</span>
            </button>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer transition-colors shadow-sm"
          >
            بستن راهنما
          </button>
        </div>
      </div>
    </div>
  );
};
