/**
 * Formatting and Persian localization utilities
 */

// Persian digits array
const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  if (input === null || input === undefined) return '';
  const str = input.toString();
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[parseInt(d, 10)]);
}

/**
 * Convert Persian and Arabic digits to English digits
 */
export function toEnglishDigits(input: string | number): string {
  if (input === null || input === undefined) return '';
  const str = input.toString();
  return str
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

/**
 * Parses user input containing commas or Persian digits into a clean number
 */
export function parseInputNumber(value: string | number): number {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : Math.round(value);
  const normalized = toEnglishDigits(value).replace(/[^\d]/g, '');
  return normalized ? parseInt(normalized, 10) : 0;
}

/**
 * Formats a number with 3-digit comma separators for input fields (e.g. 150000 -> 150,000)
 */
export function formatInputNumber(value: string | number): string {
  const num = parseInputNumber(value);
  if (!num) return '';
  return num.toLocaleString('en-US');
}

/**
 * Format currency in Toman (تومان) with 3-digit comma separation and optional Persian digits
 */
export function formatToman(amount: number | string, usePersianDigits = true): string {
  const num = typeof amount === 'string' ? parseFloat(toEnglishDigits(amount)) : amount;
  if (isNaN(num) || num === null || num === undefined) {
    return usePersianDigits ? '۰ تومان' : '0 تومان';
  }
  const formatted = Math.round(num).toLocaleString('en-US');
  const result = `${formatted} تومان`;
  return usePersianDigits ? toPersianDigits(result) : result;
}

/**
 * Format general numbers with 3-digit comma separation and optional Persian digits
 */
export function formatNumber(num: number | string, usePersianDigits = true): string {
  const n = typeof num === 'string' ? parseFloat(toEnglishDigits(num)) : num;
  if (isNaN(n) || n === null || n === undefined) return usePersianDigits ? '۰' : '0';
  const formatted = n.toLocaleString('en-US');
  return usePersianDigits ? toPersianDigits(formatted) : formatted;
}

/**
 * Convert Gregorian date to Persian Solar Hijri (Jalali)
 */
export function toJalali(gy: number, gm: number, gd: number): { jy: number; jm: number; jd: number } {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy: number;
  if (gy > 1600) {
    jy = 979;
    gy -= 1600;
  } else {
    jy = 0;
    gy -= 621;
  }
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    g_d_m[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
  let sal_a: number[];
  let gy: number;
  let gm: number;
  let gd: number;
  let days: number;
  jy += 1595;
  days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  gd = days + 1;
  sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
  return { gy, gm, gd };
}

export function shiftPersianDate(dateStr: string, daysOffset: number): string {
  const parts = dateStr.split('/').map(Number);
  if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
    return getPersianDate();
  }
  const g = jalaliToGregorian(parts[0], parts[1], parts[2]);
  const dt = new Date(g.gy, g.gm - 1, g.gd + daysOffset);
  return getPersianDate(dt);
}

export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const en = timeStr.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  const parts = en.split(':');
  const h = parseInt(parts[0] || '0', 10);
  const m = parseInt(parts[1] || '0', 10);
  return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
}

export function getPersianDate(date = new Date()): string {
  const j = toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const mm = String(j.jm).padStart(2, '0');
  const dd = String(j.jd).padStart(2, '0');
  return `${j.jy}/${mm}/${dd}`;
}

const PERSIAN_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

const PERSIAN_WEEKDAY_NAMES = [
  'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'
];

export function getPersianDateFull(date = new Date()): string {
  const j = toJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const monthName = PERSIAN_MONTH_NAMES[j.jm - 1];
  const weekdayName = PERSIAN_WEEKDAY_NAMES[date.getDay()];
  return `${weekdayName}، ${j.jd} ${monthName} ${j.jy}`;
}

export function getTimeString(date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function getTimeWithSeconds(date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Format duration in seconds into HH:MM:SS or MM:SS
 */
export function formatDuration(seconds: number, usePersian = true): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;

  let formatted = '';
  if (hrs > 0) {
    formatted = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  return usePersian ? toPersianDigits(formatted) : formatted;
}

/**
 * Calculate elapsed seconds from ISO start time
 */
export function getElapsedSeconds(isoStartTime: string): number {
  const start = new Date(isoStartTime).getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((now - start) / 1000));
}

/**
 * Check if today is an Iranian weekend (Thursday or Friday)
 */
export function isIranianWeekend(date = new Date()): boolean {
  const day = date.getDay(); // 0 is Sunday, 4 is Thursday, 5 is Friday
  return day === 4 || day === 5;
}

/**
 * Helper to download CSV data in browser
 */
export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const bom = '\uFEFF'; // UTF-8 BOM for proper Persian text display in Excel
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row
        .map((field) => {
          const str = String(field ?? '').replace(/"/g, '""');
          return `"${str}"`;
        })
        .join(',')
    ),
  ].join('\r\n');

  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
