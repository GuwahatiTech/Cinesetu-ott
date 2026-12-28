import { Bookmark, Check, Eye, Star } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import type { Movie } from '../../types';
import { AccessBadge } from '../common/AccessBadge';
import { MovieArtwork } from '../common/MovieArtwork';

interface MovieCardProps {
  movie: Movie;
  onNavigate: (path: string) => void;
  progressPercent?: number;
  className?: string;
}

export function MovieCard({
  movie,
  onNavigate,
  progressPercent,
  className = '',
}: MovieCardProps) {
  const { isInMyList, toggleMyList, openQuickView } = useApp();
  const saved = isInMyList(movie.id);
  const displayTitle = movie.title.replace(/\s*\(DEMO\)\s*/i, '');

  return (
    <article
      className={`group relative flex flex-col rounded-lg bg-[#141414] border border-transparent hover:border-[#323232] transition-colors ${className}`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-t-lg bg-[#171717]">
        <button
          type="button"
          onClick={() => onNavigate(`/movie/${movie.id}`)}
          aria-label={`View details for ${displayTitle}`}
          className="block h-full w-full text-left cursor-pointer"
        >
          <MovieArtwork
            movie={movie}
            variant="poster"
            className="h-full w-full transition-transform duration-200 ease-out group-hover:scale-[1.04]"
          />
        </button>

        {/* Top Access Tag */}
        <div className="pointer-events-none absolute top-2.5 left-2.5">
          <AccessBadge accessType={movie.accessType} />
        </div>

        {/* Hover / Focus Quick Actions */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => toggleMyList(movie.id)}
            aria-label={saved ? `Remove ${displayTitle} from My List` : `Add ${displayTitle} to My List`}
            className={`flex h-8 w-8 items-center justify-center rounded-md border backdrop-blur-sm transition-colors cursor-pointer ${
              saved
                ? 'border-[#dc2626] bg-[#dc2626] text-white'
                : 'border-white/20 bg-black/75 text-white hover:bg-white hover:text-black'
            }`}
          >
            {saved ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => openQuickView(movie)}
            aria-label={`Quick view ${displayTitle}`}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/20 bg-black/75 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black cursor-pointer"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Optional Resume Watch Progress Bar */}
        {typeof progressPercent === 'number' && progressPercent > 0 && (
          <div
            className="absolute bottom-0 left-0 right-0 h-1 bg-white/20"
            aria-label={`${Math.round(progressPercent)}% watched`}
          >
            <div
              className="h-full bg-[#dc2626]"
              style={{ width: `${Math.min(100, Math.max(4, progressPercent))}%` }}
            />
          </div>
        )}
      </div>

      {/* Unboxed Clean Card Metadata */}
      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
        <button
          type="button"
          onClick={() => onNavigate(`/movie/${movie.id}`)}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-[14.5px] font-semibold leading-snug text-white line-clamp-1 group-hover:text-[#dc2626] transition-colors">
            {displayTitle}
          </h3>
        </button>
        <div className="flex items-center justify-between gap-2 text-[12px] text-[#a3a3a3]">
          <span className="truncate">
            <span className="tabular-nums">{movie.releaseYear}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{movie.languageLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 font-mono text-[11.5px] tabular-nums text-[#e5e5e5]">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
            {movie.rating.toFixed(1)}
          </span>
        </div>
      </div>
    </article>
  );
}
