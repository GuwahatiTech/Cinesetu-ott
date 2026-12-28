import { useEffect } from 'react';
import { Bookmark, Check, Play, Star, X } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { formatDuration } from '../../utils/format';
import { AccessBadge } from '../common/AccessBadge';
import { MovieArtwork } from '../common/MovieArtwork';

interface QuickViewModalProps {
  onNavigate: (path: string) => void;
}

export function QuickViewModal({ onNavigate }: QuickViewModalProps) {
  const { quickViewMovie, closeQuickView, isInMyList, toggleMyList } = useApp();

  useEffect(() => {
    if (!quickViewMovie) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickView();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickViewMovie, closeQuickView]);

  if (!quickViewMovie) return null;

  const saved = isInMyList(quickViewMovie.id);
  const displayTitle = quickViewMovie.title.replace(/\s*\(DEMO\)\s*/i, '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={closeQuickView}
    >
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-[#2c2c2c] bg-[#141414] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 sm:h-64 w-full">
          <MovieArtwork movie={quickViewMovie} variant="backdrop" className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/45 to-transparent" />
          <button
            type="button"
            onClick={closeQuickView}
            aria-label="Close quick view"
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-black cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="absolute bottom-4 left-5 right-5">
            <div className="mb-2 flex items-center gap-2.5 text-xs text-white/80">
              <AccessBadge accessType={quickViewMovie.accessType} />
              <span>Demo Metadata</span>
            </div>
            <h2
              id="quick-view-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
            >
              {displayTitle}
            </h2>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#b5b5b5]">
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-white">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {quickViewMovie.rating.toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{quickViewMovie.releaseYear}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatDuration(quickViewMovie.duration)}</span>
            <span aria-hidden="true">·</span>
            <span>{quickViewMovie.languageLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{quickViewMovie.ageRating}</span>
          </div>

          <p className="text-sm leading-relaxed text-[#d4d4d4]">{quickViewMovie.description}</p>

          <div className="grid gap-3 border-t border-[#242424] pt-4 text-xs sm:grid-cols-2">
            <div>
              <span className="text-[#8a8a8a]">Director: </span>
              <span className="text-[#e5e5e5]">{quickViewMovie.director}</span>
            </div>
            <div>
              <span className="text-[#8a8a8a]">Genres: </span>
              <span className="text-[#e5e5e5]">{quickViewMovie.genre.join(', ')}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[#8a8a8a]">Cast: </span>
              <span className="text-[#e5e5e5]">{quickViewMovie.cast.join(', ')}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                const targetId = quickViewMovie.id;
                closeQuickView();
                onNavigate(`/watch/${targetId}`);
              }}
              className="inline-flex items-center gap-2 rounded-md bg-[#dc2626] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Watch Now
            </button>
            <button
              type="button"
              onClick={() => {
                const targetId = quickViewMovie.id;
                closeQuickView();
                onNavigate(`/movie/${targetId}`);
              }}
              className="inline-flex items-center gap-2 rounded-md border border-[#323232] bg-[#202020] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2a2a2a] cursor-pointer whitespace-nowrap"
            >
              More Details
            </button>
            <button
              type="button"
              onClick={() => toggleMyList(quickViewMovie.id)}
              className="inline-flex items-center gap-2 rounded-md border border-[#323232] px-4 py-2.5 text-sm font-medium text-[#e5e5e5] transition-colors hover:border-white hover:text-white cursor-pointer whitespace-nowrap"
            >
              {saved ? (
                <Check className="h-4 w-4 text-[#dc2626]" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
              {saved ? 'In My List' : 'My List'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
