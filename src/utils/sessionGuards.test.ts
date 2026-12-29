import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_MOVIES } from '../data/movies';
import {
  createRequestTracker,
  resolveCatalogFetchState,
  resolveSessionTransition,
  rollbackMyListItem,
  shouldApplyUserScopedResult,
  shouldClearSessionOnAuthError,
} from './sessionGuards';

describe('Finding 1: catalogue fallback and error isolation', () => {
  it('uses DEMO_MOVIES only when Supabase is genuinely unconfigured', () => {
    const outcome = resolveCatalogFetchState({
      isSupabaseConfigured: false,
      demoMovies: DEMO_MOVIES,
    });
    assert.equal(outcome.catalogSource, 'demo-local');
    assert.equal(outcome.catalogError, null);
    assert.equal(outcome.catalogLoading, false);
    assert.equal(outcome.movies.length, DEMO_MOVIES.length);
  });

  it('never substitutes DEMO_MOVIES when Supabase is configured and request fails', () => {
    const outcome = resolveCatalogFetchState({
      isSupabaseConfigured: true,
      demoMovies: DEMO_MOVIES,
      result: { ok: false, message: 'relation "public.movies" does not exist' },
    });
    assert.equal(outcome.catalogSource, 'unavailable');
    assert.equal(outcome.movies.length, 0);
    assert.equal(outcome.catalogLoading, false);
    assert.equal(outcome.catalogError, 'relation "public.movies" does not exist');
  });

  it('provides a clear default error message when a configured failure has no message', () => {
    const outcome = resolveCatalogFetchState({
      isSupabaseConfigured: true,
      demoMovies: DEMO_MOVIES,
      result: { ok: false, message: '' },
    });
    assert.equal(outcome.catalogSource, 'unavailable');
    assert.equal(outcome.movies.length, 0);
    assert.ok(outcome.catalogError && outcome.catalogError.length > 0);
  });

  it('marks successful Supabase fetch as live even when database returns zero rows', () => {
    const outcome = resolveCatalogFetchState({
      isSupabaseConfigured: true,
      demoMovies: DEMO_MOVIES,
      result: { ok: true, data: [] },
    });
    assert.equal(outcome.catalogSource, 'supabase');
    assert.equal(outcome.movies.length, 0);
    assert.equal(outcome.catalogError, null);
    assert.equal(outcome.catalogLoading, false);
  });
});

describe('Finding 2: account-switch, expiry, and async request race guards', () => {
  const futureExp = Math.floor((Date.now() + 3600_000) / 1000);
  const pastExp = Math.floor((Date.now() - 60_000) / 1000);

  it('detects clear, expired, switch (A -> B), and refresh (A -> A) session transitions', () => {
    assert.deepEqual(resolveSessionTransition('user-a', null), {
      action: 'clear',
      nextUserId: null,
      expired: false,
    });
    assert.deepEqual(
      resolveSessionTransition('user-a', { user: { id: 'user-a' }, expires_at: pastExp }),
      {
        action: 'clear',
        nextUserId: null,
        expired: true,
      }
    );
    assert.deepEqual(
      resolveSessionTransition(null, { user: { id: 'user-a' }, expires_at: futureExp }),
      {
        action: 'switch',
        nextUserId: 'user-a',
        clearPreviousState: true,
      }
    );
    assert.deepEqual(
      resolveSessionTransition('user-a', { user: { id: 'user-b' }, expires_at: futureExp }),
      {
        action: 'switch',
        nextUserId: 'user-b',
        clearPreviousState: true,
      }
    );
    assert.deepEqual(
      resolveSessionTransition('user-a', { user: { id: 'user-a' }, expires_at: futureExp }),
      {
        action: 'refresh',
        nextUserId: 'user-a',
        clearPreviousState: false,
      }
    );
  });

  it('ignores out-of-order catalogue requests and invalidated in-flight requests', () => {
    const tracker = createRequestTracker();
    const anonReq = tracker.next();
    const authedReq = tracker.next();

    assert.equal(tracker.isLatest(anonReq), false);
    assert.equal(tracker.isLatest(authedReq), true);

    tracker.invalidate();
    assert.equal(tracker.isLatest(authedReq), false);
  });

  it('blocks delayed responses from user A after switching to user B', () => {
    const rolesTracker = createRequestTracker();
    const userAReq = rolesTracker.next();
    // Simulate account switch A -> B (epoch 1 -> 2, tracker invalidated)
    rolesTracker.invalidate();
    const userBReq = rolesTracker.next();

    assert.equal(
      shouldApplyUserScopedResult({
        activeUserId: 'user-b',
        activeSessionEpoch: 2,
        requestUserId: 'user-a',
        requestSessionEpoch: 1,
        requestId: userAReq,
        latestRequestId: rolesTracker.current(),
      }),
      false
    );
    assert.equal(
      shouldApplyUserScopedResult({
        activeUserId: 'user-b',
        activeSessionEpoch: 2,
        requestUserId: 'user-b',
        requestSessionEpoch: 2,
        requestId: userBReq,
        latestRequestId: rolesTracker.current(),
      }),
      true
    );
  });

  it('blocks delayed responses from user A after logout and rapid re-login as user A', () => {
    const libraryTracker = createRequestTracker();
    const epoch1Req = libraryTracker.next();

    // Logout increments epoch (1 -> 2) and clears activeUserId
    libraryTracker.invalidate();
    assert.equal(
      shouldApplyUserScopedResult({
        activeUserId: null,
        activeSessionEpoch: 2,
        requestUserId: 'user-a',
        requestSessionEpoch: 1,
        requestId: epoch1Req,
        latestRequestId: libraryTracker.current(),
      }),
      false
    );

    // Rapid re-login as same user A increments epoch (2 -> 3)
    const epoch3Req = libraryTracker.next();
    assert.equal(
      shouldApplyUserScopedResult({
        activeUserId: 'user-a',
        activeSessionEpoch: 3,
        requestUserId: 'user-a',
        requestSessionEpoch: 1,
        requestId: epoch1Req,
        latestRequestId: libraryTracker.current(),
      }),
      false
    );
    assert.equal(
      shouldApplyUserScopedResult({
        activeUserId: 'user-a',
        activeSessionEpoch: 3,
        requestUserId: 'user-a',
        requestSessionEpoch: 3,
        requestId: epoch3Req,
        latestRequestId: libraryTracker.current(),
      }),
      true
    );
  });

  it('prevents an old failed auth verification from clearing a newer valid session', () => {
    const authTracker = createRequestTracker();
    const oldReq = authTracker.next();

    // Switch to user B before oldReq resolves with expiredOrInvalid=true
    authTracker.invalidate();
    assert.equal(
      shouldClearSessionOnAuthError({
        activeUserId: 'user-b',
        activeSessionEpoch: 2,
        requestUserId: 'user-a',
        requestSessionEpoch: 1,
        requestId: oldReq,
        latestRequestId: authTracker.current(),
      }),
      false
    );

    // Same active session and latest request IS allowed to clear on auth failure
    const currentReq = authTracker.next();
    assert.equal(
      shouldClearSessionOnAuthError({
        activeUserId: 'user-b',
        activeSessionEpoch: 2,
        requestUserId: 'user-b',
        requestSessionEpoch: 2,
        requestId: currentReq,
        latestRequestId: authTracker.current(),
      }),
      true
    );
  });

  it('rolls back a single My List toggle without clobbering concurrent edits', () => {
    // User clicked +movie-a and +movie-b; movie-a fails while movie-b succeeds
    const currentAfterBoth = ['movie-b', 'movie-a', 'existing'];
    assert.deepEqual(rollbackMyListItem(currentAfterBoth, 'movie-a', true), [
      'movie-b',
      'existing',
    ]);

    // User clicked -movie-a and +movie-c; remove movie-a fails while movie-c succeeds
    const currentAfterMixed = ['movie-c', 'existing'];
    assert.deepEqual(rollbackMyListItem(currentAfterMixed, 'movie-a', false), [
      'movie-a',
      'movie-c',
      'existing',
    ]);

    // Idempotent when restoring an item already present
    assert.deepEqual(rollbackMyListItem(['movie-a', 'existing'], 'movie-a', false), [
      'movie-a',
      'existing',
    ]);
  });
});
