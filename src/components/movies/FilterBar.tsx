import { RotateCcw } from 'lucide-react';
import { GENRES } from '../../data/genres';
import { LANGUAGES } from '../../data/languages';
import type { AccessType, FilterState, GenreName, LanguageCode } from '../../types';

interface FilterBarProps {
  filters: FilterState;
  years: number[];
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  hideLanguageFilter?: boolean;
  hideAccessFilter?: boolean;
}

export function FilterBar({
  filters,
  years,
  onChange,
  onReset,
  hideLanguageFilter = false,
  hideAccessFilter = false,
}: FilterBarProps) {
  const selectClass =
    'h-10 rounded-md border border-[#2c2c2c] bg-[#141414] pl-3 pr-7 text-sm text-[#e5e5e5] focus:border-[#dc2626] focus:outline-none cursor-pointer';

  const hasActiveFilters =
    (!hideLanguageFilter && filters.language !== 'all') ||
    filters.genre !== 'all' ||
    filters.year !== 'all' ||
    (!hideAccessFilter && filters.accessType !== 'all') ||
    filters.minRating > 0 ||
    filters.query.trim() !== '';

  return (
    <div className="flex flex-wrap items-center gap-3">
      {!hideLanguageFilter && (
        <label className="sr-only" htmlFor="filter-language">
          Filter by language
        </label>
      )}
      {!hideLanguageFilter && (
        <select
          id="filter-language"
          value={filters.language}
          onChange={(e) => onChange({ language: e.target.value as LanguageCode | 'all' })}
          className={selectClass}
        >
          <option value="all">All Languages</option>
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name}
            </option>
          ))}
        </select>
      )}

      <label className="sr-only" htmlFor="filter-genre">
        Filter by genre
      </label>
      <select
        id="filter-genre"
        value={filters.genre}
        onChange={(e) => onChange({ genre: e.target.value as GenreName | 'all' })}
        className={selectClass}
      >
        <option value="all">All Genres</option>
        {GENRES.map((g) => (
          <option key={g.id} value={g.id}>
            {g.label}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor="filter-year">
        Filter by release year
      </label>
      <select
        id="filter-year"
        value={filters.year === 'all' ? 'all' : String(filters.year)}
        onChange={(e) =>
          onChange({ year: e.target.value === 'all' ? 'all' : Number(e.target.value) })
        }
        className={selectClass}
      >
        <option value="all">All Years</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>

      {!hideAccessFilter && (
        <>
          <label className="sr-only" htmlFor="filter-access">
            Filter by access type
          </label>
          <select
            id="filter-access"
            value={filters.accessType}
            onChange={(e) => onChange({ accessType: e.target.value as AccessType | 'all' })}
            className={selectClass}
          >
            <option value="all">Free & Premium</option>
            <option value="FREE">Free Only</option>
            <option value="PREMIUM">Premium Only</option>
          </select>
        </>
      )}

      <label className="sr-only" htmlFor="filter-rating">
        Filter by minimum rating
      </label>
      <select
        id="filter-rating"
        value={String(filters.minRating)}
        onChange={(e) => onChange({ minRating: Number(e.target.value) })}
        className={selectClass}
      >
        <option value="0">Any Rating</option>
        <option value="7.5">7.5+ Rated</option>
        <option value="8">8.0+ Rated</option>
        <option value="8.5">8.5+ Rated</option>
      </select>

      <label className="sr-only" htmlFor="filter-sort">
        Sort movies
      </label>
      <select
        id="filter-sort"
        value={filters.sortBy}
        onChange={(e) =>
          onChange({ sortBy: e.target.value as FilterState['sortBy'] })
        }
        className={selectClass}
      >
        <option value="trending">Sort: Trending</option>
        <option value="newest">Sort: Newest</option>
        <option value="rating">Sort: Highest Rated</option>
        <option value="title">Sort: A–Z</option>
      </select>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#2c2c2c] px-3 text-xs font-medium text-[#d4d4d4] transition-colors hover:border-white hover:text-white cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      )}
    </div>
  );
}
