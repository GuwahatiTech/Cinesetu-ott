import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  Film,
  Lock,
  Play,
  Star,
  X,
} from 'lucide-react';
import { AccessBadge } from '../../components/common/AccessBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { MovieArtwork } from '../../components/common/MovieArtwork';
import { MovieRow } from '../../components/movies/MovieRow';
import { useApp } from '../../hooks/useAppContext';
import { canAccessMovie, getSimilarMovies } from '../../utils/catalog';
import { formatDuration } from '../../utils/format';

interface MovieDetailsPageProps {
  movieId: string;
  onNavigate: (path: string) => void;
}

export function MovieDetailsPage({ movieId, onNavigate }: MovieDetailsPageProps) {
  const { movies, isInMyList, toggleMyList, demoPlan } = useApp();
  const [showTrailerModal, setShowTrailerModal] = useState(false);

  const movie = useMemo(() => movies.find((m) => m.id === movieId), [movies, movieId]);
  const similarMovies = useMemo(
    () => (movie ? getSimilarMovies(movies, movie, 8) : []),
    [movies, movie]
  );

  if (!movie) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-10">
        <EmptyState
          icon={<Film className="h-6 w-6" aria-hidden="true" />}
          title="Movie not found"
          description="This title may have been removed from the Stage 1 demo catalogue."
          actionLabel="Back to Home"
          onAction={() => onNavigate('/')}
        />
      </div>
    );
  }

  const saved = isInMyList(movie.id);
  const authorized = canAccessMovie(movie, demoPlan);
  const displayTitle = movie.title.replace(/\s*\(DEMO\)\s*/i, '');

  return (
    <div className="pb-16">
      {/* Backdrop Hero */}
      <section className="relative w-full overflow-hidden border-b border-[#1f1f1f] bg-[#0b0b0b]">
        <div className="absolute inset-0">
          <MovieArtwork movie={movie} variant="backdrop" className="h-full w-full opacity-55" />
          <div className="cinema-scrim-hero absolute inset-0" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-24 pb-12 sm:px-6 lg:px-10 lg:pt-28 lg:pb-16">
          <button
            type="button"
            onClick={() => onNavigate(`/${movie.language}`)}
            className="mb-8 inline-flex items-center gap-1.5 text-xs font-medium text-[#d4d4d4] transition-colors hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to {movie.languageLabel} Cinema
          </button>

          <div className="grid gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr] md:items-end">
            {/* Poster */}
            <div className="w-[180px] sm:w-[220px] md:w-full overflow-hidden rounded-xl border border-white/15 bg-[#141414] shadow-2xl">
              <div className="aspect-[2/3]">
                <MovieArtwork movie={movie} variant="poster" className="h-full w-full" />
              </div>
            </div>

            {/* Metadata & Actions */}
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#d4d4d4]">
                <AccessBadge accessType={movie.accessType} />
                <span className="text-white font-medium">{movie.languageLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{movie.releaseYear}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatDuration(movie.duration)}</span>
                <span aria-hidden="true">·</span>
                <span>{movie.ageRating}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-white">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {movie.rating.toFixed(1)} / 10
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                {displayTitle}
              </h1>

              <p className="text-xs text-[#a3a3a3]">
                {movie.genre.join(' · ')}
                {movie.subCategories.length > 0 ? ` · ${movie.subCategories.join(' / ')}` : ''}
                {' · '}Fictional Demo Entry
              </p>

              <p className="max-w-2xl text-[15px] leading-relaxed text-[#e5e5e5]">
                {movie.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(`/watch/${movie.id}`)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#dc2626] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap"
                >
                  {authorized ? (
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  )}
                  {authorized ? 'Watch Now' : 'Watch with Premium'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowTrailerModal(true)}
                  className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-black/50 px-5 py-3 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/15 cursor-pointer whitespace-nowrap"
                >
                  Trailer
                </button>

                <button
                  type="button"
                  onClick={() => toggleMyList(movie.id)}
                  className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-black/45 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-white/15 cursor-pointer whitespace-nowrap"
                >
                  {saved ? (
                    <Check className="h-4 w-4 text-[#dc2626]" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  )}
                  {saved ? 'In My List' : 'Add to My List'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cast, Director, Technical Specifications */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid gap-8 border-b border-[#1f1f1f] pb-12 md:grid-cols-3">
          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#a3a3a3]">
              Director
            </h2>
            <p className="text-base font-medium text-white">{movie.director}</p>
          </div>
          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#a3a3a3]">
              Cast
            </h2>
            <p className="text-sm leading-relaxed text-[#e5e5e5]">{movie.cast.join(', ')}</p>
          </div>
          <div className="space-y-3 text-sm">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#a3a3a3] block mb-1">
                Audio & Subtitles
              </span>
              <p className="text-[#e5e5e5]">Audio: {movie.audioTracks.join(', ')}</p>
              <p className="text-[#a3a3a3] mt-0.5">Subtitles: {movie.subtitles.join(', ')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Similar Movies */}
      <MovieRow
        id="similar-movies"
        title="Similar Movies"
        movies={similarMovies}
        onNavigate={onNavigate}
      />

      {/* Trailer Unavailable Modal (Honest Stage 1 State) */}
      {showTrailerModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trailer-modal-title"
          onClick={() => setShowTrailerModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[#2c2c2c] bg-[#141414] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#222222] text-[#dc2626]">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="trailer-modal-title" className="font-display text-lg font-semibold text-white">
                    Trailer Unavailable
                  </h2>
                  <p className="text-xs text-[#a3a3a3]">{displayTitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTrailerModal(false)}
                aria-label="Close trailer modal"
                className="rounded p-1 text-[#a3a3a3] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#cfcfcf]">
              No licensed trailer video URL is attached to this fictional demo movie yet. Stage 1
              avoids embedding unauthorized or placeholder trailers.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowTrailerModal(false)}
                className="rounded-md border border-[#323232] px-4 py-2 text-sm text-[#e5e5e5] hover:border-white cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowTrailerModal(false);
                  onNavigate(`/watch/${movie.id}`);
                }}
                className="rounded-md bg-[#dc2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
              >
                Open Player Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
