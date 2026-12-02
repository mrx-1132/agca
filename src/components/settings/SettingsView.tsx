import React, { useState } from 'react';
import {
  Settings,
  Save,
  Download,
  Upload,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  Check,
  UserCheck,
  ShieldCheck,
  UserPlus,
  Trash2,
  Edit3,
  X,
  Users as UsersIcon,
  AlertCircle,
  CreditCard,
  Star,
  Plus,
  LayoutDashboard,
  PlayCircle,
  Gamepad2,
  Coffee,
  Wallet,
  Receipt,
  FileSpreadsheet,
  History,
  ShoppingBag,
  Database,
  Clock,
  CheckCircle2,
  Sun,
  Moon,
  MessageSquare,
} from 'lucide-react';
import { useApp, ViewType } from '../../context/AppContext';
import { Role, SystemSettings, User, PosDevice } from '../../types';
import { toPersianDigits, getPersianDate } from '../../utils/formatters';
import { DatabaseBackupSection } from './DatabaseBackupSection';
import { SmsSettingsSection } from './SmsSettingsSection';
import { ShiftHistorySection } from './ShiftHistorySection';

const APP_VIEWS_LIST: { id: ViewType; label: string; icon: React.ElementType }[] = [
  { id: 'home', label: 'داشبورد اصلی', icon: LayoutDashboard },
  { id: 'sessions', label: 'مدیریت جلسات', icon: PlayCircle },
  { id: 'games', label: 'بازی‌ها و تعرفه‌ها', icon: Gamepad2 },
  { id: 'canteen', label: 'بوفه و خوراکی‌ها', icon: Coffee },
  { id: 'store', label: 'فروشگاه', icon: ShoppingBag },
  { id: 'customers', label: 'مدیریت مشتریان', icon: UsersIcon },
  { id: 'accounting', label: 'حسابداری و مالی', icon: Wallet },
  { id: 'invoices', label: 'فاکتورها و تسویه', icon: Receipt },
  { id: 'reports', label: 'گزارش‌ها و تحلیل', icon: FileSpreadsheet },
  { id: 'logs', label: 'لاگ فعالیت‌ها', icon: History },
  { id: 'settings', label: 'تنظیمات و پشتیبان', icon: Settings },
];

interface PermissionsSelectorProps {
  selectedViews: ViewType[];
  onChange: (views: ViewType[]) => void;
  isAdminRole?: boolean;
}

const PermissionsSelector: React.FC<PermissionsSelectorProps> = ({
  selectedViews,
  onChange,
  isAdminRole,
}) => {
  const toggleView = (viewId: ViewType) => {
    if (selectedViews.includes(viewId)) {
      if (selectedViews.length === 1) return; // Must have at least 1 view
      onChange(selectedViews.filter((v) => v !== viewId));
    } else {
      onChange([...selectedViews, viewId]);
    }
  };

  const setPreset = (preset: 'only_home' | 'standard_operator' | 'accountant' | 'all') => {
    switch (preset) {
      case 'only_home':
        onChange(['home']);
        break;
      case 'standard_operator':
        onChange(['home', 'sessions', 'canteen', 'store', 'invoices', 'customers']);
        break;
      case 'accountant':
        onChange(['home', 'accounting', 'invoices', 'reports']);
        break;
      case 'all':
        onChange(APP_VIEWS_LIST.map((v) => v.id));
        break;
    }
  };

  if (isAdminRole) {
    return (
      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0 text-rose-400" />
        <span>نقش مدیر کل سیستم به صورت خودکار به تمام بخش‌ها و منوهای سیستم دسترسی دارد.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2 pt-2 border-t border-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
        <label className="block text-[11px] font-bold text-amber-400">
          دسترسی‌ها و مجوزهای بخش‌های سیستم:
        </label>
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setPreset('only_home')}
            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
              selectedViews.length === 1 && selectedViews[0] === 'home'
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                : 'bg-slate-900 text-amber-300 border-amber-500/30 hover:bg-slate-800'
            }`}
            title="فقط اجازه مشاهده داشبورد اصلی بدون دسترسی به سایر منوها"
          >
            🎯 فقط داشبورد اصلی
          </button>
          <button
            type="button"
            onClick={() => setPreset('standard_operator')}
            className="px-2 py-0.5 rounded text-[10px] bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            ⚡ اپراتور استاندارد
          </button>
          <button
            type="button"
            onClick={() => setPreset('accountant')}
            className="px-2 py-0.5 rounded text-[10px] bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            💼 حسابدار
          </button>
          <button
            type="button"
            onClick={() => setPreset('all')}
            className="px-2 py-0.5 rounded text-[10px] bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            👑 همه بخش‌ها
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
        {APP_VIEWS_LIST.map((item) => {
          const isSelected = selectedViews.includes(item.id);
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleView(item.id)}
              className={`p-1.5 rounded-lg border text-right transition-all flex items-center gap-1.5 cursor-pointer ${
                isSelected
                  ? 'bg-amber-500/15 border-amber-500/60 text-slate-100 font-bold ring-1 ring-amber-500/30'
                  : 'bg-slate-900/60 border-slate-800/80 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                  isSelected ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {isSelected ? <Check className="w-3 h-3 stroke-[3]" /> : <Icon className="w-2.5 h-2.5" />}
              </div>
              <span className="text-[11px] truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface UserCardProps {
  user: User;
  isCurrentUser: boolean;
  onUpdatePin: (userId: string, newPin: string) => void;
  onUpdateUser: (user: User) => void;
  onDeleteUser: (userId: string) => void;
}

const UserCard: React.FC<UserCardProps> = ({
  user,
  isCurrentUser,
  onUpdatePin,
  onUpdateUser,
  onDeleteUser,
}) => {
  const [pinValue, setPinValue] = useState(user.pin || '1234');
  const [show, setShow] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Edit fields
  const [editName, setEditName] = useState(user.name);
  const [editRole, setEditRole] = useState<Role>(user.role);
  const [editUsername, setEditUsername] = useState(user.username);
  const [editPin, setEditPin] = useState(user.pin || '1234');
  const [editAllowedViews, setEditAllowedViews] = useState<ViewType[]>(
    user.allowedViews || ['home', 'sessions', 'canteen', 'store', 'invoices', 'customers']
  );

  const handleSavePin = () => {
    if (!pinValue.trim()) return;
    onUpdatePin(user.id, pinValue.trim());
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onUpdateUser({
      ...user,
      name: editName.trim(),
      role: editRole,
      roleTitle:
        editRole === 'admin'
          ? 'مدیر کل سیستم'
          : editRole === 'manager'
          ? 'مدیر شیفت / اجرایی'
          : editRole === 'accountant'
          ? 'حسابدار مالی'
          : 'اپراتور و صندوقدار',
      username: editUsername.trim() || user.username,
      pin: editPin.trim() || '1234',
      allowedViews: editAllowedViews,
    });
    setPinValue(editPin.trim() || '1234');
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <form
        onSubmit={handleSaveEdit}
        className="p-3.5 bg-slate-950 border border-amber-500/40 rounded-xl space-y-3 animate-in fade-in col-span-1 md:col-span-2"
      >
        <div className="flex items-center justify-between text-xs font-bold text-amber-400">
          <span>ویرایش مشخصات و دسترسی‌های پرسنل</span>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <div>
            <label className="block text-slate-300 mb-1">نام و نام خانوادگی:</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">نقش سازمانی:</label>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as Role)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="operator">اپراتور و صندوقدار</option>
              <option value="manager">مدیر شیفت / اجرایی</option>
              <option value="accountant">حسابدار مالی</option>
              <option value="admin">مدیر کل سیستم</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 mb-1">نام کاربری (لاتین):</label>
            <input
              type="text"
              value={editUsername}
              onChange={(e) => setEditUsername(e.target.value)}
              dir="ltr"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">رمز عبور / PIN:</label>
            <input
              type="text"
              required
              value={editPin}
              onChange={(e) => setEditPin(e.target.value)}
              dir="ltr"
              placeholder="۱۲۳۴"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Permissions Matrix */}
        <PermissionsSelector
          selectedViews={editAllowedViews}
          onChange={setEditAllowedViews}
          isAdminRole={editRole === 'admin'}
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:bg-slate-800 cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
          >
            ذخیره تغییرات و دسترسی‌ها
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-col justify-between space-y-3 relative group">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-800 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
            {user.role === 'admin' ? (
              <ShieldCheck className="w-4 h-4 text-rose-400" />
            ) : (
              <UserCheck className="w-4 h-4 text-amber-400" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-100 text-xs">{user.name}</span>
              {isCurrentUser && (
                <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.2 rounded font-medium">
                  کاربر فعال شما
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="text-[11px] text-amber-400/90 font-medium">{user.roleTitle}</span>
              {user.role === 'admin' ? (
                <span className="text-[9px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1.5 py-0.2 rounded font-medium">
                  دسترسی کامل
                </span>
              ) : user.allowedViews?.length === 1 && user.allowedViews[0] === 'home' ? (
                <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.2 rounded font-bold">
                  🎯 فقط داشبورد اصلی
                </span>
              ) : (
                <span className="text-[9px] bg-slate-800 text-slate-300 border border-slate-700 px-1.5 py-0.2 rounded font-mono">
                  {toPersianDigits(user.allowedViews?.length || 0)} بخش
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
            title="ویرایش مشخصات و دسترسی‌ها"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          {!isCurrentUser && (
            <button
              type="button"
              onClick={() => onDeleteUser(user.id)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
              title="حذف پرسنل"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-500 font-mono">
          نام کاربری: <span className="text-slate-400">{user.username}</span>
        </span>

        <div className="flex items-center gap-1.5">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={pinValue}
              onChange={(e) => {
                setPinValue(e.target.value);
                setIsSaved(false);
              }}
              placeholder="رمز..."
              dir="ltr"
              className="w-24 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs font-mono tracking-widest text-slate-100 focus:outline-none focus:border-amber-500 pr-6 text-center"
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              title={show ? 'مخفی‌سازی' : 'نمایش رمز'}
            >
              {show ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSavePin}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shrink-0 ${
              isSaved
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            {isSaved ? (
              <>
                <Check className="w-3 h-3" />
                <span>ذخیره</span>
              </>
            ) : (
              <>
                <Lock className="w-3 h-3" />
                <span>رمز</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

interface PosDeviceCardProps {
  device: PosDevice;
  totalDevices: number;
  onUpdate: (device: PosDevice) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
}

const PosDeviceCard: React.FC<PosDeviceCardProps> = ({
  device,
  totalDevices,
  onUpdate,
  onDelete,
  onSetDefault,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(device.name);
  const [bankName, setBankName] = useState(device.bankName);
  const [terminalId, setTerminalId] = useState(device.terminalId || '');
  const [accountNumber, setAccountNumber] = useState(device.accountNumber || '');
  const [isActive, setIsActive] = useState(device.isActive);

  const handleSave = () => {
    if (!name.trim()) return;
    onUpdate({
      ...device,
      name: name.trim(),
      bankName: bankName.trim(),
      terminalId: terminalId.trim() || undefined,
      accountNumber: accountNumber.trim() || undefined,
      isActive,
    });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="p-4 bg-slate-950 border border-amber-500/50 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold text-amber-400 text-xs flex items-center gap-1.5">
            <CreditCard className="w-4 h-4" />
            ویرایش مشخصات دستگاه کارتخوان
          </span>
          <button
            onClick={() => setIsEditing(false)}
            className="text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">نام یا عنوان دستگاه:</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">بانک عامل / PSP:</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">شماره ترمینال (Terminal ID):</label>
            <input
              type="text"
              value={terminalId}
              onChange={(e) => setTerminalId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono text-left focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">شماره حساب / شبا (اختیاری):</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono text-left focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-900">
          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
            />
            <span>فعال در منوی تسویه فاکتورها</span>
          </label>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsEditing(false)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
            >
              انصراف
            </button>
            <button
              onClick={handleSave}
              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              ذخیره تغییرات
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`p-4 rounded-xl border transition-all ${
        device.isDefault
          ? 'bg-amber-500/[0.04] border-amber-500/40 ring-1 ring-amber-500/20'
          : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              device.isDefault
                ? 'bg-amber-500/20 text-amber-400'
                : 'bg-slate-900 border border-slate-800 text-slate-400'
            }`}
          >
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-slate-100 text-xs">{device.name}</h4>
              {device.isDefault && (
                <span className="text-[10px] font-bold bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded">
                  پیش‌فرض
                </span>
              )}
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                  device.isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}
              >
                {device.isActive ? 'فعال' : 'غیرفعال'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 font-mono">
              <span className="text-slate-300 font-sans font-medium">{device.bankName}</span>
              {device.terminalId && <span>ترمینال: {toPersianDigits(device.terminalId)}</span>}
              {device.accountNumber && (
                <span className="text-slate-500">حساب: {toPersianDigits(device.accountNumber)}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!device.isDefault && (
            <button
              onClick={() => onSetDefault(device.id)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-400 text-xs transition-colors"
              title="تعیین به عنوان کارتخوان پیش‌فرض"
            >
              <Star className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => setIsEditing(true)}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs transition-colors"
            title="ویرایش کارتخوان"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          {totalDevices > 1 && (
            <button
              onClick={() => onDelete(device.id)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 text-xs transition-colors"
              title="حذف کارتخوان"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    resetToDefaultData,
    exportDatabaseJSON,
    importDatabaseJSON,
    showConfirmDialog,
    users,
    currentUser,
    updateUserPin,
    addUser,
    updateUser,
    deleteUser,
    posDevices,
    addPosDevice,
    updatePosDevice,
    deletePosDevice,
    setDefaultPosDevice,
    shiftReports,
    isShiftCompletedToday,
    reopenTodayShift,
    openModal,
    theme,
    setTheme,
  } = useApp();

  const todayStr = getPersianDate();
  const todayReport = shiftReports.find((r) => r.endDate === todayStr);

  const [form, setForm] = useState<SystemSettings>({ ...settings });
  const [importJsonText, setImportJsonText] = useState('');

  // Add User Form State
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('operator');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserPin, setNewUserPin] = useState('1234');
  const [newUserAllowedViews, setNewUserAllowedViews] = useState<ViewType[]>([
    'home',
    'sessions',
    'canteen',
    'invoices',
    'customers',
  ]);

  // Add POS Device Form State
  const [showAddPos, setShowAddPos] = useState(false);
  const [newPosName, setNewPosName] = useState('');
  const [newPosBank, setNewPosBank] = useState('بانک سامان');
  const [newPosTerminal, setNewPosTerminal] = useState('');
  const [newPosAccount, setNewPosAccount] = useState('');
  const [newPosIsDefault, setNewPosIsDefault] = useState(false);

  const handleCreatePosDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPosName.trim()) return;

    addPosDevice({
      name: newPosName.trim(),
      bankName: newPosBank.trim() || 'بانک سامان',
      terminalId: newPosTerminal.trim() || undefined,
      accountNumber: newPosAccount.trim() || undefined,
      isDefault: newPosIsDefault,
      isActive: true,
    });

    setNewPosName('');
    setNewPosTerminal('');
    setNewPosAccount('');
    setNewPosIsDefault(false);
    setShowAddPos(false);
  };

  const handleDeletePosDevice = (posId: string) => {
    const target = posDevices.find((p) => p.id === posId);
    if (!target) return;

    showConfirmDialog({
      title: 'حذف دستگاه کارتخوان',
      message: `آیا از حذف دستگاه کارتخوان «${target.name}» (${target.bankName}) اطمینان دارید؟`,
      confirmText: 'بله، حذف شود',
      isDestructive: true,
      onConfirm: () => deletePosDevice(posId),
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  const handleReset = () => {
    showConfirmDialog({
      title: 'بازنشانی کامل دیتابیس به داده‌های پیش‌فرض',
      message: 'آیا اطمینان دارید؟ تمام فاکتورها و جلسات ثبت‌شده حذف شده و سیستم به حالت اولیه سید دیتا برمی‌گردد.',
      confirmText: 'بله، بازنشانی شود',
      isDestructive: true,
      onConfirm: () => resetToDefaultData(),
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;

    addUser(
      newUserName.trim(),
      newUserRole,
      newUserPin.trim() || '1234',
      newUserUsername.trim(),
      newUserAllowedViews
    );
    setNewUserName('');
    setNewUserUsername('');
    setNewUserPin('1234');
    setNewUserAllowedViews(['home', 'sessions', 'canteen', 'invoices', 'customers']);
    setShowAddUser(false);
  };

  const handleDeleteUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;

    showConfirmDialog({
      title: 'حذف پرسنل از سیستم',
      message: `آیا از حذف حساب کاربری «${target.name}» (${target.roleTitle}) مطمئن هستید؟`,
      confirmText: 'بله، حذف شود',
      isDestructive: true,
      onConfirm: () => deleteUser(userId),
    });
  };

  const [activeTab, setActiveTab] = useState<'general' | 'shifts' | 'users' | 'pos' | 'sms' | 'database'>('general');

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-400" />
            تنظیمات عمومی و پیکربندی سیستم شهربازی
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            مشخصات مجموعه، سوابق شیفت و ریز فاکتورها، پرسنل، سامانه پیامک، کارتخوان‌ها و دیتابیس
          </p>
        </div>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'general'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>تنظیمات عمومی و فاکتور</span>
        </button>

        {/* سوابق پایان شیفت روزهای قبل و ریز فاکتورها (درخواستی کاربر) */}
        <button
          type="button"
          onClick={() => setActiveTab('shifts')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'shifts'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900/80 text-amber-400 hover:text-amber-300 hover:bg-slate-800 border border-amber-500/30 ring-1 ring-amber-500/10'
          }`}
        >
          <Clock className="w-4 h-4 text-inherit" />
          <span>سوابق پایان شیفت و ریز فاکتورها</span>
          <span
            className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md font-bold ${
              activeTab === 'shifts' ? 'bg-slate-950/20 text-slate-950' : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {toPersianDigits(shiftReports.length)} شیفت
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sms')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'sms'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900/80 text-indigo-400 hover:text-indigo-300 hover:bg-slate-800 border border-indigo-500/30 ring-1 ring-indigo-500/10'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>سامانه پیامک SMS.ir</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold ${
              activeTab === 'sms' ? 'bg-slate-950/20 text-slate-950' : 'bg-indigo-500/20 text-indigo-300'
            }`}
          >
            خوش‌آمد و وفاداری
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'users'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <UsersIcon className="w-4 h-4" />
          <span>پرسنل و سطوح دسترسی</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-md ${
              activeTab === 'users' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {toPersianDigits(users.length)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pos')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'pos'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>کارتخوان‌ها و پایانه‌ها</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-md ${
              activeTab === 'pos' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {toPersianDigits(posDevices.length)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('database')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'database'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900/80 text-amber-400/90 hover:text-amber-300 hover:bg-slate-800 border border-amber-500/30 ring-1 ring-amber-500/10'
          }`}
        >
          <Database className="w-4 h-4 text-inherit" />
          <span>پشتیبان‌گیری و دیتابیس (DB)</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold ${
              activeTab === 'database' ? 'bg-slate-950/20 text-slate-950' : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            DB
          </span>
        </button>
      </div>

      {/* Shift Status & Reopen Card */}
      {activeTab === 'general' && (
        <div className={`border rounded-2xl p-5 shadow-xl transition-all ${
          isShiftCompletedToday
            ? 'bg-amber-950/25 border-amber-500/40 ring-1 ring-amber-500/20'
            : 'bg-slate-900 border-slate-800'
        }`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-inner ${
                isShiftCompletedToday
                  ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400'
                  : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              }`}>
                {isShiftCompletedToday ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-extrabold text-sm text-slate-100">
                    وضعیت شیفت کاری و صندوق امروز
                  </h4>
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                    isShiftCompletedToday
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                  }`}>
                    {isShiftCompletedToday ? 'شیفت امروز بسته شده' : 'شیفت فعال و باز'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {isShiftCompletedToday
                    ? `شیفت کاری امروز توسط «${todayReport?.operatorName || 'اپراتور'}» در ساعت ${todayReport?.endTime || ''} بسته شده و فایل پشتیبان ذخیره گردیده است.`
                    : 'شیفت کاری امروز در حال حاضر فعال است و کاربران می‌توانند فاکتور صادر کرده و جلسات بازی را مدیریت کنند.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {isShiftCompletedToday ? (
                <button
                  type="button"
                  onClick={() => {
                    showConfirmDialog({
                      title: 'بازگشایی و لغو پایان شیفت امروز',
                      message: 'آیا اطمینان دارید؟ با بازگشایی شیفت، وضعیت به حالت فعال برمی‌گردد و قفل پایان شیفت برداشته می‌شود تا بتوانید به کار ادامه داده یا مجدداً پایان شیفت را ثبت کنید.',
                      confirmText: 'بله، شیفت بازگشایی شود',
                      isDestructive: false,
                      onConfirm: () => reopenTodayShift(),
                    });
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  title="برگرداندن وضعیت شیفت و لغو قفل پایان شیفت"
                >
                  <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                  <span>بازگشایی مجدد شیفت (برگرداندن)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openModal('end_shift')}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span>مشاهده فرم پایان شیفت</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('shifts')}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                title="مشاهده آرشیو پایان شیفت روزهای گذشته و ریز فاکتورها (مانند ۱۲/۰۸/۱۴۰۵)"
              >
                <History className="w-4 h-4 text-amber-400" />
                <span>سوابق شیفت‌ها و ریز فاکتورها</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Settings Form (General Tab) */}
      {activeTab === 'general' && (
        <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs shadow-xl animate-in fade-in duration-150">
          <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2 flex items-center justify-between">
            <span>تنظیمات ظاهری و مشخصات مجموعه</span>
          </h3>

          {/* Theme Mode Selector Card */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-slate-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>تم و حالت نمایشی نرم‌افزار (روشن / تاریک)</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  امکان جابجایی بین حالت تاریک (پیش‌فرض سالن بازی) و حالت روشن (محیط‌های پرنور اداری) بدون به‌هم‌ریختگی رنگ‌ها و فرم‌ها
                </div>
              </div>

              <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>حالت تاریک</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    theme === 'light'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>حالت روشن</span>
                </button>
              </div>
            </div>
          </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-300 font-medium mb-1">نام شهربازی / سالن تفریحی</label>
            <input
              type="text"
              required
              value={form.parkName}
              onChange={(e) => setForm({ ...form, parkName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500 font-semibold"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">شعار یا سربرگ فاکتور</label>
            <input
              type="text"
              value={form.parkTagline}
              onChange={(e) => setForm({ ...form, parkTagline: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-300 font-medium mb-1">نشانی مجتمع</label>
            <input
              type="text"
              value={form.parkAddress}
              onChange={(e) => setForm({ ...form, parkAddress: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">تلفن تماس پشتیبانی</label>
            <input
              type="text"
              value={form.parkPhone}
              onChange={(e) => setForm({ ...form, parkPhone: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
          <div>
            <label className="block text-slate-300 font-medium mb-1">پیام پاورقی قبض مشتری</label>
            <textarea
              rows={2}
              value={form.receiptFooterText}
              onChange={(e) => setForm({ ...form, receiptFooterText: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-100 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">عنوان بالای رسید چاپی</label>
            <input
              type="text"
              value={form.receiptHeaderNotice}
              onChange={(e) => setForm({ ...form, receiptHeaderNotice: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Loyalty stamp rules (مهر کارت وفاداری بر اساس مدت بازی) */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
          <div>
            <div className="font-semibold text-slate-200">🏆 میزان پر شدن کارت وفاداری (۱۰ خانه‌ای)</div>
            <div className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
              تعیین کنید هر واحد زمانی بازی چند مهر روی کارت مشتری بزند. مثلاً اگر «۱ ساعت = ۲ مهر» باشد، بازی ساعتی ۲ ساعته ۴ مهر می‌زند.
              عدد ۰ یعنی آن نوع بازی کارت را پر نکند. بازی‌های «هر دست / هر نفر / ثابت» مثل قبل به ازای هر تعداد ۱ مهر می‌زنند.
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                { key: 'perHour', label: 'بازی ساعتی', hint: 'مهر به ازای هر ۱ ساعت' },
                { key: 'per30Min', label: 'بازی نیم‌ساعتی', hint: 'مهر به ازای هر ۳۰ دقیقه' },
                { key: 'per15Min', label: 'بازی ربع‌ساعتی', hint: 'مهر به ازای هر ۱۵ دقیقه' },
              ] as const
            ).map((rule) => (
              <div key={rule.key} className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-slate-200 font-semibold">{rule.label}</div>
                <div className="text-[10px] text-slate-400 mb-2">{rule.hint}</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={form.loyaltyStampRules?.[rule.key] ?? 1}
                    onChange={(e) => {
                      const v = Math.min(10, Math.max(0, parseInt(e.target.value, 10) || 0));
                      setForm({
                        ...form,
                        loyaltyStampRules: {
                          perHour: 1,
                          per30Min: 1,
                          per15Min: 1,
                          ...(form.loyaltyStampRules || {}),
                          [rule.key]: v,
                        },
                      });
                    }}
                    className="w-20 bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2 text-center font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-slate-400">مهر</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-200">محاسبه مالیات ارزش افزوده</div>
              <div className="text-[11px] text-slate-400">افزودن درصدی مالیات به فاکتور نهایی به صورت خودکار</div>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="0"
                max="25"
                value={form.taxRatePercent}
                onChange={(e) => setForm({ ...form, taxRatePercent: parseInt(e.target.value, 10) || 0 })}
                className="w-16 bg-slate-900 border border-slate-800 rounded-lg py-1 px-2 text-center font-mono text-slate-100"
              />
              <span className="text-slate-400 font-mono">%</span>
              <input
                type="checkbox"
                checked={form.isTaxActive}
                onChange={(e) => setForm({ ...form, isTaxActive: e.target.checked })}
                className="w-4 h-4 text-amber-500 rounded bg-slate-900 border-slate-800 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-900">
            <div>
              <div className="font-semibold text-slate-200">شناسایی خودکار تعرفه آخر هفته</div>
              <div className="text-[11px] text-slate-400">اعمال خودکار قیمت پنج‌شنبه و جمعه هنگام ثبت بازی</div>
            </div>
            <input
              type="checkbox"
              checked={form.autoWeekendTariff}
              onChange={(e) => setForm({ ...form, autoWeekendTariff: e.target.checked })}
              className="w-4 h-4 text-amber-500 rounded bg-slate-900 border-slate-800 focus:ring-amber-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره کلیه تنظیمات</span>
          </button>
        </div>
      </form>
      )}

      {/* Users & Operators Management Section */}
      {activeTab === 'users' && (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs shadow-xl animate-in fade-in duration-150">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <UsersIcon className="w-4 h-4 text-amber-400" />
              <span>مدیریت پرسنل، اپراتورها و رمزهای عبور ({toPersianDigits(users.length)} نفر)</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              تعریف اپراتورها و صندوقداران جدید، ویرایش نقش‌ها، حذف و تعیین رمز عبور امنیتی برای ورود
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddUser(!showAddUser)}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5 self-start sm:self-auto"
          >
            <UserPlus className="w-4 h-4" />
            <span>{showAddUser ? 'بستن فرم' : '+ تعریف اپراتور / پرسنل جدید'}</span>
          </button>
        </div>

        {/* Add User Form Accordion */}
        {showAddUser && (
          <form
            onSubmit={handleCreateUser}
            className="p-4 bg-slate-950 border border-amber-500/40 rounded-xl space-y-3 animate-in fade-in"
          >
            <div className="font-bold text-slate-100 text-xs flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-amber-400" />
              <span>مشخصات اپراتور یا پرسنل جدید شهربازی</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">نام و نام خانوادگی *</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="مثال: رضا محمدی"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">نقش سازمانی</label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as Role)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-slate-200 focus:outline-none focus:border-amber-500 font-medium"
                >
                  <option value="operator">اپراتور و صندوقدار</option>
                  <option value="manager">مدیر شیفت / اجرایی</option>
                  <option value="accountant">حسابدار مالی</option>
                  <option value="admin">مدیر کل سیستم</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1">نام کاربری (لاتین)</label>
                <input
                  type="text"
                  value={newUserUsername}
                  onChange={(e) => setNewUserUsername(e.target.value)}
                  placeholder="مثال: cashier2"
                  dir="ltr"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">رمز عبور / PIN</label>
                <input
                  type="text"
                  required
                  value={newUserPin}
                  onChange={(e) => setNewUserPin(e.target.value)}
                  placeholder="۱۲۳۴"
                  dir="ltr"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-slate-100 focus:outline-none focus:border-amber-500 text-center"
                />
              </div>
            </div>

            {/* Permissions Matrix */}
            <PermissionsSelector
              selectedViews={newUserAllowedViews}
              onChange={setNewUserAllowedViews}
              isAdminRole={newUserRole === 'admin'}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-900">
              <button
                type="button"
                onClick={() => setShowAddUser(false)}
                className="px-3 py-1.5 rounded-lg text-slate-400 hover:bg-slate-800 text-xs"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
              >
                افزودن پرسنل
              </button>
            </div>
          </form>
        )}

        {/* Users List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {users.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              isCurrentUser={currentUser.id === u.id}
              onUpdatePin={updateUserPin}
              onUpdateUser={updateUser}
              onDeleteUser={handleDeleteUser}
            />
          ))}
        </div>
      </div>
      )}

      {/* POS Devices Management Box */}
      {activeTab === 'pos' && (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs shadow-xl animate-in fade-in duration-150">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                مدیریت دستگاه‌های کارتخوان بانکی (POS)
              </h3>
              <p className="text-[11px] text-slate-400">
                تعریف و اتصال انواع دستگاه‌های کارتخوان پوز از ۱ کارتخوان تا هر تعداد دلخواه برای تسویه سریع فاکتورها
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddPos(!showAddPos)}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>تعریف کارتخوان جدید</span>
          </button>
        </div>

        {/* Add POS Device Form */}
        {showAddPos && (
          <form
            onSubmit={handleCreatePosDevice}
            className="p-4 bg-slate-950 border border-amber-500/30 rounded-xl space-y-3 animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between pb-1 border-b border-slate-800">
              <span className="font-bold text-amber-400 text-xs flex items-center gap-1.5">
                <CreditCard className="w-4 h-4" />
                مشخصات دستگاه کارتخوان جدید
              </span>
              <button
                type="button"
                onClick={() => setShowAddPos(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  نام یا عنوان دستگاه <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newPosName}
                  onChange={(e) => setNewPosName(e.target.value)}
                  placeholder="مثال: کارتخوان ۱ - صندوق اصلی"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  بانک عامل / سرویس‌دهنده <span className="text-rose-400">*</span>
                </label>
                <select
                  value={newPosBank}
                  onChange={(e) => setNewPosBank(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="بانک سامان">بانک سامان</option>
                  <option value="بانک ملت">بانک ملت</option>
                  <option value="بانک پاسارگاد">بانک پاسارگاد</option>
                  <option value="بانک ملی ایران">بانک ملی ایران</option>
                  <option value="بانک تجارت">بانک تجارت</option>
                  <option value="بانک سپه">بانک سپه</option>
                  <option value="بانک صادرات">بانک صادرات</option>
                  <option value="بانک شهر">بانک شهر</option>
                  <option value="بانک قرض‌الحسنه رسالت">بانک قرض‌الحسنه رسالت</option>
                  <option value="سایر بانک‌ها">سایر بانک‌ها / PSP اختصاصی</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">شماره پایانه (ترمینال)</label>
                <input
                  type="text"
                  value={newPosTerminal}
                  onChange={(e) => setNewPosTerminal(e.target.value)}
                  placeholder="مثال: ۸۴۹۲۰۱۴"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono text-left focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">شماره حساب یا شبا (اختیاری)</label>
                <input
                  type="text"
                  value={newPosAccount}
                  onChange={(e) => setNewPosAccount(e.target.value)}
                  placeholder="مثال: ۸۱۰-۴۰-۲۸۹۴۱۰"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono text-left focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={newPosIsDefault}
                  onChange={(e) => setNewPosIsDefault(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
                />
                <span>تنظیم به عنوان کارتخوان پیش‌فرض سیستم</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPos(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-400 hover:bg-slate-800 text-xs"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  ثبت و فعال‌سازی کارتخوان
                </button>
              </div>
            </div>
          </form>
        )}

        {/* POS Devices Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {posDevices.map((pos) => (
            <PosDeviceCard
              key={pos.id}
              device={pos}
              totalDevices={posDevices.length}
              onUpdate={updatePosDevice}
              onDelete={handleDeletePosDevice}
              onSetDefault={setDefaultPosDevice}
            />
          ))}
        </div>
      </div>
      )}

      {/* SMS Gateway & Templates Tab (Requested by user) */}
      {activeTab === 'sms' && <SmsSettingsSection />}

      {/* Shifts & Itemized Invoices Archive Tab (Requested by user) */}
      {activeTab === 'shifts' && <ShiftHistorySection />}

      {/* Database & Backup Management Mode (Requested by user) */}
      {activeTab === 'database' && <DatabaseBackupSection />}
    </div>
  );
};
