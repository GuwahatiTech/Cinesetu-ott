import { useMemo, useState } from 'react';
import { Bookmark, Check, Info, Play, Star } from 'lucide-react';
import { resolveDemoArtwork } from '../../assets/demoArtwork';
import { AccessBadge } from '../../components/common/AccessBadge';
import { MovieArtwork } from '../../components/common/MovieArtwork';
import { MovieRow } from '../../components/movies/MovieRow';
import { useApp } from '../../hooks/useAppContext';
import { buildHomepageRows } from '../../utils/catalog';
import { formatDuration } from '../../utils/format';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { movies, watchHistory, isInMyList, toggleMyList, catalogLoading, catalogSource } = useApp();

  const featuredMovies = useMemo(() => {
    const featured = movies.filter((m) =>
      m.isFeatured && Boolean(resolveDemoArtwork(m.id, 'backdrop', m.backdrop, m.isDemoContent))
    );
    return featured.length > 0 ? featured : movies.slice(0, 4);
  }, [movies]);

  const [heroIndex, setHeroIndex] = useState(0);
  const activeHero = featuredMovies[heroIndex % featuredMovies.length];

  const rows = useMemo(
    () => buildHomepageRows(movies, watchHistory),
    [movies, watchHistory]
  );

  const watchHistoryMap = useMemo(() => {
    const map = new Map<string, (typeof watchHistory)[number]>();
    for (const item of watchHistory) {
      map.set(item.movieId, item);
    }
    return map;
  }, [watchHistory]);

  const heroSaved = activeHero ? isInMyList(activeHero.id) : false;
  const heroTitle = activeHero ? activeHero.title.replace(/\s*\(DEMO\)\s*/i, '') : '';

  if (catalogLoading && movies.length === 0) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-[1440px] flex-col justify-center gap-4 px-4 pt-28 pb-16 sm:px-6 lg:px-10">
        <div className="h-6 w-48 animate-pulse rounded bg-[#1d1d1d]" />
        <div className="h-12 w-full max-w-xl animate-pulse rounded bg-[#1d1d1d]" />
        <div className="h-4 w-full max-w-lg animate-pulse rounded bg-[#181818]" />
        <p className="pt-2 text-xs text-[#a3a3a3]">Loading live catalogue…</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-12">
      {/* Cinematic Full-Width Hero */}
      {activeHero && (
        <section
          aria-label="Featured film"
          className="relative min-h-[76vh] lg:min-h-[82vh] w-full overflow-hidden bg-[#090909] flex items-end"
        >
          <div className="absolute inset-0">
            <MovieArtwork movie={activeHero} variant="backdrop" className="h-full w-full" />
            <div className="cinema-scrim-hero absolute inset-0" aria-hidden="true" />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pb-12 pt-28 sm:px-6 lg:px-10 lg:pb-16">
            <div className="max-w-2xl space-y-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#d4d4d4]">
                <AccessBadge accessType={activeHero.accessType} />
                <span className="font-medium text-white">{activeHero.languageLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{activeHero.releaseYear}</span>
                <span aria-hidden="true">·</span>
                <span>{activeHero.genre.slice(0, 2).join(' / ')}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-white">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {activeHero.rating.toFixed(1)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatDuration(activeHero.duration)}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.05]">
                {heroTitle}
              </h1>

              <p className="max-w-xl text-[15px] sm:text-base leading-relaxed text-[#d4d4d4]">
                {activeHero.description}
              </p>

              <p className="text-xs text-[#a3a3a3]">
                {catalogSource === 'supabase' && !activeHero.isDemoContent
                  ? 'Stories Without Borders · Live CineSetu catalogue'
                  : 'Stories Without Borders · Fictional demo catalogue entry'}
              </p>

              <div className="flex items-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate(`/watch/${activeHero.id}`)}
                  className="inline-flex h-[46px] items-center justify-center gap-2 rounded-md bg-[#dc2626] px-4 sm:px-6 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Watch Now
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(`/movie/${activeHero.id}`)}
                  className="inline-flex h-[46px] items-center justify-center gap-2 rounded-md border border-white/25 bg-black/55 px-4 sm:px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Info className="h-4 w-4" aria-hidden="true" />
                  More Details
                </button>
                <button
                  type="button"
                  onClick={() => toggleMyList(activeHero.id)}
                  aria-label={heroSaved ? `Remove ${heroTitle} from My List` : `Add ${heroTitle} to My List`}
                  className="inline-flex h-[46px] w-[46px] sm:w-auto items-center justify-center gap-2 rounded-md border border-white/20 bg-black/45 sm:px-4 text-sm font-medium text-white transition-colors hover:bg-white/15 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {heroSaved ? (
                    <Check className="h-4 w-4 text-[#dc2626]" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{heroSaved ? 'Saved' : 'My List'}</span>
                </button>
              </div>
            </div>

            {/* Hero Showcase Switcher */}
            {featuredMovies.length > 1 && (
              <div
                className="mt-10 flex items-center gap-2.5 overflow-x-auto no-scrollbar"
                role="tablist"
                aria-label="Featured spotlight titles"
              >
                {featuredMovies.map((item, idx) => {
                  const selected = idx === heroIndex % featuredMovies.length;
                  const shortTitle = item.title.replace(/\s*\(DEMO\)\s*/i, '');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setHeroIndex(idx)}
                      className={`group flex items-center gap-2.5 border-t-2 pt-2.5 pr-5 text-left transition-colors cursor-pointer shrink-0 ${
                        selected
                          ? 'border-[#dc2626] text-white'
                          : 'border-white/20 text-[#a3a3a3] hover:border-white/50 hover:text-white'
                      }`}
                    >
                      <span className="font-mono text-[11px] tabular-nums opacity-70">
                        0{idx + 1}
                      </span>
                      <span className="text-xs font-medium whitespace-nowrap">
                        {shortTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Quick Language Access Strip */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-3 sm:grid-cols-3 border-y border-[#1f1f1f] py-5">
          {[
            {
              label: 'English Cinema',
              meta: 'Hollywood · British · International',
              route: '/english',
            },
            {
              label: 'Hindi Cinema',
              meta: 'Bollywood · Independent · Classics',
              route: '/hindi',
            },
            {
              label: 'Assamese Cinema',
              meta: 'Northeast Spotlight · Classics · Award-Winning',
              route: '/assamese',
            },
          ].map((hub) => (
            <button
              key={hub.route}
              type="button"
              onClick={() => onNavigate(hub.route)}
              className="group flex items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#141414] cursor-pointer"
            >
              <div>
                <p className="font-display text-base font-semibold text-white group-hover:text-[#dc2626] transition-colors">
                  {hub.label}
                </p>
                <p className="mt-0.5 text-xs text-[#a3a3a3]">{hub.meta}</p>
              </div>
              <span className="text-sm text-[#737373] group-hover:text-white transition-colors" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* All 18 Required Homepage Movie Rows */}
      <div className="space-y-11">
        {rows.map((row) => (
          <MovieRow
            key={row.id}
            id={row.id}
            title={row.title}
            movies={row.movies}
            onNavigate={onNavigate}
            ctaRoute={row.ctaRoute}
            ctaLabel={row.ctaLabel}
            watchHistoryMap={row.id === 'continue-watching' ? watchHistoryMap : undefined}
          />
        ))}
      </div>
    </div>
  );
}
