import { AlertTriangle, RefreshCw } from 'lucide-react';

interface CatalogueErrorBannerProps {
  message: string;
  loading?: boolean;
  fullPage?: boolean;
  onRetry: () => void;
}

/**
 * Shown on storefront routes when Supabase is configured but the live
 * catalogue cannot be loaded. Ensures demo movies are never silently
 * presented as live production records.
 */
export function CatalogueErrorBanner({
  message,
  loading = false,
  fullPage = false,
  onRetry,
}: CatalogueErrorBannerProps) {
  if (fullPage) {
    return (
      <section
        role="alert"
        aria-live="assertive"
        className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 pt-28 pb-16 text-center"
      >
        <div className="w-full rounded-xl border border-red-500/35 bg-[#141414] p-7 sm:p-9 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-950/50 text-red-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Live catalogue unavailable
          </h1>
          <p className="text-sm leading-relaxed text-[#d4d4d4]">
            CineSetu is configured to load movies from Supabase, but the catalogue request failed.
            Demo movies are not shown in place of live records.
          </p>
          <p className="rounded-md border border-[#2a2a2a] bg-[#0c0c0c] px-3 py-2 text-xs text-red-200">
            {message}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-md bg-[#dc2626] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {loading ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="mx-auto max-w-[1440px] px-4 pt-20 sm:px-6 lg:px-10"
    >
      <div className="flex flex-col gap-3 rounded-lg border border-red-500/35 bg-red-950/25 px-4 py-3 text-xs text-red-100 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold text-white">Live catalogue connection error</p>
            <p className="text-red-100/90">{message}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-400/50 bg-[#1a0d0d] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-900/50 disabled:opacity-60 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {loading ? 'Retrying…' : 'Retry'}
        </button>
      </div>
    </div>
  );
}
