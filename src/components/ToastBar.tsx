import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

export function ToastBar({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info;
        const iconColor =
          t.tone === 'success'
            ? 'text-[#15803D]'
            : t.tone === 'error'
            ? 'text-[#B91C1C]'
            : 'text-[#1D4ED8]';
        return (
          <div
            key={t.id}
            role="status"
            className="flex items-start gap-3 rounded-xl border border-[#E2E6DE] bg-white px-4 py-3 shadow-lg"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#14231B]">{t.title}</p>
              {t.detail && <p className="mt-0.5 text-xs text-[#56645B]">{t.detail}</p>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-[#56645B] hover:bg-[#F0F2ED] hover:text-[#14231B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
