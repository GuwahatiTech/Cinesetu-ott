import type { AuthChangeEvent, Session, SupabaseClient, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AppRole, Database, ProfileRow } from '../types/database';
import type { LanguageCode } from '../types';
import { buildSameOriginRedirectUrl } from './supabaseMappers';

export type AuthResult<T = undefined> =
  | { ok: true; status: 'ok'; data: T; message?: string }
  | { ok: false; status: 'not_configured' | 'error'; message: string };

export type UserRolesResult =
  | { ok: true; roles: AppRole[] }
  | { ok: false; status: 'not_configured' | 'error'; message: string };

export interface VerifiedUserAndRolesResult {
  user: User | null;
  roles: AppRole[];
  expiredOrInvalid: boolean;
  roleError: string | null;
}

const NOT_CONFIGURED_MESSAGE =
  'Supabase authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and apply the reviewed migrations first.';

function toErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    const msg = err.message.trim();
    if (msg) return msg;
  }
  return fallback;
}

/**
 * Factory for the Supabase auth service. Keeping the client injectable allows
 * deterministic unit testing of role-fetch error handling, verification, and
 * offline/failed logout recovery without connecting to production Supabase.
 */
export function createAuthService(
  client: SupabaseClient<Database> | null,
  configured: boolean
) {
  return {
    isConfigured(): boolean {
      return configured && client !== null;
    },

    async signInWithEmail(
      email: string,
      password: string
    ): Promise<AuthResult<{ session: Session | null; user: User | null }>> {
      if (!client) {
        return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
      }
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        return { ok: false, status: 'error', message: error.message };
      }
      return {
        ok: true,
        status: 'ok',
        data: { session: data.session, user: data.user },
      };
    },

    /**
     * Registers a standard user account.
     * SECURITY: Never passes role or admin flags in signup metadata.
     * The database trigger `handle_new_user()` always assigns the default `'user'` role.
     */
    async signUpWithEmail(input: {
      email: string;
      password: string;
      fullName: string;
      preferredLanguage: LanguageCode;
    }): Promise<AuthResult<{ needsEmailConfirmation: boolean; user: User | null }>> {
      if (!client) {
        return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
      }
      const redirectTo =
        typeof window !== 'undefined'
          ? buildSameOriginRedirectUrl(window.location.origin, '/login')
          : undefined;

      const { data, error } = await client.auth.signUp({
        email: input.email.trim().toLowerCase(),
        password: input.password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            full_name: input.fullName.trim().slice(0, 120),
            preferred_language: input.preferredLanguage,
          },
        },
      });

      if (error) {
        return { ok: false, status: 'error', message: error.message };
      }
      return {
        ok: true,
        status: 'ok',
        data: {
          user: data.user,
          needsEmailConfirmation: data.session === null,
        },
        message:
          data.session === null
            ? 'Account created. Please verify your email before signing in.'
            : 'Account created and signed in.',
      };
    },

    async requestPasswordReset(email: string): Promise<AuthResult<null>> {
      if (!client) {
        return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
      }
      const redirectTo =
        typeof window !== 'undefined'
          ? buildSameOriginRedirectUrl(window.location.origin, '/login')
          : undefined;

      const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo,
      });
      if (error) {
        return { ok: false, status: 'error', message: error.message };
      }
      return {
        ok: true,
        status: 'ok',
        data: null,
        message: 'If an account exists for that email, a password reset link has been sent.',
      };
    },

    /**
     * Attempts remote session revocation first. If remote revocation fails due
     * to a network or server error, falls back to local sign-out so cached
     * tokens are still purged from the browser.
     */
    async signOut(): Promise<AuthResult<null> & { localCleared?: boolean }> {
      if (!client) {
        return {
          ok: false,
          status: 'not_configured',
          message: NOT_CONFIGURED_MESSAGE,
          localCleared: true,
        };
      }

      try {
        const { error } = await client.auth.signOut();
        if (!error) {
          return { ok: true, status: 'ok', data: null, localCleared: true };
        }
        let localCleared = false;
        try {
          const localRes = await client.auth.signOut({ scope: 'local' });
          localCleared = !localRes.error;
        } catch {
          localCleared = false;
        }
        return {
          ok: false,
          status: 'error',
          localCleared,
          message: `Signed out locally, but remote session revocation failed: ${error.message}`,
        };
      } catch (err) {
        let localCleared = false;
        try {
          const localRes = await client.auth.signOut({ scope: 'local' });
          localCleared = !localRes.error;
        } catch {
          localCleared = false;
        }
        return {
          ok: false,
          status: 'error',
          localCleared,
          message: `Signed out locally, but remote session revocation failed: ${toErrorMessage(
            err,
            'Network error.'
          )}`,
        };
      }
    },

    async getCurrentSession(): Promise<Session | null> {
      if (!client) return null;
      try {
        const { data, error } = await client.auth.getSession();
        if (error) return null;
        return data.session;
      } catch {
        return null;
      }
    },

    async getCurrentProfile(userId: string): Promise<ProfileRow | null> {
      if (!client) return null;
      try {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();
        if (error) return null;
        return data;
      } catch {
        return null;
      }
    },

    /**
     * Discriminated read-only role fetch from `public.user_roles`.
     * Distinguishes database/network failures from a valid user with no staff roles.
     * Authorization remains fail-closed: callers never grant access on `!ok`.
     */
    async getCurrentUserRoles(userId: string): Promise<UserRolesResult> {
      if (!client) {
        return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
      }
      try {
        const { data, error } = await client
          .from('user_roles')
          .select('role')
          .eq('user_id', userId);
        if (error) {
          return {
            ok: false,
            status: 'error',
            message: error.message || 'Unable to verify account roles from the database.',
          };
        }
        if (!data) {
          return {
            ok: false,
            status: 'error',
            message: 'Role verification returned an empty response from the database.',
          };
        }
        return { ok: true, roles: data.map((row) => row.role) };
      } catch (err) {
        return {
          ok: false,
          status: 'error',
          message: toErrorMessage(err, 'Network error while verifying account roles.'),
        };
      }
    },

    /**
     * Verifies the active JWT with Supabase Auth (`getUser()`) rather than relying
     * solely on cached local session state, then fetches the user's DB roles from
     * `public.user_roles` with explicit error discrimination.
     */
    async getVerifiedUserAndRoles(): Promise<VerifiedUserAndRolesResult> {
      if (!client) {
        return { user: null, roles: [], expiredOrInvalid: true, roleError: null };
      }
      try {
        const { data, error } = await client.auth.getUser();
        if (error || !data.user) {
          return { user: null, roles: [], expiredOrInvalid: true, roleError: null };
        }
        const rolesRes = await this.getCurrentUserRoles(data.user.id);
        if (!rolesRes.ok) {
          return {
            user: data.user,
            roles: [],
            expiredOrInvalid: false,
            roleError: rolesRes.message,
          };
        }
        return {
          user: data.user,
          roles: rolesRes.roles,
          expiredOrInvalid: false,
          roleError: null,
        };
      } catch (err) {
        return {
          user: null,
          roles: [],
          expiredOrInvalid: false,
          roleError: toErrorMessage(err, 'Network error while verifying your session.'),
        };
      }
    },

    onAuthStateChange(
      handler: (event: AuthChangeEvent, session: Session | null) => void
    ): () => void {
      if (!client) return () => {};
      const { data } = client.auth.onAuthStateChange(handler);
      return () => data.subscription.unsubscribe();
    },
  };
}

export const authService = createAuthService(supabase, isSupabaseConfigured);
