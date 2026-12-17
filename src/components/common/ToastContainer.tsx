import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = usePharmacy();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: (
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5 animate-mp-check-pop" />
          ),
          error: <XCircle className="h-4 w-4 text-[#EF4444] shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />,
          info: <Info className="h-4 w-4 text-[#14B8A6] shrink-0 mt-0.5" />,
        };

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] p-3.5 shadow-lg transition-all duration-200 animate-mp-toast-in"
          >
            {iconMap[toast.type]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#10243A] dark:text-slate-100">
                {toast.title}
              </p>
              {toast.message && (
                <p className="mt-0.5 text-xs text-[#8291A5] dark:text-slate-400">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 text-[#8291A5] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#243447] dark:hover:text-white transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
