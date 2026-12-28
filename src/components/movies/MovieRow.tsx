import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Movie, WatchHistoryItem } from '../../types';
import { MovieCard } from './MovieCard';

interface MovieRowProps {
  id: string;
  title: string;
  movies: Movie[];
  onNavigate: (path: string) => void;
  ctaRoute?: string;
  ctaLabel?: string;
  watchHistoryMap?: Map<string, WatchHistoryItem>;
}

export function MovieRow({
  id,
  title,
  movies,
  onNavigate,
  ctaRoute,
  ctaLabel,
  watchHistoryMap,
}: MovieRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (movies.length === 0) return null;

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
    >
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2
          id={`${id}-heading`}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-white"
        >
          {title}
        </h2>
        <div className="flex items-center gap-3 shrink-0">
          {ctaRoute && ctaLabel && (
            <button
              type="button"
              onClick={() => onNavigate(ctaRoute)}
              className="text-xs font-medium text-[#a3a3a3] transition-colors hover:text-white cursor-pointer whitespace-nowrap"
            >
              {ctaLabel} →
            </button>
          )}
          <div className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label={`Scroll ${title} left`}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#282828] bg-[#141414] text-[#d4d4d4] transition-colors hover:border-[#404040] hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label={`Scroll ${title} right`}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#282828] bg-[#141414] text-[#d4d4d4] transition-colors hover:border-[#404040] hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex gap-4 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory"
      >
        {movies.map((movie) => {
          const hist = watchHistoryMap?.get(movie.id);
          const pct = hist && hist.durationSeconds > 0
            ? (hist.progressSeconds / hist.durationSeconds) * 100
            : undefined;
          return (
            <MovieCard
              key={`${id}-${movie.id}`}
              movie={movie}
              onNavigate={onNavigate}
              progressPercent={pct}
              className="w-[162px] sm:w-[185px] md:w-[200px] lg:w-[210px] shrink-0 snap-start"
            />
          );
        })}
      </div>
    </section>
  );
}
