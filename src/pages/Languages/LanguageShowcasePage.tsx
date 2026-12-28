import { useMemo, useState } from 'react';
import { Film } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterBar } from '../../components/movies/FilterBar';
import { MovieCard } from '../../components/movies/MovieCard';
import { LANGUAGE_MAP } from '../../data/languages';
import { useApp } from '../../hooks/useAppContext';
import type { FilterState, LanguageCode, MovieSubCategory } from '../../types';
import { filterByLanguage, getAvailableYears, searchAndFilterMovies } from '../../utils/catalog';

interface LanguageShowcasePageProps {
  language: LanguageCode;
  onNavigate: (path: string) => void;
}

export function LanguageShowcasePage({ language, onNavigate }: LanguageShowcasePageProps) {
  const { movies } = useApp();
  const info = LANGUAGE_MAP[language];

  const [selectedSub, setSelectedSub] = useState<string>('All');
  const [filters, setFilters] = useState<FilterState>({
    query: '',
    language,
    genre: 'all',
    year: 'all',
    accessType: 'all',
    minRating: 0,
    sortBy: 'trending',
  });

  // Strictly isolate catalogue to this single language
  const languageMovies = useMemo(
    () =>
      filterByLanguage(
        movies,
        language,
        selectedSub === 'All' ? 'All' : (selectedSub as MovieSubCategory)
      ),
    [movies, language, selectedSub]
  );

  const years = useMemo(
    () => getAvailableYears(filterByLanguage(movies, language)),
    [movies, language]
  );

  const filteredMovies = useMemo(
    () => searchAndFilterMovies(languageMovies, { ...filters, language }),
    [languageMovies, filters, language]
  );

  const resetAll = () => {
    setSelectedSub('All');
    setFilters({
      query: '',
      language,
      genre: 'all',
      year: 'all',
      accessType: 'all',
      minRating: 0,
      sortBy: 'trending',
    });
  };

  return (
    <div className="pb-16">
      {/* Language Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#1f1f1f] bg-[#0e0e0e]">
        <div className="absolute inset-0">
          <img
            src={info.heroImage}
            alt={info.headline}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090909] via-[#090909]/85 to-[#090909]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-transparent to-[#090909]/50" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-28 pb-12 sm:px-6 lg:px-10 lg:pt-32 lg:pb-14">
          <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#dc2626]">
            {info.nativeLabel}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
            {info.headline}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#d4d4d4]">
            {info.description}
          </p>

          {/* Language-specific subcategory filter buttons */}
          <div
            className="mt-7 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label={`${info.name} cinema categories`}
          >
            {['All', ...info.subCategories].map((sub) => {
              const active = selectedSub === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSub(sub)}
                  className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#dc2626] text-white'
                      : 'border border-[#303030] bg-[#141414]/90 text-[#d4d4d4] hover:border-white/50 hover:text-white'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-10 space-y-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <FilterBar
            filters={filters}
            years={years}
            hideLanguageFilter
            onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            onReset={resetAll}
          />
          <p className="text-xs text-[#a3a3a3] tabular-nums whitespace-nowrap">
            {filteredMovies.length} {info.name} demo {filteredMovies.length === 1 ? 'title' : 'titles'} (isolated catalogue)
          </p>
        </div>

        {filteredMovies.length === 0 ? (
          <EmptyState
            icon={<Film className="h-6 w-6" aria-hidden="true" />}
            title={`No ${info.name} movies match`}
            description="Reset the category or filter selections to view the full isolated language catalogue."
            actionLabel="Show All in Language"
            onAction={resetAll}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
