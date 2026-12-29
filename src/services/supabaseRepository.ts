import { supabase } from '../lib/supabase';
import type { GenreRow } from '../types/database';
import type { GenreName, Movie, WatchHistoryItem } from '../types';
import {
  mapDomainMovieToInsert,
  mapMovieRowToDomain,
  mapWatchHistoryRowToDomain,
} from './supabaseMappers';

export type RepoResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 'not_configured' | 'error'; message: string };

const NOT_CONFIGURED =
  'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.';

/**
 * Stage 2 typed Supabase repository.
 * Ready to replace local `storageService` once migrations are reviewed and applied.
 * All write permissions are enforced server-side by PostgreSQL Row Level Security (RLS).
 */
export const supabaseRepository = {
  async fetchGenres(): Promise<RepoResult<GenreRow[]>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const { data, error } = await supabase
      .from('genres')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) return { ok: false, status: 'error', message: error.message };
    return { ok: true, data: data ?? [] };
  },

  async fetchMovies(): Promise<RepoResult<Movie[]>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };

    const [moviesRes, linksRes] = await Promise.all([
      supabase.from('movies').select('*').order('release_year', { ascending: false }),
      supabase.from('movie_genres').select('movie_id, genre_id'),
    ]);

    if (moviesRes.error) return { ok: false, status: 'error', message: moviesRes.error.message };
    if (linksRes.error) return { ok: false, status: 'error', message: linksRes.error.message };

    const genreMap = new Map<string, GenreName[]>();
    for (const link of linksRes.data ?? []) {
      const list = genreMap.get(link.movie_id) ?? [];
      list.push(link.genre_id);
      genreMap.set(link.movie_id, list);
    }

    const mapped = (moviesRes.data ?? []).map((row) =>
      mapMovieRowToDomain(row, genreMap.get(row.id) ?? [])
    );
    return { ok: true, data: mapped };
  },

  async fetchWatchlist(userId: string): Promise<RepoResult<string[]>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const { data, error } = await supabase
      .from('watchlists')
      .select('movie_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) return { ok: false, status: 'error', message: error.message };
    return { ok: true, data: (data ?? []).map((row) => row.movie_id) };
  },

  async addToWatchlist(userId: string, movieId: string): Promise<RepoResult<null>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const { error } = await supabase
      .from('watchlists')
      .upsert({ user_id: userId, movie_id: movieId }, { onConflict: 'user_id,movie_id' });
    if (error) return { ok: false, status: 'error', message: error.message };
    return { ok: true, data: null };
  },

  async removeFromWatchlist(userId: string, movieId: string): Promise<RepoResult<null>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const { error } = await supabase
      .from('watchlists')
      .delete()
      .eq('user_id', userId)
      .eq('movie_id', movieId);
    if (error) return { ok: false, status: 'error', message: error.message };
    return { ok: true, data: null };
  },

  async fetchWatchHistory(userId: string): Promise<RepoResult<WatchHistoryItem[]>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const { data, error } = await supabase
      .from('watch_history')
      .select('*')
      .eq('user_id', userId)
      .order('last_watched_at', { ascending: false })
      .limit(20);
    if (error) return { ok: false, status: 'error', message: error.message };
    return { ok: true, data: (data ?? []).map(mapWatchHistoryRowToDomain) };
  },

  async upsertWatchProgress(
    userId: string,
    item: Omit<WatchHistoryItem, 'lastWatchedAt'>
  ): Promise<RepoResult<null>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const duration = Math.max(0, Math.round(item.durationSeconds));
    const progress =
      duration > 0
        ? Math.min(duration, Math.max(0, Math.round(item.progressSeconds)))
        : Math.max(0, Math.round(item.progressSeconds));
    const completed = duration > 0 && progress >= Math.floor(duration * 0.95);

    const { error } = await supabase.from('watch_history').upsert(
      {
        user_id: userId,
        movie_id: item.movieId,
        progress_seconds: progress,
        duration_seconds: duration,
        completed,
        last_watched_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,movie_id' }
    );
    if (error) return { ok: false, status: 'error', message: error.message };
    return { ok: true, data: null };
  },

  async createMovieAdmin(movie: Movie): Promise<RepoResult<string>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const payload = mapDomainMovieToInsert(movie);
    const { error } = await supabase.from('movies').insert(payload);
    if (error) return { ok: false, status: 'error', message: error.message };

    if (movie.genre.length > 0) {
      const links = movie.genre.map((genreId) => ({
        movie_id: payload.id,
        genre_id: genreId,
      }));
      const linkRes = await supabase.from('movie_genres').insert(links);
      if (linkRes.error) return { ok: false, status: 'error', message: linkRes.error.message };
    }

    return { ok: true, data: payload.id };
  },

  async updateMovieAdmin(movie: Movie): Promise<RepoResult<null>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const payload = mapDomainMovieToInsert(movie);
    const { id, created_at: _createdAt, created_by: _createdBy, ...patch } = payload;
    const { error } = await supabase.from('movies').update(patch).eq('id', id);
    if (error) return { ok: false, status: 'error', message: error.message };

    const delRes = await supabase.from('movie_genres').delete().eq('movie_id', id);
    if (delRes.error) return { ok: false, status: 'error', message: delRes.error.message };

    if (movie.genre.length > 0) {
      const insRes = await supabase
        .from('movie_genres')
        .insert(movie.genre.map((genreId) => ({ movie_id: id, genre_id: genreId })));
      if (insRes.error) return { ok: false, status: 'error', message: insRes.error.message };
    }

    return { ok: true, data: null };
  },

  async deleteMovieAdmin(movieId: string): Promise<RepoResult<null>> {
    if (!supabase) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
    const { error } = await supabase.from('movies').delete().eq('id', movieId);
    if (error) return { ok: false, status: 'error', message: error.message };
    return { ok: true, data: null };
  },
};
