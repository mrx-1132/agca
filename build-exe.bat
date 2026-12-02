@echo off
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
echo      release\AmusementPark-Setup-1.0.0.exe
echo.
echo   2. فایل پرتابل بدون نیاز به نصب (Portable):
echo      release\AmusementPark-Portable-1.0.0.exe
echo ======================================================================
echo.
explorer release
pause
