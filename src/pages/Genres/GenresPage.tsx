import { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { MovieCard } from '../../components/movies/MovieCard';
import { GENRES } from '../../data/genres';
import { LANGUAGES } from '../../data/languages';
import { useApp } from '../../hooks/useAppContext';
import type { GenreName, LanguageCode } from '../../types';
import { searchAndFilterMovies } from '../../utils/catalog';

export function GenresPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { movies } = useApp();
  const [selectedGenre, setSelectedGenre] = useState<GenreName | 'all'>('all');
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode | 'all'>('all');

  const activeGenreMeta = GENRES.find((g) => g.id === selectedGenre);

  const results = useMemo(
    () =>
      searchAndFilterMovies(movies, {
        query: '',
        language: selectedLanguage,
        genre: selectedGenre,
        year: 'all',
        accessType: 'all',
        minRating: 0,
        sortBy: 'rating',
      }),
    [movies, selectedGenre, selectedLanguage]
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#1f1f1f] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Genre Explorer
          </h1>
          <p className="max-w-2xl text-sm text-[#a3a3a3]">
            {activeGenreMeta
              ? activeGenreMeta.description
              : 'Combine any of the 12 curated genres with English, Hindi, or Assamese language filters.'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#141414] p-1 border border-[#242424] shrink-0 overflow-x-auto no-scrollbar">
          {[
            { code: 'all' as const, label: 'All Languages' },
            ...LANGUAGES.map((l) => ({ code: l.code, label: l.name })),
          ].map((lang) => {
            const active = selectedLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLanguage(lang.code)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-[#dc2626] text-white' : 'text-[#b5b5b5] hover:text-white'
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 12 Genre Selector Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => setSelectedGenre('all')}
          className={`rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer ${
            selectedGenre === 'all'
              ? 'border-[#dc2626] bg-[#dc2626]/15 text-white'
              : 'border-[#242424] bg-[#141414] text-[#d4d4d4] hover:border-[#404040]'
          }`}
        >
          <p className="font-display text-sm font-semibold">All Genres</p>
          <p className="mt-0.5 text-[11px] text-[#a3a3a3] tabular-nums">{movies.length} titles</p>
        </button>

        {GENRES.map((genre) => {
          const count = movies.filter(
            (m) =>
              m.genre.includes(genre.id) &&
              (selectedLanguage === 'all' || m.language === selectedLanguage)
          ).length;
          const active = selectedGenre === genre.id;
          return (
            <button
              key={genre.id}
              type="button"
              onClick={() => setSelectedGenre(genre.id)}
              className={`rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#dc2626] bg-[#dc2626]/15 text-white'
                  : 'border-[#242424] bg-[#141414] text-[#d4d4d4] hover:border-[#404040]'
              }`}
            >
              <p className="font-display text-sm font-semibold">{genre.label}</p>
              <p className="mt-0.5 text-[11px] text-[#a3a3a3] tabular-nums">
                {count} {count === 1 ? 'title' : 'titles'}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-[#a3a3a3]">
        <span>
          Showing {activeGenreMeta ? activeGenreMeta.label : 'all genres'}
          {selectedLanguage !== 'all' ? ` in ${selectedLanguage}` : ''}
        </span>
        <span className="tabular-nums">{results.length} matching titles</span>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" aria-hidden="true" />}
          title="No matches for this genre & language pair"
          description="Try switching the language selector to All Languages or pick another genre above."
          actionLabel="Reset Explorer"
          onAction={() => {
            setSelectedGenre('all');
            setSelectedLanguage('all');
          }}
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
