import { useMemo, useState } from 'react';
import { Film } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterBar } from '../../components/movies/FilterBar';
import { MovieCard } from '../../components/movies/MovieCard';
import { useApp } from '../../hooks/useAppContext';
import type { FilterState } from '../../types';
import { getAvailableYears, searchAndFilterMovies } from '../../utils/catalog';

const DEFAULT_FILTERS: FilterState = {
  query: '',
  language: 'all',
  genre: 'all',
  year: 'all',
  accessType: 'all',
  minRating: 0,
  sortBy: 'trending',
};

export function MoviesPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { movies, catalogSource, catalogLoading } = useApp();
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const years = useMemo(() => getAvailableYears(movies), [movies]);
  const results = useMemo(() => searchAndFilterMovies(movies, filters), [movies, filters]);

  const subtitle =
    catalogSource === 'supabase'
      ? 'Browse the live CineSetu catalogue across English, Hindi, and Assamese cinema. Use combined filters to narrow by genre, year, access tier, or rating.'
      : catalogSource === 'unavailable'
        ? 'The live Supabase catalogue could not be loaded. Demo titles are not shown in place of live records.'
        : 'Browse the complete CineSetu Stage 1 demonstration catalogue across English, Hindi, and Assamese cinema. Use combined filters to narrow by genre, year, access tier, or rating.';

  const countLabel =
    catalogSource === 'supabase'
      ? `Showing ${results.length} of ${movies.length} live titles`
      : catalogSource === 'unavailable'
        ? 'Live catalogue unavailable'
        : `Showing ${results.length} of ${movies.length} demo titles`;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-8">
      <div className="space-y-2 border-b border-[#1f1f1f] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          All Movies
        </h1>
        <p className="max-w-2xl text-sm text-[#a3a3a3]">{subtitle}</p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterBar
          filters={filters}
          years={years}
          onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onReset={() => setFilters(DEFAULT_FILTERS)}
        />
        <p className="text-xs text-[#a3a3a3] tabular-nums whitespace-nowrap">
          {catalogLoading && movies.length === 0 ? 'Loading live titles…' : countLabel}
        </p>
      </div>

      {catalogLoading && movies.length === 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="aspect-[2/3] animate-pulse rounded-lg bg-[#161616]" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          icon={<Film className="h-6 w-6" aria-hidden="true" />}
          title="No movies match these filters"
          description="Try broadening your genre, release year, or rating threshold to view more titles."
          actionLabel="Reset Filters"
          onAction={() => setFilters(DEFAULT_FILTERS)}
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
