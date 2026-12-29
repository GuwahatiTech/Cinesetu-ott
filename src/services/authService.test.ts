import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '../types/database';
import { createAuthService } from './authService';

function makeMockAuthClient(opts: {
  getUserResult?: { data: { user: User | null }; error: { message: string } | null };
  rolesResult?: { data: Array<{ role: 'user' | 'editor' | 'admin' }> | null; error: { message: string } | null };
  rolesThrow?: Error;
  signOutError?: { message: string } | null;
  signOutThrow?: Error;
  localSignOutError?: { message: string } | null;
}) {
  const signOutCalls: Array<{ scope?: string } | undefined> = [];

  const client = {
    auth: {
      async getUser() {
        return (
          opts.getUserResult ?? {
            data: { user: { id: 'user-1', email: 'u@example.com' } as User },
            error: null,
          }
        );
      },
      async signOut(params?: { scope?: string }) {
        signOutCalls.push(params);
        if (params?.scope === 'local') {
          return { error: opts.localSignOutError ?? null };
        }
        if (opts.signOutThrow) {
          throw opts.signOutThrow;
        }
        return { error: opts.signOutError ?? null };
      },
    },
    from(table: string) {
      if (table === 'user_roles') {
        return {
          select() {
            return {
              async eq() {
                if (opts.rolesThrow) {
                  throw opts.rolesThrow;
                }
                return opts.rolesResult ?? { data: [], error: null };
              },
            };
          },
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  };

  return {
    client: client as unknown as SupabaseClient<Database>,
    signOutCalls,
  };
}

describe('authService Phase 2 role-fetch discrimination and reliable logout', () => {
  it('distinguishes valid empty roles from database errors and thrown network errors', async () => {
    const emptyOk = createAuthService(
      makeMockAuthClient({ rolesResult: { data: [], error: null } }).client,
      true
    );
    const rEmpty = await emptyOk.getCurrentUserRoles('user-1');
    assert.deepEqual(rEmpty, { ok: true, roles: [] });

    const dbErr = createAuthService(
      makeMockAuthClient({ rolesResult: { data: null, error: { message: 'connection refused' } } })
        .client,
      true
    );
    const rDbErr = await dbErr.getCurrentUserRoles('user-1');
    assert.equal(rDbErr.ok, false);
    if (!rDbErr.ok) {
      assert.equal(rDbErr.status, 'error');
      assert.match(rDbErr.message, /connection refused/);
    }

    const netErr = createAuthService(
      makeMockAuthClient({ rolesThrow: new Error('fetch failed') }).client,
      true
    );
    const rNetErr = await netErr.getCurrentUserRoles('user-1');
    assert.equal(rNetErr.ok, false);
    if (!rNetErr.ok) {
      assert.equal(rNetErr.status, 'error');
      assert.match(rNetErr.message, /fetch failed/);
    }
  });

  it('fails closed in getVerifiedUserAndRoles when JWT is valid but role lookup fails', async () => {
    const svc = createAuthService(
      makeMockAuthClient({
        rolesResult: { data: null, error: { message: 'user_roles unavailable' } },
      }).client,
      true
    );
    const res = await svc.getVerifiedUserAndRoles();
    assert.equal(res.expiredOrInvalid, false);
    assert.equal(res.user?.id, 'user-1');
    assert.deepEqual(res.roles, []);
    assert.equal(res.roleError, 'user_roles unavailable');
  });

  it('marks expiredOrInvalid when getUser() fails', async () => {
    const svc = createAuthService(
      makeMockAuthClient({
        getUserResult: { data: { user: null }, error: { message: 'JWT expired' } },
      }).client,
      true
    );
    const res = await svc.getVerifiedUserAndRoles();
    assert.equal(res.expiredOrInvalid, true);
    assert.equal(res.user, null);
    assert.deepEqual(res.roles, []);
    assert.equal(res.roleError, null);
  });

  it('falls back to local sign-out when remote revocation fails or throws', async () => {
    const errMock = makeMockAuthClient({ signOutError: { message: '503 Service Unavailable' } });
    const errSvc = createAuthService(errMock.client, true);
    const r1 = await errSvc.signOut();
    assert.equal(r1.ok, false);
    assert.equal(r1.localCleared, true);
    assert.equal(errMock.signOutCalls.length, 2);
    assert.equal(errMock.signOutCalls[1]?.scope, 'local');

    const throwMock = makeMockAuthClient({ signOutThrow: new Error('network offline') });
    const throwSvc = createAuthService(throwMock.client, true);
    const r2 = await throwSvc.signOut();
    assert.equal(r2.ok, false);
    assert.equal(r2.localCleared, true);
    assert.equal(throwMock.signOutCalls.length, 2);
    assert.equal(throwMock.signOutCalls[1]?.scope, 'local');
    assert.match(r2.message, /network offline/);

    const okMock = makeMockAuthClient({});
    const okSvc = createAuthService(okMock.client, true);
    const r3 = await okSvc.signOut();
    assert.equal(r3.ok, true);
    assert.equal(r3.localCleared, true);
    assert.equal(okMock.signOutCalls.length, 1);
  });
});
