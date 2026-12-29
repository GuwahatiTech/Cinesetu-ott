import { useMemo } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { MovieCard } from '../../components/movies/MovieCard';
import { useApp } from '../../hooks/useAppContext';

export function MyListPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const {
    movies,
    myListIds,
    removeFromMyList,
    clearMyList,
    isSupabaseConfigured,
    authUser,
  } = useApp();

  const savedMovies = useMemo(
    () =>
      myListIds
        .map((id) => movies.find((m) => m.id === id))
        .filter((m): m is (typeof movies)[number] => Boolean(m)),
    [movies, myListIds]
  );

  const subtitle = isSupabaseConfigured
    ? authUser
      ? 'Synced with your Supabase account watchlist.'
      : 'Sign in to load and save your personal Supabase watchlist.'
    : 'Stored locally in demo-local mode. Connects automatically when Supabase is configured.';

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#1f1f1f] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            My List
          </h1>
          <p className="text-sm text-[#a3a3a3]">{subtitle}</p>
        </div>

        {savedMovies.length > 0 && (
          <button
            type="button"
            onClick={clearMyList}
            className="inline-flex items-center gap-2 rounded-md border border-[#323232] bg-[#141414] px-4 py-2 text-xs font-medium text-[#d4d4d4] transition-colors hover:border-[#dc2626] hover:text-white cursor-pointer self-start sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All ({savedMovies.length})
          </button>
        )}
      </div>

      {savedMovies.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" aria-hidden="true" />}
          title={
            isSupabaseConfigured && !authUser
              ? 'Sign in to view My List'
              : 'Your watchlist is empty'
          }
          description={
            isSupabaseConfigured && !authUser
              ? 'Create an account or sign in to keep your saved English, Hindi, and Assamese movies synced.'
              : 'Save English, Hindi, or Assamese movies while browsing to build your personal CineSetu queue.'
          }
          actionLabel={isSupabaseConfigured && !authUser ? 'Sign In' : 'Explore Movies'}
          onAction={() => onNavigate(isSupabaseConfigured && !authUser ? '/login?next=/my-list' : '/movies')}
        />
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {savedMovies.map((movie) => (
            <div key={movie.id} className="space-y-2">
              <MovieCard movie={movie} onNavigate={onNavigate} />
              <button
                type="button"
                onClick={() => removeFromMyList(movie.id)}
                className="w-full rounded-md border border-[#282828] py-1.5 text-xs text-[#a3a3a3] transition-colors hover:border-[#dc2626] hover:text-white cursor-pointer"
              >
                Remove from List
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
