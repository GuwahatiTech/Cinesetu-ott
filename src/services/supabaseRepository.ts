import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { AppRole, Database, GenreRow, ProfileRow } from '../types/database';
import type { GenreName, Movie, WatchHistoryItem } from '../types';
import {
  mapDomainMovieToEditorInsert,
  mapDomainMovieToEditorUpdate,
  mapDomainMovieToInsert,
  mapMovieRowToDomain,
  mapWatchHistoryRowToDomain,
  slugifyIdentifier,
} from './supabaseMappers';

export type RepoResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 'not_configured' | 'error'; message: string };

export interface AdminDirectoryUser {
  id: string;
  fullName: string;
  preferredLanguage: ProfileRow['preferred_language'];
  createdAt: string;
  roles: AppRole[];
}

const NOT_CONFIGURED =
  'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.';

/**
 * Factory for the Stage 2/2B typed Supabase repository.
 * Keeping the client injectable allows unit testing write behavior and
 * column-level grant compliance without connecting to production.
 */
export function createSupabaseRepository(client: SupabaseClient<Database> | null) {
  return {
    async fetchGenres(): Promise<RepoResult<GenreRow[]>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { data, error } = await client
        .from('genres')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: data ?? [] };
    },

    async fetchMovies(): Promise<RepoResult<Movie[]>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };

      const [moviesRes, linksRes] = await Promise.all([
        client.from('movies').select('*').order('release_year', { ascending: false }),
        client.from('movie_genres').select('movie_id, genre_id'),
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
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { data, error } = await client
        .from('watchlists')
        .select('movie_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: (data ?? []).map((row) => row.movie_id) };
    },

    /**
     * `public.watchlists` intentionally grants SELECT, INSERT, DELETE only
     * (no UPDATE grant). Using `ignoreDuplicates: true` emits
     * `INSERT ... ON CONFLICT (user_id, movie_id) DO NOTHING`, which is safe
     * for duplicate bookmarks without requesting UPDATE permission.
     */
    async addToWatchlist(userId: string, movieId: string): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { error } = await client.from('watchlists').upsert(
        { user_id: userId, movie_id: movieId },
        { onConflict: 'user_id,movie_id', ignoreDuplicates: true }
      );
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: null };
    },

    async removeFromWatchlist(userId: string, movieId: string): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { error } = await client
        .from('watchlists')
        .delete()
        .eq('user_id', userId)
        .eq('movie_id', movieId);
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: null };
    },

    async clearWatchlist(userId: string): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { error } = await client.from('watchlists').delete().eq('user_id', userId);
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: null };
    },

    async fetchWatchHistory(userId: string): Promise<RepoResult<WatchHistoryItem[]>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { data, error } = await client
        .from('watch_history')
        .select('*')
        .eq('user_id', userId)
        .order('last_watched_at', { ascending: false })
        .limit(20);
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: (data ?? []).map(mapWatchHistoryRowToDomain) };
    },

    /**
     * `public.watch_history` grants UPDATE only on:
     *   (progress_seconds, duration_seconds, completed, last_watched_at)
     * Uses monotonic conditional UPDATE (`progress_seconds <= progress`) ->
     * existence check -> INSERT (with monotonic retry on 23505 race) so a
     * lagging browser tab cannot overwrite newer playback progress, and
     * immutable columns are never sent in UPDATE statements.
     *
     * For single-transaction atomic monotonic upsert (including `completed OR`
     * semantics), apply the proposed RPC in:
     *   supabase/proposed/20261229000300_watch_history_and_atomic_movies_rpcs.sql
     */
    async upsertWatchProgress(
      userId: string,
      item: Omit<WatchHistoryItem, 'lastWatchedAt'>
    ): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const duration = Math.max(0, Math.round(item.durationSeconds));
      const progress =
        duration > 0
          ? Math.min(duration, Math.max(0, Math.round(item.progressSeconds)))
          : Math.max(0, Math.round(item.progressSeconds));
      const completed = duration > 0 && progress >= Math.floor(duration * 0.95);
      const updatePatch = {
        progress_seconds: progress,
        duration_seconds: duration,
        completed,
        last_watched_at: new Date().toISOString(),
      };

      const { data: updated, error: updateError } = await client
        .from('watch_history')
        .update(updatePatch)
        .eq('user_id', userId)
        .eq('movie_id', item.movieId)
        .lte('progress_seconds', progress)
        .select('id')
        .maybeSingle();

      if (updateError) {
        return { ok: false, status: 'error', message: updateError.message };
      }
      if (updated) {
        return { ok: true, data: null };
      }

      // Check whether a row already exists with newer (higher) progress so we
      // skip stale lagging-tab updates without issuing a conflicting INSERT.
      const { data: existing, error: selectError } = await client
        .from('watch_history')
        .select('progress_seconds')
        .eq('user_id', userId)
        .eq('movie_id', item.movieId)
        .maybeSingle();

      if (selectError) {
        return { ok: false, status: 'error', message: selectError.message };
      }
      if (existing && existing.progress_seconds > progress) {
        return { ok: true, data: null };
      }

      const { error: insertError } = await client.from('watch_history').insert({
        user_id: userId,
        movie_id: item.movieId,
        ...updatePatch,
      });

      if (!insertError) {
        return { ok: true, data: null };
      }

      // Concurrent first-play race: retry with monotonic guard so a lagging write
      // still cannot overwrite a further-ahead row inserted between check and INSERT.
      if (insertError.code === '23505') {
        const { error: retryError } = await client
          .from('watch_history')
          .update(updatePatch)
          .eq('user_id', userId)
          .eq('movie_id', item.movieId)
          .lte('progress_seconds', progress);
        if (retryError) {
          return { ok: false, status: 'error', message: retryError.message };
        }
        return { ok: true, data: null };
      }

      return { ok: false, status: 'error', message: insertError.message };
    },

    async clearWatchHistory(userId: string): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { error } = await client.from('watch_history').delete().eq('user_id', userId);
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: null };
    },

    /**
     * Editor draft creation: strictly sets access_type='FREE', media URLs=NULL,
     * is_published=false, and is_demo_content=true to match DB trigger policy.
     * Note: editors lack DELETE permission on `public.movies`, so true single-
     * transaction atomicity requires the proposed RPC `create_movie_with_genres`.
     */
    async createMovieEditor(movie: Movie, actorUserId: string): Promise<RepoResult<string>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const payload = mapDomainMovieToEditorInsert(movie, actorUserId);
      const uniqueGenres = Array.from(new Set(movie.genre));
      const { error } = await client.from('movies').insert(payload);
      if (error) return { ok: false, status: 'error', message: error.message };

      if (uniqueGenres.length > 0) {
        const links = uniqueGenres.map((genreId) => ({
          movie_id: payload.id,
          genre_id: genreId,
        }));
        const linkRes = await client.from('movie_genres').insert(links);
        if (linkRes.error) {
          return {
            ok: false,
            status: 'error',
            message: `Draft movie created, but genre linking failed: ${linkRes.error.message}`,
          };
        }
      }

      return { ok: true, data: payload.id };
    },

    /**
     * Editor metadata update: strictly omits admin-only columns
     * (`access_type`, `video_url`, `trailer_url`, `is_published`, `is_demo_content`).
     * Uses diff-based insert-before-delete so a failed genre insert never wipes
     * existing genre links. True single-transaction atomicity is provided by the
     * proposed RPC `update_movie_with_genres`.
     */
    async updateMovieEditor(movie: Movie): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const id = slugifyIdentifier(movie.id);
      const patch = mapDomainMovieToEditorUpdate(movie);
      const uniqueGenres = Array.from(new Set(movie.genre));

      const { error } = await client.from('movies').update(patch).eq('id', id);
      if (error) return { ok: false, status: 'error', message: error.message };

      const existingRes = await client
        .from('movie_genres')
        .select('genre_id')
        .eq('movie_id', id);
      if (existingRes.error) {
        return { ok: false, status: 'error', message: existingRes.error.message };
      }

      const existingIds = new Set((existingRes.data ?? []).map((row) => row.genre_id));
      const desiredIds = new Set(uniqueGenres);
      const toAdd = uniqueGenres.filter((genreId) => !existingIds.has(genreId));
      const toRemove = Array.from(existingIds).filter((genreId) => !desiredIds.has(genreId));

      if (toAdd.length > 0) {
        const insRes = await client
          .from('movie_genres')
          .insert(toAdd.map((genreId) => ({ movie_id: id, genre_id: genreId })));
        if (insRes.error) return { ok: false, status: 'error', message: insRes.error.message };
      }

      if (toRemove.length > 0) {
        const delRes = await client
          .from('movie_genres')
          .delete()
          .eq('movie_id', id)
          .in('genre_id', toRemove);
        if (delRes.error) return { ok: false, status: 'error', message: delRes.error.message };
      }

      return { ok: true, data: null };
    },

    async createMovieAdmin(movie: Movie, actorUserId?: string | null): Promise<RepoResult<string>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const payload = mapDomainMovieToInsert(movie, actorUserId);
      const uniqueGenres = Array.from(new Set(movie.genre));
      const { error } = await client.from('movies').insert(payload);
      if (error) return { ok: false, status: 'error', message: error.message };

      if (uniqueGenres.length > 0) {
        const links = uniqueGenres.map((genreId) => ({
          movie_id: payload.id,
          genre_id: genreId,
        }));
        const linkRes = await client.from('movie_genres').insert(links);
        if (linkRes.error) {
          // Best-effort compensating rollback for admins so orphaned movies are not left behind.
          await client.from('movies').delete().eq('id', payload.id);
          return {
            ok: false,
            status: 'error',
            message: `Could not link genres (movie creation rolled back): ${linkRes.error.message}`,
          };
        }
      }

      return { ok: true, data: payload.id };
    },

    async updateMovieAdmin(movie: Movie): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const payload = mapDomainMovieToInsert(movie);
      const { id, created_at: _createdAt, created_by: _createdBy, ...patch } = payload;
      const uniqueGenres = Array.from(new Set(movie.genre));

      const { error } = await client.from('movies').update(patch).eq('id', id);
      if (error) return { ok: false, status: 'error', message: error.message };

      const existingRes = await client
        .from('movie_genres')
        .select('genre_id')
        .eq('movie_id', id);
      if (existingRes.error) {
        return { ok: false, status: 'error', message: existingRes.error.message };
      }

      const existingIds = new Set((existingRes.data ?? []).map((row) => row.genre_id));
      const desiredIds = new Set(uniqueGenres);
      const toAdd = uniqueGenres.filter((genreId) => !existingIds.has(genreId));
      const toRemove = Array.from(existingIds).filter((genreId) => !desiredIds.has(genreId));

      if (toAdd.length > 0) {
        const insRes = await client
          .from('movie_genres')
          .insert(toAdd.map((genreId) => ({ movie_id: id, genre_id: genreId })));
        if (insRes.error) return { ok: false, status: 'error', message: insRes.error.message };
      }

      if (toRemove.length > 0) {
        const delRes = await client
          .from('movie_genres')
          .delete()
          .eq('movie_id', id)
          .in('genre_id', toRemove);
        if (delRes.error) return { ok: false, status: 'error', message: delRes.error.message };
      }

      return { ok: true, data: null };
    },

    async deleteMovieAdmin(movieId: string): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { error } = await client.from('movies').delete().eq('id', movieId);
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: null };
    },

    /**
     * Admin-only directory query combining `public.profiles` and `public.user_roles`.
     * Strictly enforced server-side by `profiles_select_own_or_admin` and
     * `user_roles_select_own_or_admin`.
     */
    async fetchAdminUsers(): Promise<RepoResult<AdminDirectoryUser[]>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const [profilesRes, rolesRes] = await Promise.all([
        client
          .from('profiles')
          .select('id, full_name, preferred_language, created_at')
          .order('created_at', { ascending: false }),
        client.from('user_roles').select('user_id, role'),
      ]);

      if (profilesRes.error) {
        return { ok: false, status: 'error', message: profilesRes.error.message };
      }
      if (rolesRes.error) {
        return { ok: false, status: 'error', message: rolesRes.error.message };
      }

      const roleMap = new Map<string, AppRole[]>();
      for (const row of rolesRes.data ?? []) {
        const existing = roleMap.get(row.user_id) ?? [];
        if (!existing.includes(row.role)) {
          existing.push(row.role);
        }
        roleMap.set(row.user_id, existing);
      }

      const users: AdminDirectoryUser[] = (profilesRes.data ?? []).map((p) => ({
        id: p.id,
        fullName: p.full_name || 'Unnamed User',
        preferredLanguage: p.preferred_language,
        createdAt: p.created_at,
        roles: roleMap.get(p.id) ?? [],
      }));

      return { ok: true, data: users };
    },

    async grantUserRole(
      targetUserId: string,
      role: AppRole,
      grantedByUserId: string
    ): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { error } = await client.from('user_roles').upsert(
        {
          user_id: targetUserId,
          role,
          granted_by: grantedByUserId,
        },
        { onConflict: 'user_id,role', ignoreDuplicates: true }
      );
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: null };
    },

    async revokeUserRole(targetUserId: string, role: AppRole): Promise<RepoResult<null>> {
      if (!client) return { ok: false, status: 'not_configured', message: NOT_CONFIGURED };
      const { error } = await client
        .from('user_roles')
        .delete()
        .eq('user_id', targetUserId)
        .eq('role', role);
      if (error) return { ok: false, status: 'error', message: error.message };
      return { ok: true, data: null };
    },
  };
}

/**
 * Stage 2/2B typed Supabase repository singleton.
 * All write permissions are enforced server-side by PostgreSQL Row Level Security (RLS)
 * and database triggers.
 */
export const supabaseRepository = createSupabaseRepository(supabase);
