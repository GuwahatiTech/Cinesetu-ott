import type { Movie } from '../types';
import { isSessionExpired } from './authz';

export type CatalogSource = 'supabase' | 'demo-local' | 'unavailable';

export interface RequestTracker {
  next: () => number;
  current: () => number;
  isLatest: (requestId: number) => boolean;
  invalidate: () => number;
}

/**
 * Monotonic sequence tracker used to ignore stale asynchronous responses and
 * explicitly invalidate in-flight operations on logout or account switching.
 */
export function createRequestTracker(initialId = 0): RequestTracker {
  let latestId = initialId;
  return {
    next() {
      latestId += 1;
      return latestId;
    },
    current() {
      return latestId;
    },
    isLatest(requestId: number) {
      return requestId === latestId;
    },
    invalidate() {
      latestId += 1;
      return latestId;
    },
  };
}

export interface SessionLike {
  user?: { id: string } | null;
  expires_at?: number;
}

export type SessionTransition =
  | { action: 'clear'; nextUserId: null; expired: boolean }
  | { action: 'switch'; nextUserId: string; clearPreviousState: true }
  | { action: 'refresh'; nextUserId: string; clearPreviousState: false };

/**
 * Determines how authenticated client state must transition for an incoming
 * Supabase session update.
 *
 * - Missing or expired session -> `clear`
 * - First sign-in or different user ID (`A -> B`) -> `switch` (must immediately
 *   wipe previous user's profile, roles, admin directory, My List, and Watch History)
 * - Same user ID (`A -> A`, e.g. token refresh) -> `refresh`
 */
export function resolveSessionTransition(
  activeUserId: string | null,
  nextSession: SessionLike | null | undefined,
  nowMs = Date.now()
): SessionTransition {
  if (!nextSession?.user?.id) {
    return { action: 'clear', nextUserId: null, expired: false };
  }
  if (isSessionExpired(nextSession, nowMs)) {
    return { action: 'clear', nextUserId: null, expired: true };
  }
  const nextUserId = nextSession.user.id;
  if (activeUserId !== nextUserId) {
    return { action: 'switch', nextUserId, clearPreviousState: true };
  }
  return { action: 'refresh', nextUserId, clearPreviousState: false };
}

/**
 * Verifies that an async user-scoped result still belongs to the active user,
 * active session epoch (preventing A -> logout -> A races), and latest request ID.
 */
export function shouldApplyUserScopedResult(params: {
  activeUserId: string | null;
  activeSessionEpoch: number;
  requestUserId: string;
  requestSessionEpoch: number;
  requestId: number;
  latestRequestId: number;
}): boolean {
  return (
    params.activeUserId !== null &&
    params.activeUserId === params.requestUserId &&
    params.activeSessionEpoch === params.requestSessionEpoch &&
    params.requestId === params.latestRequestId
  );
}

/**
 * Verifies whether an authentication failure is allowed to clear the current
 * session. Prevents a delayed failure from an earlier user or expired token
 * from signing out a newer valid session.
 */
export function shouldClearSessionOnAuthError(params: {
  activeUserId: string | null;
  activeSessionEpoch: number;
  requestUserId: string | null;
  requestSessionEpoch: number;
  requestId: number;
  latestRequestId: number;
}): boolean {
  return (
    params.activeUserId === params.requestUserId &&
    params.activeSessionEpoch === params.requestSessionEpoch &&
    params.requestId === params.latestRequestId
  );
}

export interface CatalogFetchOutcome {
  movies: Movie[];
  catalogSource: CatalogSource;
  catalogError: string | null;
  catalogLoading: false;
}

/**
 * Resolves catalogue state without silently falling back to DEMO_MOVIES when
 * Supabase is configured but unavailable.
 */
export function resolveCatalogFetchState(params: {
  isSupabaseConfigured: boolean;
  demoMovies: Movie[];
  result?: { ok: true; data: Movie[] } | { ok: false; message: string };
}): CatalogFetchOutcome {
  if (!params.isSupabaseConfigured) {
    return {
      movies: params.demoMovies,
      catalogSource: 'demo-local',
      catalogError: null,
      catalogLoading: false,
    };
  }

  if (params.result?.ok) {
    return {
      movies: params.result.data,
      catalogSource: 'supabase',
      catalogError: null,
      catalogLoading: false,
    };
  }

  return {
    movies: [],
    catalogSource: 'unavailable',
    catalogError:
      params.result?.message ||
      'Unable to load the live movie catalogue from Supabase. Please check your connection and try again.',
    catalogLoading: false,
  };
}

/**
 * Rolls back a single My List item toggle without overwriting concurrent
 * changes made to other titles.
 */
export function rollbackMyListItem(
  currentIds: string[],
  movieId: string,
  actionWasAdd: boolean
): string[] {
  if (actionWasAdd) {
    return currentIds.filter((id) => id !== movieId);
  }
  return currentIds.includes(movieId) ? currentIds : [movieId, ...currentIds];
}
