import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ConfirmModal: React.FC = () => {
  const { confirmDialog, hideConfirmDialog } = useApp();

  if (!confirmDialog) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl relative">
        <button
          onClick={hideConfirmDialog}
          className="absolute left-4 top-4 text-slate-400 hover:text-slate-200 transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <h3 className="text-base font-bold text-slate-100 mb-2">{confirmDialog.title}</h3>
        <p className="text-xs text-slate-400 leading-relaxed mb-6">{confirmDialog.message}</p>

        <div className="flex items-center justify-end gap-3">
          <button
            onClick={hideConfirmDialog}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
          >
            {confirmDialog.cancelText || 'انصراف'}
          </button>
          <button
            onClick={() => {
              confirmDialog.onConfirm();
              hideConfirmDialog();
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm ${
              confirmDialog.isDestructive
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            {confirmDialog.confirmText || 'تأیید'}
          </button>
        </div>
      </div>
    </div>
  );
};
