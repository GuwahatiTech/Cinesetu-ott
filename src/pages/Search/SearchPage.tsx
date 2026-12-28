import { useMemo, useState } from 'react';
import { Search, SearchX, X } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterBar } from '../../components/movies/FilterBar';
import { MovieCard } from '../../components/movies/MovieCard';
import { useApp } from '../../hooks/useAppContext';
import type { FilterState } from '../../types';
import { getAvailableYears, searchAndFilterMovies } from '../../utils/catalog';

interface SearchPageProps {
  initialQuery?: string;
  onNavigate: (path: string) => void;
}

export function SearchPage({ initialQuery = '', onNavigate }: SearchPageProps) {
  const { movies } = useApp();
  const [filters, setFilters] = useState<FilterState>({
    query: initialQuery,
    language: 'all',
    genre: 'all',
    year: 'all',
    accessType: 'all',
    minRating: 0,
    sortBy: 'trending',
  });

  const years = useMemo(() => getAvailableYears(movies), [movies]);
  const results = useMemo(() => searchAndFilterMovies(movies, filters), [movies, filters]);

  const resetAll = () =>
    setFilters({
      query: '',
      language: 'all',
      genre: 'all',
      year: 'all',
      accessType: 'all',
      minRating: 0,
      sortBy: 'trending',
    });

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-8">
      <div className="space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Search Catalogue
        </h1>
        <p className="text-sm text-[#a3a3a3]">
          Search across movie titles, actors, directors, and genres.
        </p>

        {/* Search Input */}
        <div className="relative max-w-2xl">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a3a3a3]"
            aria-hidden="true"
          />
          <label htmlFor="catalog-search-input" className="sr-only">
            Search movies by title, actor, director, or genre
          </label>
          <input
            id="catalog-search-input"
            type="search"
            value={filters.query}
            onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
            placeholder="Try 'Luit', 'Thriller', 'Pallabi Mahanta', or 'Mumbai'..."
            className="h-12 w-full rounded-lg border border-[#2e2e2e] bg-[#141414] pl-12 pr-10 text-sm text-white placeholder:text-[#737373] focus:border-[#dc2626] focus:outline-none"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
              aria-label="Clear search query"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#a3a3a3] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 border-b border-[#1f1f1f] pb-6 lg:flex-row lg:items-center lg:justify-between">
        <FilterBar
          filters={filters}
          years={years}
          onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onReset={resetAll}
        />
        <p className="text-xs text-[#a3a3a3] tabular-nums whitespace-nowrap">
          {results.length} {results.length === 1 ? 'result' : 'results'}
        </p>
      </div>

      {/* Results or No-Results Screen */}
      {results.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
          title="No matching movies found"
          description={
            filters.query
              ? `We couldn't find any title, actor, director, or genre matching "${filters.query}" with the selected filters.`
              : 'No movies match the current filter combination.'
          }
          actionLabel="Clear Search & Filters"
          onAction={resetAll}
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
