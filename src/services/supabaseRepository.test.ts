import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';
import { createSupabaseRepository } from './supabaseRepository';

type OpLog = {
  table: string;
  op: 'upsert' | 'insert' | 'update' | 'delete';
  payload?: Record<string, unknown>;
  options?: Record<string, unknown>;
  filters?: Record<string, unknown>;
};

const GRANTED_WATCH_HISTORY_UPDATE_COLS = new Set([
  'progress_seconds',
  'duration_seconds',
  'completed',
  'last_watched_at',
]);

function makeMockClient(opts?: {
  simulateFirstInsert23505Once?: boolean;
  raceProgressSeconds?: number;
}) {
  const logs: OpLog[] = [];
  const watchlists = new Set<string>();
  const watchHistory = new Map<string, Record<string, unknown>>();
  let triggerRaceOnce = Boolean(opts?.simulateFirstInsert23505Once);

  const client = {
    from(table: string) {
      if (table === 'watchlists') {
        return {
          upsert(payload: Record<string, unknown>, options?: Record<string, unknown>) {
            logs.push({ table, op: 'upsert', payload, options });
            // Simulate PostgreSQL grant enforcement: watchlists has NO UPDATE grant.
            if (!options?.ignoreDuplicates) {
              return Promise.resolve({
                data: null,
                error: { code: '42501', message: 'permission denied for table watchlists' },
              });
            }
            const key = `${payload.user_id}:${payload.movie_id}`;
            watchlists.add(key);
            return Promise.resolve({ data: null, error: null });
          },
          delete() {
            const filters: Record<string, unknown> = {};
            const chain = {
              eq(col: string, val: unknown) {
                filters[col] = val;
                if ('user_id' in filters && 'movie_id' in filters) {
                  logs.push({ table, op: 'delete', filters: { ...filters } });
                  watchlists.delete(`${filters.user_id}:${filters.movie_id}`);
                  return Promise.resolve({ data: null, error: null });
                }
                return chain;
              },
            };
            return chain;
          },
        };
      }

      if (table === 'watch_history') {
        return {
          select() {
            const filters: Record<string, unknown> = {};
            const chain = {
              eq(col: string, val: unknown) {
                filters[col] = val;
                return chain;
              },
              maybeSingle() {
                const key = `${filters.user_id}:${filters.movie_id}`;
                const existing = watchHistory.get(key) ?? null;
                return Promise.resolve({ data: existing, error: null });
              },
            };
            return chain;
          },
          update(payload: Record<string, unknown>) {
            const badCols = Object.keys(payload).filter(
              (col) => !GRANTED_WATCH_HISTORY_UPDATE_COLS.has(col)
            );
            const filters: Record<string, unknown> = {};
            let maxProgress: number | undefined;
            const runUpdate = () => {
              logs.push({
                table,
                op: 'update',
                payload: { ...payload },
                filters: { ...filters, ...(maxProgress !== undefined ? { lte_progress: maxProgress } : {}) },
              });
              if (badCols.length > 0) {
                return {
                  data: null,
                  error: {
                    code: '42501',
                    message: `permission denied for column(s): ${badCols.join(', ')}`,
                  },
                };
              }
              const key = `${filters.user_id}:${filters.movie_id}`;
              const existing = watchHistory.get(key);
              if (!existing) {
                return { data: null, error: null };
              }
              if (
                maxProgress !== undefined &&
                Number(existing.progress_seconds ?? 0) > maxProgress
              ) {
                return { data: null, error: null };
              }
              const next = { ...existing, ...payload };
              watchHistory.set(key, next);
              return { data: { id: next.id }, error: null };
            };

            const chain = {
              eq(col: string, val: unknown) {
                filters[col] = val;
                return chain;
              },
              lte(col: string, val: number) {
                if (col === 'progress_seconds') {
                  maxProgress = val;
                }
                return chain;
              },
              select() {
                return {
                  maybeSingle() {
                    return Promise.resolve(runUpdate());
                  },
                };
              },
              then(onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) {
                return Promise.resolve(runUpdate()).then(onFulfilled, onRejected);
              },
            };
            return chain;
          },
          insert(payload: Record<string, unknown>) {
            logs.push({ table, op: 'insert', payload: { ...payload } });
            const key = `${payload.user_id}:${payload.movie_id}`;
            if (triggerRaceOnce) {
              triggerRaceOnce = false;
              const raceProgress =
                opts && 'raceProgressSeconds' in opts && typeof opts.raceProgressSeconds === 'number'
                  ? opts.raceProgressSeconds
                  : 1;
              watchHistory.set(key, {
                id: 'race-row-1',
                ...payload,
                progress_seconds: raceProgress,
              });
              return Promise.resolve({
                data: null,
                error: { code: '23505', message: 'duplicate key value violates unique constraint' },
              });
            }
            if (watchHistory.has(key)) {
              return Promise.resolve({
                data: null,
                error: { code: '23505', message: 'duplicate key value violates unique constraint' },
              });
            }
            watchHistory.set(key, { id: `wh-${watchHistory.size + 1}`, ...payload });
            return Promise.resolve({ data: null, error: null });
          },
        };
      }

      throw new Error(`Unexpected table in mock client: ${table}`);
    },
  };

  return {
    client: client as unknown as SupabaseClient<Database>,
    logs,
    watchlists,
    watchHistory,
  };
}

import { DEMO_MOVIES } from '../data/movies';

const ADMIN_ONLY_MOVIE_COLS = new Set([
  'access_type',
  'video_url',
  'trailer_url',
  'is_published',
  'is_demo_content',
]);

function makeExtendedMockClient(
  role: 'user' | 'editor' | 'admin',
  opts?: { failGenreInsert?: boolean }
) {
  const ops: OpLog[] = [];
  const moviesMap = new Map<string, Record<string, unknown>>();
  const movieGenres = new Map<string, Set<string>>();
  const rolesRows: Array<{ user_id: string; role: 'user' | 'editor' | 'admin'; granted_by: string | null }> = [
    { user_id: 'admin-1', role: 'admin', granted_by: null },
    { user_id: 'editor-1', role: 'editor', granted_by: 'admin-1' },
    { user_id: 'user-1', role: 'user', granted_by: null },
  ];

  const client = {
    from(table: string) {
      if (table === 'movies') {
        return {
          insert(payload: Record<string, unknown>) {
            ops.push({ table, op: 'insert', payload });
            if (role === 'user') {
              return Promise.resolve({ data: null, error: { code: '42501', message: 'row-level security policy violation' } });
            }
            if (role === 'editor') {
              if (
                payload.access_type !== 'FREE' ||
                payload.video_url !== null ||
                payload.trailer_url !== null ||
                payload.is_published !== false ||
                payload.is_demo_content !== true
              ) {
                return Promise.resolve({
                  data: null,
                  error: { code: 'P0001', message: 'Only administrators can set privileged movie fields.' },
                });
              }
            }
            moviesMap.set(String(payload.id), { ...payload });
            return Promise.resolve({ data: null, error: null });
          },
          update(payload: Record<string, unknown>) {
            return {
              eq(_col: string, id: unknown) {
                ops.push({ table, op: 'update', payload, filters: { id } });
                if (role === 'editor') {
                  const touched = Object.keys(payload).filter((k) => ADMIN_ONLY_MOVIE_COLS.has(k));
                  if (touched.length > 0) {
                    return Promise.resolve({
                      data: null,
                      error: { code: 'P0001', message: `Editor cannot modify ${touched.join(', ')}` },
                    });
                  }
                }
                if (role === 'user') {
                  return Promise.resolve({ data: null, error: { code: '42501', message: 'forbidden' } });
                }
                return Promise.resolve({ data: null, error: null });
              },
            };
          },
          delete() {
            return {
              eq(_col: string, id: unknown) {
                ops.push({ table, op: 'delete', filters: { id } });
                if (role !== 'admin') {
                  return Promise.resolve({ data: null, error: { code: '42501', message: 'Only admins can delete movies' } });
                }
                moviesMap.delete(String(id));
                return Promise.resolve({ data: null, error: null });
              },
            };
          },
        };
      }

      if (table === 'movie_genres') {
        return {
          select() {
            return {
              eq(_col: string, movieId: string) {
                const existing = Array.from(movieGenres.get(movieId) ?? []);
                return Promise.resolve({
                  data: existing.map((genre_id) => ({ genre_id })),
                  error: null,
                });
              },
            };
          },
          insert(payload: Array<{ movie_id: string; genre_id: string }>) {
            ops.push({ table, op: 'insert', payload: { count: payload.length } });
            if (opts?.failGenreInsert) {
              return Promise.resolve({
                data: null,
                error: { code: '23503', message: 'invalid genre foreign key' },
              });
            }
            for (const row of payload) {
              const set = movieGenres.get(row.movie_id) ?? new Set<string>();
              set.add(row.genre_id);
              movieGenres.set(row.movie_id, set);
            }
            return Promise.resolve({ data: null, error: null });
          },
          delete() {
            return {
              eq(_col: string, movieId: string) {
                return {
                  in(_col2: string, genres: string[]) {
                    ops.push({ table, op: 'delete', filters: { movie_id: movieId, genres } });
                    const set = movieGenres.get(movieId);
                    if (set) {
                      for (const g of genres) set.delete(g);
                    }
                    return Promise.resolve({ data: null, error: null });
                  },
                };
              },
            };
          },
        };
      }

      if (table === 'watchlists' || table === 'watch_history') {
        return {
          delete() {
            return {
              eq(_col: string, userId: unknown) {
                ops.push({ table, op: 'delete', filters: { user_id: userId } });
                return Promise.resolve({ data: null, error: null });
              },
            };
          },
        };
      }

      if (table === 'profiles') {
        return {
          select() {
            return {
              order() {
                if (role !== 'admin') {
                  return Promise.resolve({
                    data: [{ id: 'user-1', full_name: 'Self', preferred_language: 'assamese', created_at: '2026-12-29T00:00:00Z' }],
                    error: null,
                  });
                }
                return Promise.resolve({
                  data: [
                    { id: 'admin-1', full_name: 'Admin User', preferred_language: 'english', created_at: '2026-12-29T00:00:00Z' },
                    { id: 'editor-1', full_name: 'Editor User', preferred_language: 'hindi', created_at: '2026-12-29T00:00:00Z' },
                    { id: 'user-1', full_name: 'Viewer User', preferred_language: 'assamese', created_at: '2026-12-29T00:00:00Z' },
                  ],
                  error: null,
                });
              },
            };
          },
        };
      }

      if (table === 'user_roles') {
        return {
          select() {
            return Promise.resolve({ data: rolesRows, error: null });
          },
          upsert(payload: { user_id: string; role: 'user' | 'editor' | 'admin'; granted_by: string | null }, options?: Record<string, unknown>) {
            ops.push({ table, op: 'upsert', payload, options });
            if (role !== 'admin') {
              return Promise.resolve({ data: null, error: { code: '42501', message: 'admin only' } });
            }
            if (!rolesRows.some((r) => r.user_id === payload.user_id && r.role === payload.role)) {
              rolesRows.push(payload);
            }
            return Promise.resolve({ data: null, error: null });
          },
          delete() {
            const filters: Record<string, unknown> = {};
            const chain = {
              eq(col: string, val: unknown) {
                filters[col] = val;
                if ('user_id' in filters && 'role' in filters) {
                  ops.push({ table, op: 'delete', filters: { ...filters } });
                  if (role !== 'admin') {
                    return Promise.resolve({ data: null, error: { code: '42501', message: 'admin only' } });
                  }
                  const adminCount = rolesRows.filter((r) => r.role === 'admin').length;
                  if (filters.role === 'admin' && adminCount <= 1) {
                    return Promise.resolve({
                      data: null,
                      error: { code: 'P0001', message: 'Cannot remove or demote the last administrator account.' },
                    });
                  }
                  return Promise.resolve({ data: null, error: null });
                }
                return chain;
              },
            };
            return chain;
          },
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    },
  };

  return {
    client: client as unknown as SupabaseClient<Database>,
    ops,
    moviesMap,
    movieGenres,
    rolesRows,
  };
}

describe('supabaseRepository Stage 2B role-scoped operations', () => {
  it('enforces draft & metadata-only payloads for editor movie creation and updates', async () => {
    const { client, ops } = makeExtendedMockClient('editor');
    const repo = createSupabaseRepository(client);
    const attempt = {
      ...DEMO_MOVIES[0],
      id: 'as-editor-draft',
      accessType: 'PREMIUM' as const,
      isPublished: true,
      isDemoContent: false,
      videoUrl: 'https://cdn.example.com/illegal.m3u8',
      trailerUrl: 'https://cdn.example.com/trailer.m3u8',
    };

    const createRes = await repo.createMovieEditor(attempt, 'editor-1');
    assert.equal(createRes.ok, true);
    assert.equal(ops[0].payload?.access_type, 'FREE');
    assert.equal(ops[0].payload?.is_published, false);
    assert.equal(ops[0].payload?.is_demo_content, true);
    assert.equal(ops[0].payload?.video_url, null);
    assert.equal(ops[0].payload?.trailer_url, null);

    const updateRes = await repo.updateMovieEditor(attempt);
    assert.equal(updateRes.ok, true);
    const updateOp = ops.find((o) => o.table === 'movies' && o.op === 'update');
    assert.ok(updateOp?.payload);
    for (const restricted of ADMIN_ONLY_MOVIE_COLS) {
      assert.equal(restricted in (updateOp.payload ?? {}), false);
    }
  });

  it('allows admin full movie CRUD and user role management while propagating last-admin block', async () => {
    const { client, ops } = makeExtendedMockClient('admin');
    const repo = createSupabaseRepository(client);

    const createRes = await repo.createMovieAdmin(
      { ...DEMO_MOVIES[0], id: 'as-admin-title', isPublished: true },
      'admin-1'
    );
    assert.equal(createRes.ok, true);

    const delRes = await repo.deleteMovieAdmin('as-admin-title');
    assert.equal(delRes.ok, true);

    const usersRes = await repo.fetchAdminUsers();
    assert.equal(usersRes.ok, true);
    if (usersRes.ok) {
      assert.equal(usersRes.data.length, 3);
      assert.deepEqual(usersRes.data[0].roles, ['admin']);
    }

    const grantRes = await repo.grantUserRole('user-1', 'editor', 'admin-1');
    assert.equal(grantRes.ok, true);
    const grantOp = ops.find((o) => o.table === 'user_roles' && o.op === 'upsert');
    assert.deepEqual(grantOp?.options, { onConflict: 'user_id,role', ignoreDuplicates: true });

    const lastAdminRes = await repo.revokeUserRole('admin-1', 'admin');
    assert.equal(lastAdminRes.ok, false);
    if (!lastAdminRes.ok) {
      assert.match(lastAdminRes.message, /last administrator/i);
    }

    assert.equal((await repo.clearWatchlist('user-1')).ok, true);
    assert.equal((await repo.clearWatchHistory('user-1')).ok, true);
  });

  it('rolls back admin movie creation when genre linking fails and preserves genres on update failure', async () => {
    const createFail = makeExtendedMockClient('admin', { failGenreInsert: true });
    const createRepo = createSupabaseRepository(createFail.client);
    const res = await createRepo.createMovieAdmin(
      { ...DEMO_MOVIES[0], id: 'as-orphan-check', genre: ['Drama', 'Drama'] },
      'admin-1'
    );
    assert.equal(res.ok, false);
    assert.equal(createFail.moviesMap.has('as-orphan-check'), false);
    assert.ok(createFail.ops.some((o) => o.table === 'movies' && o.op === 'delete'));

    // Seed an existing movie + genre, then fail adding a new genre on update:
    // existing genre links MUST remain intact because insert runs before delete.
    const updateFail = makeExtendedMockClient('editor', { failGenreInsert: true });
    updateFail.movieGenres.set('as-editor-safe', new Set(['Drama']));
    const updateRepo = createSupabaseRepository(updateFail.client);
    const updRes = await updateRepo.updateMovieEditor({
      ...DEMO_MOVIES[0],
      id: 'as-editor-safe',
      genre: ['Mystery'],
    });
    assert.equal(updRes.ok, false);
    assert.deepEqual(Array.from(updateFail.movieGenres.get('as-editor-safe') ?? []), ['Drama']);
  });
});

describe('supabaseRepository write compatibility', () => {
  it('handles unconfigured (null) client gracefully', async () => {
    const repo = createSupabaseRepository(null);
    const r1 = await repo.addToWatchlist('u1', 'as-river-of-dawn');
    assert.equal(r1.ok, false);
    if (!r1.ok) assert.equal(r1.status, 'not_configured');
  });

  it('adds duplicate bookmarks using ignoreDuplicates without requiring UPDATE grant', async () => {
    const { client, logs, watchlists } = makeMockClient();
    const repo = createSupabaseRepository(client);

    const first = await repo.addToWatchlist('user-1', 'as-river-of-dawn');
    const duplicate = await repo.addToWatchlist('user-1', 'as-river-of-dawn');

    assert.equal(first.ok, true);
    assert.equal(duplicate.ok, true);
    assert.equal(watchlists.size, 1);
    assert.equal(logs.length, 2);
    for (const entry of logs) {
      assert.equal(entry.table, 'watchlists');
      assert.equal(entry.op, 'upsert');
      assert.deepEqual(entry.options, {
        onConflict: 'user_id,movie_id',
        ignoreDuplicates: true,
      });
    }
  });

  it('uses explicit UPDATE -> INSERT -> UPDATE respecting watch_history column-level grants', async () => {
    const { client, logs, watchHistory } = makeMockClient();
    const repo = createSupabaseRepository(client);

    // First play: UPDATE returns null -> INSERT runs
    const first = await repo.upsertWatchProgress('user-1', {
      movieId: 'as-river-of-dawn',
      progressSeconds: 120,
      durationSeconds: 7200,
    });
    assert.equal(first.ok, true);
    assert.equal(watchHistory.size, 1);
    assert.equal(logs[0].op, 'update');
    assert.equal(logs[1].op, 'insert');

    // Repeated progress update: UPDATE matches row -> no INSERT
    const second = await repo.upsertWatchProgress('user-1', {
      movieId: 'as-river-of-dawn',
      progressSeconds: 6900, // >= 95% of 7200 -> completed = true
      durationSeconds: 7200,
    });
    assert.equal(second.ok, true);
    assert.equal(logs.length, 3);
    assert.equal(logs[2].op, 'update');
    assert.deepEqual(
      Object.keys(logs[2].payload ?? {}).sort(),
      ['completed', 'duration_seconds', 'last_watched_at', 'progress_seconds']
    );

    const saved = watchHistory.get('user-1:as-river-of-dawn');
    assert.equal(saved?.progress_seconds, 6900);
    assert.equal(saved?.completed, true);

    // Clamping check: progress > duration clamps to duration
    const clamped = await repo.upsertWatchProgress('user-1', {
      movieId: 'as-river-of-dawn',
      progressSeconds: 9999,
      durationSeconds: 7200,
    });
    assert.equal(clamped.ok, true);
    assert.equal(watchHistory.get('user-1:as-river-of-dawn')?.progress_seconds, 7200);
  });

  it('retries UPDATE cleanly when concurrent first-play INSERT hits 23505', async () => {
    const { client, logs, watchHistory } = makeMockClient({ simulateFirstInsert23505Once: true });
    const repo = createSupabaseRepository(client);

    const res = await repo.upsertWatchProgress('user-1', {
      movieId: 'hi-rain-over-colaba',
      progressSeconds: 45,
      durationSeconds: 6000,
    });

    assert.equal(res.ok, true);
    assert.deepEqual(
      logs.map((l) => l.op),
      ['update', 'insert', 'update']
    );
    assert.equal(watchHistory.get('user-1:hi-rain-over-colaba')?.progress_seconds, 45);
    assert.deepEqual(
      Object.keys(logs[2].payload ?? {}).sort(),
      ['completed', 'duration_seconds', 'last_watched_at', 'progress_seconds']
    );
  });

  it('prevents a lagging tab from overwriting newer watch progress (direct & 23505 race)', async () => {
    const { client, watchHistory } = makeMockClient();
    const repo = createSupabaseRepository(client);

    await repo.upsertWatchProgress('user-1', {
      movieId: 'as-river-of-dawn',
      progressSeconds: 1800,
      durationSeconds: 7200,
    });
    // Lagging tab reports older position (300s)
    const stale = await repo.upsertWatchProgress('user-1', {
      movieId: 'as-river-of-dawn',
      progressSeconds: 300,
      durationSeconds: 7200,
    });
    assert.equal(stale.ok, true);
    assert.equal(watchHistory.get('user-1:as-river-of-dawn')?.progress_seconds, 1800);

    // Concurrent race where another tab inserted 900s before our 120s write
    const race = makeMockClient({ simulateFirstInsert23505Once: true, raceProgressSeconds: 900 });
    const raceRepo = createSupabaseRepository(race.client);
    const raceRes = await raceRepo.upsertWatchProgress('user-1', {
      movieId: 'hi-rain-over-colaba',
      progressSeconds: 120,
      durationSeconds: 6000,
    });
    assert.equal(raceRes.ok, true);
    assert.equal(race.watchHistory.get('user-1:hi-rain-over-colaba')?.progress_seconds, 900);
  });
});
