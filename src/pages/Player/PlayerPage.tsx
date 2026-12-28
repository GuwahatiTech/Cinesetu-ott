import { useMemo, useState } from 'react';
import { ArrowLeft, Film, Lock, Tv } from 'lucide-react';
import { AccessBadge } from '../../components/common/AccessBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { MovieRow } from '../../components/movies/MovieRow';
import { VideoPlayer } from '../../components/player/VideoPlayer';
import { PRICING_CONFIG } from '../../data/pricing';
import { useApp } from '../../hooks/useAppContext';
import { canAccessMovie, getSimilarMovies } from '../../utils/catalog';
import { formatDuration, formatInr } from '../../utils/format';

interface PlayerPageProps {
  movieId: string;
  onNavigate: (path: string) => void;
}

export function PlayerPage({ movieId, onNavigate }: PlayerPageProps) {
  const { movies, demoPlan, watchHistory, recordWatchProgress, adSlots } = useApp();
  const [adGateAcknowledged, setAdGateAcknowledged] = useState(false);

  const movie = useMemo(() => movies.find((m) => m.id === movieId), [movies, movieId]);
  const similarMovies = useMemo(
    () => (movie ? getSimilarMovies(movies, movie, 6) : []),
    [movies, movie]
  );

  const preRollSlot = adSlots.find((s) => s.placement === 'pre-roll');
  const existingHistory = watchHistory.find((h) => h.movieId === movieId);

  if (!movie) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-6 lg:px-10">
        <EmptyState
          icon={<Film className="h-6 w-6" aria-hidden="true" />}
          title="Video entry not found"
          description="We could not locate this movie in the Stage 1 demo catalogue."
          actionLabel="Browse Movies"
          onAction={() => onNavigate('/movies')}
        />
      </div>
    );
  }

  const authorized = canAccessMovie(movie, demoPlan);
  const needsAdPlaceholder =
    movie.accessType === 'FREE' && Boolean(preRollSlot?.enabled) && !adGateAcknowledged;
  const displayTitle = movie.title.replace(/\s*\(DEMO\)\s*/i, '');

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-10">
      {/* Top Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate(`/movie/${movie.id}`)}
          className="inline-flex items-center gap-1.5 text-sm text-[#cfcfcf] transition-colors hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Details
        </button>

        <div className="flex items-center gap-2.5 text-xs text-[#a3a3a3]">
          <AccessBadge accessType={movie.accessType} />
          <span>{movie.languageLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatDuration(movie.duration)}</span>
          <span aria-hidden="true">·</span>
          <span>DEMO Entry</span>
        </div>
      </div>

      {/* Main Player / Authorization Gate / Pre-Roll Placeholder */}
      <div className="mx-auto max-w-[1040px] space-y-8">
        {!authorized ? (
          <section className="rounded-xl border border-[#dc2626]/40 bg-[#141414] px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#dc2626]/15 text-[#dc2626]">
              <Lock className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Premium Subscription Required
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#cfcfcf]">
              <span className="font-medium text-white">{displayTitle}</span> is part of CineSetu’s
              Premium catalogue. Upgrade from{' '}
              <span className="font-mono tabular-nums text-white">
                {formatInr(PRICING_CONFIG.monthlyPriceInr)}/month
              </span>{' '}
              (demonstration plan preview) to unlock Premium player authorization.
            </p>
            <p className="mt-2 text-xs text-[#a3a3a3]">
              No real payment is processed in Stage 1.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/pricing')}
                className="rounded-md bg-[#dc2626] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] cursor-pointer"
              >
                View Subscription Plans
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/free')}
                className="rounded-md border border-[#323232] bg-[#1e1e1e] px-5 py-3 text-sm font-medium text-white hover:border-white cursor-pointer"
              >
                Browse Free Movies
              </button>
            </div>
          </section>
        ) : needsAdPlaceholder ? (
          <section className="rounded-xl border border-[#2c2c2c] bg-[#141414] px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#202020] text-[#e5e5e5]">
              <Tv className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#a3a3a3]">
              Configurable Advertising Placeholder
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
              Free Ad-Supported Pre-Roll Slot
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#cfcfcf]">
              Before <span className="font-medium text-white">{displayTitle}</span> begins, CineSetu
              reserves this space for a licensed pre-roll advertisement (configured skip timer:{' '}
              <span className="font-mono tabular-nums">{preRollSlot?.skipAfterSeconds ?? 5}s</span>).
              Advertising partners are not connected in Stage 1, so no fake ads are displayed.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setAdGateAcknowledged(true)}
                className="rounded-md bg-[#dc2626] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] cursor-pointer"
              >
                Continue to Player
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/pricing')}
                className="rounded-md border border-[#323232] bg-[#1e1e1e] px-5 py-3 text-sm font-medium text-white hover:border-white cursor-pointer"
              >
                Go Ad-Free with Premium
              </button>
            </div>
          </section>
        ) : (
          <VideoPlayer
            movie={movie}
            resumeSeconds={existingHistory?.progressSeconds ?? 0}
            onProgress={(current, total) => recordWatchProgress(movie.id, current, total)}
          />
        )}

        {/* Title Context Below Player */}
        <div className="space-y-2 border-b border-[#1f1f1f] pb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">{displayTitle}</h2>
          <p className="max-w-3xl text-sm leading-relaxed text-[#b5b5b5]">{movie.description}</p>
          <p className="text-xs text-[#8a8a8a]">
            Director: {movie.director} · Cast: {movie.cast.join(', ')}
          </p>
        </div>
      </div>

      <MovieRow
        id="up-next"
        title="More Like This"
        movies={similarMovies}
        onNavigate={onNavigate}
      />
    </div>
  );
}
