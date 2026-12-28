import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';

export function Toast() {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning'
        ? AlertTriangle
        : Info;
  const accent =
    toast.tone === 'success'
      ? 'text-emerald-400'
      : toast.tone === 'warning'
        ? 'text-amber-400'
        : 'text-[#e5e5e5]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex max-w-sm items-center gap-3 rounded-lg border border-[#323232] bg-[#171717] px-4 py-3 text-sm text-white shadow-2xl"
    >
      <Icon className={`h-4 w-4 shrink-0 ${accent}`} aria-hidden="true" />
      <span className="leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="ml-1 rounded p-1 text-[#a3a3a3] transition-colors hover:text-white cursor-pointer"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
