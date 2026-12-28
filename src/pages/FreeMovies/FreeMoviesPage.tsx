import { useMemo, useState } from 'react';
import { MonitorPlay } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterBar } from '../../components/movies/FilterBar';
import { MovieCard } from '../../components/movies/MovieCard';
import { useApp } from '../../hooks/useAppContext';
import type { FilterState } from '../../types';
import { getAvailableYears, searchAndFilterMovies } from '../../utils/catalog';

export function FreeMoviesPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { movies } = useApp();
  const freeCatalogue = useMemo(() => movies.filter((m) => m.accessType === 'FREE'), [movies]);
  const years = useMemo(() => getAvailableYears(freeCatalogue), [freeCatalogue]);

  const [filters, setFilters] = useState<FilterState>({
    query: '',
    language: 'all',
    genre: 'all',
    year: 'all',
    accessType: 'FREE',
    minRating: 0,
    sortBy: 'trending',
  });

  const results = useMemo(
    () => searchAndFilterMovies(freeCatalogue, { ...filters, accessType: 'FREE' }),
    [freeCatalogue, filters]
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-8">
      <div className="flex flex-col gap-5 border-b border-[#1f1f1f] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#a3a3a3]">
            Ad-Supported Hybrid Access
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Free Movies
          </h1>
          <p className="text-sm leading-relaxed text-[#a3a3a3]">
            Accessible without a paid subscription. Playback opens a configurable pre-roll
            advertising placeholder interface before video loading—no fake ads are displayed in
            Stage 1.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/pricing')}
          className="rounded-md border border-[#323232] bg-[#171717] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-white cursor-pointer whitespace-nowrap self-start lg:self-auto"
        >
          Want ad-free Premium? View plans
        </button>
      </div>

      {/* Configurable Advertising Notice */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#282828] bg-[#131313] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-white">Configurable Advertising Slot Interface</p>
          <p className="text-xs text-[#a3a3a3]">
            Ad network integration is planned for Stage 2/3. Configure placeholder slot rules inside
            the Admin Dashboard.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/admin')}
          className="text-xs font-medium text-[#dc2626] hover:text-red-400 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          Open Ad Settings →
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
              accessType: 'FREE',
              minRating: 0,
              sortBy: 'trending',
            })
          }
        />
        <p className="text-xs text-[#a3a3a3] tabular-nums whitespace-nowrap">
          {results.length} free demo titles
        </p>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<MonitorPlay className="h-6 w-6" aria-hidden="true" />}
          title="No free movies match these filters"
          description="Clear the filters to browse every ad-supported demo title."
          actionLabel="Reset Filters"
          onAction={() =>
            setFilters({
              query: '',
              language: 'all',
              genre: 'all',
              year: 'all',
              accessType: 'FREE',
              minRating: 0,
              sortBy: 'trending',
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
