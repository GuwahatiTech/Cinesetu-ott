import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AppRole, ProfileRow } from '../types/database';
import type { LanguageCode } from '../types';
import { buildSameOriginRedirectUrl } from './supabaseMappers';

export type AuthResult<T = undefined> =
  | { ok: true; status: 'ok'; data: T; message?: string }
  | { ok: false; status: 'not_configured' | 'error'; message: string };

const NOT_CONFIGURED_MESSAGE =
  'Supabase authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and apply the reviewed migrations first.';

export const authService = {
  isConfigured(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async signInWithEmail(
    email: string,
    password: string
  ): Promise<AuthResult<{ session: Session | null; user: User | null }>> {
    if (!supabase) {
      return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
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
    if (!supabase) {
      return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
    }
    const redirectTo =
      typeof window !== 'undefined'
        ? buildSameOriginRedirectUrl(window.location.origin, '/login')
        : undefined;

    const { data, error } = await supabase.auth.signUp({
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
    if (!supabase) {
      return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
    }
    const redirectTo =
      typeof window !== 'undefined'
        ? buildSameOriginRedirectUrl(window.location.origin, '/login')
        : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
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

  async signOut(): Promise<AuthResult<null>> {
    if (!supabase) {
      return { ok: false, status: 'not_configured', message: NOT_CONFIGURED_MESSAGE };
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { ok: false, status: 'error', message: error.message };
    }
    return { ok: true, status: 'ok', data: null };
  },

  async getCurrentSession(): Promise<Session | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session;
  },

  async getCurrentProfile(userId: string): Promise<ProfileRow | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) return null;
    return data;
  },

  /**
   * Read-only role fetch. Authorization is strictly enforced by Supabase RLS
   * on the server — this list is for UI navigation hints only.
   */
  async getCurrentUserRoles(userId: string): Promise<AppRole[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    if (error || !data) return [];
    return data.map((row) => row.role);
  },

  onAuthStateChange(
    handler: (event: AuthChangeEvent, session: Session | null) => void
  ): () => void {
    if (!supabase) return () => {};
    const { data } = supabase.auth.onAuthStateChange(handler);
    return () => data.subscription.unsubscribe();
  },
};
