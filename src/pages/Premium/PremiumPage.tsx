import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterBar } from '../../components/movies/FilterBar';
import { MovieCard } from '../../components/movies/MovieCard';
import { PRICING_CONFIG } from '../../data/pricing';
import { useApp } from '../../hooks/useAppContext';
import type { FilterState } from '../../types';
import { getAvailableYears, searchAndFilterMovies } from '../../utils/catalog';
import { formatInr } from '../../utils/format';

export function PremiumPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { movies, demoPlan } = useApp();
  const premiumCatalogue = useMemo(
    () => movies.filter((m) => m.accessType === 'PREMIUM'),
    [movies]
  );
  const years = useMemo(() => getAvailableYears(premiumCatalogue), [premiumCatalogue]);
  const isSubscribed = demoPlan === 'monthly' || demoPlan === 'yearly';

  const [filters, setFilters] = useState<FilterState>({
    query: '',
    language: 'all',
    genre: 'all',
    year: 'all',
    accessType: 'PREMIUM',
    minRating: 0,
    sortBy: 'rating',
  });

  const results = useMemo(
    () => searchAndFilterMovies(premiumCatalogue, { ...filters, accessType: 'PREMIUM' }),
    [premiumCatalogue, filters]
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-8">
      <div className="flex flex-col gap-5 border-b border-[#1f1f1f] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#dc2626]">
            Subscription Catalogue
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Premium Movies
          </h1>
          <p className="text-sm leading-relaxed text-[#a3a3a3]">
            Flagship English, Hindi, and Assamese demo titles reserved for ad-free Premium
            subscribers. Starting from{' '}
            <span className="font-mono tabular-nums text-white">
              {formatInr(PRICING_CONFIG.monthlyPriceInr)}/month
            </span>{' '}
            (demonstration pricing).
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/pricing')}
          className="rounded-md bg-[#dc2626] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap self-start lg:self-auto"
        >
          {isSubscribed ? 'Manage Demo Plan' : 'View Subscription Plans'}
        </button>
      </div>

      {/* Subscription Status Banner */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#2c2c2c] bg-[#141414] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-white">
            {isSubscribed
              ? `Demo Preview Status: ${demoPlan === 'yearly' ? 'Yearly' : 'Monthly'} Premium Enabled`
              : 'Demo Preview Status: Free Plan (Premium titles are locked)'}
          </p>
          <p className="text-xs text-[#a3a3a3]">
            {isSubscribed
              ? 'You can preview Premium player screens without the subscription gate. Real payment authorization arrives in Stage 2/3.'
              : 'Non-subscribers see a subscription requirement screen before opening Premium movies.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/pricing')}
          className="text-xs font-medium text-[#dc2626] hover:text-red-400 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          {isSubscribed ? 'Switch Plan →' : 'Upgrade Now (Demo) →'}
        </button>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterBar
          filters={filters}
          years={years}
          hideAccessFilter
          onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onReset={() =>
            setFilters({
              query: '',
              language: 'all',
              genre: 'all',
              year: 'all',
              accessType: 'PREMIUM',
              minRating: 0,
              sortBy: 'rating',
            })
          }
        />
        <p className="text-xs text-[#a3a3a3] tabular-nums whitespace-nowrap">
          {results.length} premium demo titles
        </p>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<Lock className="h-6 w-6" aria-hidden="true" />}
          title="No premium movies match these filters"
          description="Reset your filter selections to browse all Premium titles."
          actionLabel="Reset Filters"
          onAction={() =>
            setFilters({
              query: '',
              language: 'all',
              genre: 'all',
              year: 'all',
              accessType: 'PREMIUM',
              minRating: 0,
              sortBy: 'rating',
            })
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {results.map((movie) => (
            <MovieCard key={movie.id} movie={movie} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}
