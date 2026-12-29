import type { AppRole } from '../types/database';

export type StaffAccessLevel = 'none' | 'editor' | 'admin';

export type AdminRedirectReason =
  | 'auth_required'
  | 'session_expired'
  | 'supabase_required';

export interface AdminAccessDecision {
  status: 'loading' | 'unauthenticated' | 'forbidden' | 'error' | 'allowed';
  level: StaffAccessLevel;
  redirectReason?: AdminRedirectReason;
  message: string;
}

export interface AdminCapabilities {
  canViewDrafts: boolean;
  canCreateDraftMovie: boolean;
  canEditOrdinaryMetadata: boolean;
  canPublish: boolean;
  canChangeAccessType: boolean;
  canEditMediaUrls: boolean;
  canChangeDemoFlag: boolean;
  canDeleteMovie: boolean;
  canManageRoles: boolean;
  canResetDemoCatalog: boolean;
}

/**
 * Checks whether a Supabase session has expired using its Unix epoch `expires_at` (seconds).
 * Returns true if the session is missing or its expiry timestamp is at or before `nowMs`.
 */
export function isSessionExpired(
  session: { expires_at?: number } | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!session) return true;
  if (typeof session.expires_at !== 'number' || !Number.isFinite(session.expires_at)) {
    return false;
  }
  return session.expires_at * 1000 <= nowMs;
}

/**
 * Computes effective staff access strictly from DB-fetched `public.user_roles` rows.
 * Never reads localStorage, user metadata, email strings, or client flags.
 */
export function deriveAccessLevel(roles: readonly AppRole[] | null | undefined): StaffAccessLevel {
  if (!roles || roles.length === 0) return 'none';
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('editor')) return 'editor';
  return 'none';
}

/**
 * Evaluates whether the current caller may access the `/admin` console.
 * This is a client UX gate; PostgreSQL RLS and triggers remain the real security boundary.
 * Always fails closed when role verification is pending or returns an error.
 */
export function evaluateAdminRouteAccess(input: {
  isSupabaseConfigured: boolean;
  authLoading: boolean;
  session: { expires_at?: number } | null | undefined;
  roles: readonly AppRole[] | null | undefined;
  roleError?: string | null;
  roleVerified?: boolean;
  nowMs?: number;
}): AdminAccessDecision {
  if (!input.isSupabaseConfigured) {
    return {
      status: 'unauthenticated',
      level: 'none',
      redirectReason: 'supabase_required',
      message:
        'Admin Console requires an authenticated Supabase session backed by database roles. Configure Supabase and apply the reviewed migrations first.',
    };
  }

  if (input.authLoading) {
    return {
      status: 'loading',
      level: 'none',
      message: 'Verifying authenticated session and database roles…',
    };
  }

  if (!input.session) {
    return {
      status: 'unauthenticated',
      level: 'none',
      redirectReason: 'auth_required',
      message: 'Sign in with an authorized editor or administrator account to open the console.',
    };
  }

  if (isSessionExpired(input.session, input.nowMs)) {
    return {
      status: 'unauthenticated',
      level: 'none',
      redirectReason: 'session_expired',
      message: 'Your session has expired. Please sign in again to continue.',
    };
  }

  if (input.roleError) {
    return {
      status: 'error',
      level: 'none',
      message: input.roleError,
    };
  }

  if (input.roleVerified === false) {
    return {
      status: 'loading',
      level: 'none',
      message: 'Verifying database roles…',
    };
  }

  const level = deriveAccessLevel(input.roles);
  if (level === 'none') {
    return {
      status: 'forbidden',
      level: 'none',
      message:
        'Access denied. Your account does not hold an editor or administrator role in public.user_roles.',
    };
  }

  return {
    status: 'allowed',
    level,
    message:
      level === 'admin'
        ? 'Verified administrator access.'
        : 'Verified editor access (drafts and ordinary metadata only).',
  };
}

/**
 * Explicit capability matrix mirroring `20261229000100_initial_schema.sql`
 * and `20261229000200_rls_policies.sql`.
 */
export function getAdminCapabilities(level: StaffAccessLevel): AdminCapabilities {
  if (level === 'admin') {
    return {
      canViewDrafts: true,
      canCreateDraftMovie: true,
      canEditOrdinaryMetadata: true,
      canPublish: true,
      canChangeAccessType: true,
      canEditMediaUrls: true,
      canChangeDemoFlag: true,
      canDeleteMovie: true,
      canManageRoles: true,
      canResetDemoCatalog: false,
    };
  }

  if (level === 'editor') {
    return {
      canViewDrafts: true,
      canCreateDraftMovie: true,
      canEditOrdinaryMetadata: true,
      canPublish: false,
      canChangeAccessType: false,
      canEditMediaUrls: false,
      canChangeDemoFlag: false,
      canDeleteMovie: false,
      canManageRoles: false,
      canResetDemoCatalog: false,
    };
  }

  return {
    canViewDrafts: false,
    canCreateDraftMovie: false,
    canEditOrdinaryMetadata: false,
    canPublish: false,
    canChangeAccessType: false,
    canEditMediaUrls: false,
    canChangeDemoFlag: false,
    canDeleteMovie: false,
    canManageRoles: false,
    canResetDemoCatalog: false,
  };
}

/**
 * Strictly accepts empty strings (to use bundled fallback / typographic artwork)
 * or absolute `https://` URLs matching PostgreSQL CHECK constraints.
 * Rejects `http://`, `data:`, `javascript:`, `//protocol-relative`, and `/src/assets/...`.
 */
export function isApprovedHttpsArtworkUrl(raw: string | null | undefined): boolean {
  if (raw === null || raw === undefined) return true;
  const trimmed = raw.trim();
  if (trimmed === '') return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates optional stream/trailer URLs: empty string or valid `https://` URL only.
 */
export function isApprovedHttpsStreamUrl(raw: string | null | undefined): boolean {
  if (raw === null || raw === undefined) return true;
  const trimmed = raw.trim();
  if (trimmed === '') return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Sanitizes post-login redirect paths to prevent open redirects.
 * Allows only known single-slash internal app paths.
 */
export function sanitizeNextPath(rawPath: string | null | undefined, fallback = '/profile'): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  if (/^\/(admin|profile|my-list|movies|english|hindi|assamese|genres|free|premium|pricing|search)?$/.test(trimmed)) {
    return trimmed === '' ? '/' : trimmed;
  }
  return fallback;
}
