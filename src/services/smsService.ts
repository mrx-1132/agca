import { SmsSettings } from '../types';

export const DEFAULT_SMS_SETTINGS: SmsSettings = {
  apiKey: '9zUGNPiJavCdvTKWsj4ikzW2MPllrIcmNgOypAqdXEWvcG92',
  lineNumber: '30002108029408',
  isWelcomeSmsEnabled: true,
  welcomeSmsTemplate:
    'سلام {name} عزیز، به باشگاه بازی و سرگرمی {club} خوش آمدید! کد اشتراک شما: #{code}. لحظات پرانرژی و شادی را برایتان آرزومندیم.',
  isLoyaltySmsEnabled: true,
  loyaltySmsTemplate:
    '{name} عزیز، تبریک! کارت وفاداری ۱۰ فعالیته شما در {club} تکمیل شد. ۱ دست بازی رایگان «{game}» به شما تعلق گرفت 🎁. در مراجعه بعدی منتظرتان هستیم!',
};

/**
 * پاکسازی و استانداردسازی شماره موبایل به فرمت 09xxxxxxxxx
 */
export function normalizeIranianMobile(input: string): string {
  if (!input) return '';
  // تبدیل اعداد فارسی و عربی به انگلیسی
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  let cleaned = input.trim();
  for (let i = 0; i < 10; i++) {
    cleaned = cleaned.replace(new RegExp(persianDigits[i], 'g'), String(i));
    cleaned = cleaned.replace(new RegExp(arabicDigits[i], 'g'), String(i));
  }

  // حذف کلیه کاراکترهای غیر عددی
  cleaned = cleaned.replace(/\D/g, '');

  // تبدیل +98 یا 0098 به 0
  if (cleaned.startsWith('0098')) {
    cleaned = '0' + cleaned.slice(4);
  } else if (cleaned.startsWith('98') && cleaned.length === 12) {
    cleaned = '0' + cleaned.slice(2);
  } else if (!cleaned.startsWith('0') && cleaned.length === 10 && cleaned.startsWith('9')) {
    cleaned = '0' + cleaned;
  }

  return cleaned;
}

/**
 * اعتبارسنجی شماره موبایل ایران
 */
export function isValidIranianMobile(phone: string): boolean {
  const norm = normalizeIranianMobile(phone);
  return /^09\d{9}$/.test(norm);
}

/**
 * جایگذاری متغیرهای الگو
 */
export function populateSmsTemplate(
  template: string,
  variables: {
    name?: string;
    club?: string;
    code?: string | number;
    game?: string;
    phone?: string;
    [key: string]: string | number | undefined;
  }
): string {
  let result = template;
  Object.entries(variables).forEach(([key, val]) => {
    const placeholder = `{${key}}`;
    result = result.replace(new RegExp(placeholder, 'g'), String(val ?? ''));
  });
  return result;
}

export interface SendSmsResponse {
  success: boolean;
  message: string;
  cost?: number;
  messageId?: number;
  packId?: string;
}

/**
 * اجرای درخواست به API پیامک با استفاده از پروکسی محلی جهت دور زدن محدودیت CORS مرورگر
 */
async function fetchSmsApi(endpoint: string, options: RequestInit): Promise<Response> {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  // در محیط مرورگر، از پروکسی محلی /api/sms استفاده می‌کنیم تا خطای CORS رخ ندهد
  if (typeof window !== 'undefined' && window.location && window.location.protocol.startsWith('http')) {
    try {
      const proxyResponse = await fetch(`/api/sms${cleanEndpoint}`, options);
      return proxyResponse;
    } catch (proxyError) {
      console.warn('Proxy fetch failed, attempting direct connection:', proxyError);
    }
  }

  // تلاش مستقیم (محیط‌های سروری، الکترون یا پشتیبان)
  return await fetch(`https://api.sms.ir/v1${cleanEndpoint}`, options);
}

/**
 * ارسال پیامک تکی یا گروهی از طریق وب‌سرویس SMS.ir
 */
export async function sendSmsViaSmsIr(
  apiKey: string,
  lineNumber: string | number,
  mobile: string,
  messageText: string
): Promise<SendSmsResponse> {
  const cleanPhone = normalizeIranianMobile(mobile);
  if (!isValidIranianMobile(cleanPhone)) {
    return {
      success: false,
      message: `شماره موبایل وارد شده (${mobile}) معتبر نیست. لطفاً شماره ۱۱ رقمی با ۰۹ وارد کنید.`,
    };
  }

  const lineNum = Number(lineNumber) || 30002108029408;

  const payload = {
    lineNumber: lineNum,
    messageText: messageText.trim(),
    mobiles: [cleanPhone],
  };

  const headers: Record<string, string> = {
    'X-API-KEY': apiKey.trim(),
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  try {
    const response = await fetchSmsApi('/send/bulk', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (response.ok && data.status === 1) {
      const messageId = data.data?.messageIds?.[0];
      const cost = data.data?.cost;
      const packId = data.data?.packId;

      return {
        success: true,
        message: 'پیامک با موفقیت به سامانه مخابراتی sms.ir ارسال شد.',
        cost,
        messageId,
        packId,
      };
    } else {
      return {
        success: false,
        message: data.message || `خطای سامانه پیامک (کد وضعیت: ${data.status || response.status})`,
      };
    }
  } catch (error: any) {
    console.error('SMS.ir send error:', error);
    return {
      success: false,
      message: `خطای ارتباط با سرور پیامک: ${error.message || 'عدم دسترسی به اینترنت یا مسدودی درگاه'}`,
    };
  }
}

/**
 * دریافت موجودی و اعتبار حساب SMS.ir
 */
export async function getSmsIrCredit(apiKey: string): Promise<{ success: boolean; credit: number; message: string }> {
  try {
    const response = await fetchSmsApi('/credit', {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey.trim(),
        Accept: 'application/json',
      },
    });

    const data = await response.json();
    if (response.ok && data.status === 1) {
      return {
        success: true,
        credit: typeof data.data === 'number' ? data.data : 0,
        message: 'موفق',
      };
    } else {
      return {
        success: false,
        credit: 0,
        message: data.message || 'خطا در دریافت موجودی',
      };
    }
  } catch (err: any) {
    return {
      success: false,
      credit: 0,
      message: err.message || 'خطای اتصال به سرور',
    };
  }
}

/**
 * دریافت خطوط پیامکی فعال حساب SMS.ir
 */
export async function getSmsIrLines(apiKey: string): Promise<{ success: boolean; lines: number[]; message: string }> {
  try {
    const response = await fetchSmsApi('/line', {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey.trim(),
        Accept: 'application/json',
      },
    });

    const data = await response.json();
    if (response.ok && data.status === 1 && Array.isArray(data.data)) {
      return {
        success: true,
        lines: data.data,
        message: 'موفق',
      };
    } else {
      return {
        success: false,
        lines: [30002108029408],
        message: data.message || 'خطا در دریافت لیست خطوط',
      };
    }
  } catch (err: any) {
    return {
      success: false,
      lines: [30002108029408],
      message: err.message || 'خطای اتصال به سرور',
    };
  }
}
