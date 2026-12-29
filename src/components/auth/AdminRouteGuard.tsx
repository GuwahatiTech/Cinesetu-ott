import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, LogOut, RefreshCw, ShieldAlert, ShieldOff } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { AdminPage } from '../../pages/Admin/AdminPage';
import { evaluateAdminRouteAccess } from '../../utils/authz';

interface AdminRouteGuardProps {
  onNavigate: (path: string) => void;
}

/**
 * Protects `/admin` using server-verified Supabase authentication and
 * database roles fetched from `public.user_roles`.
 *
 * SECURITY: Never trusts localStorage, demo profiles, user metadata, or
 * client-supplied flags. Fails closed whenever role verification is pending
 * or returns a database/network error. PostgreSQL RLS and triggers remain
 * the authoritative enforcement layer for every database read and write.
 */
export function AdminRouteGuard({ onNavigate }: AdminRouteGuardProps) {
  const {
    isSupabaseConfigured,
    authLoading,
    authSession,
    authUser,
    userRoles,
    userRolesError,
    userRolesVerified,
    refreshAuthContext,
    signOutAccount,
  } = useApp();

  const [verifyingServer, setVerifyingServer] = useState(isSupabaseConfigured);
  const verifiedUserIdRef = useRef<string | null>(null);
  const activeRunIdRef = useRef(0);

  const runVerification = useCallback(
    (showSpinner: boolean) => {
      const runId = ++activeRunIdRef.current;
      if (showSpinner) {
        setVerifyingServer(true);
      }
      void refreshAuthContext().finally(() => {
        if (activeRunIdRef.current === runId) {
          setVerifyingServer(false);
        }
      });
    },
    [refreshAuthContext]
  );

  // Re-verify with Supabase Auth (getUser) + public.user_roles on mount,
  // user switch, or token refresh. Silent background refreshes avoid wiping
  // unsaved form state while still revoking access immediately on failure or
  // role removal.
  useEffect(() => {
    if (!isSupabaseConfigured) {
      verifiedUserIdRef.current = null;
      setVerifyingServer(false);
      return;
    }
    if (authLoading) return;
    const currentUserId = authSession?.user?.id ?? null;
    if (!currentUserId) {
      verifiedUserIdRef.current = null;
      setVerifyingServer(false);
      return;
    }

    const isSameAlreadyVerifiedUser =
      verifiedUserIdRef.current === currentUserId && userRolesVerified && !userRolesError;
    verifiedUserIdRef.current = currentUserId;
    runVerification(!isSameAlreadyVerifiedUser);

    return () => {
      activeRunIdRef.current += 1;
    };
  }, [
    isSupabaseConfigured,
    authLoading,
    authSession?.user?.id,
    authSession?.access_token,
    userRolesVerified,
    userRolesError,
    runVerification,
  ]);

  const decision = evaluateAdminRouteAccess({
    isSupabaseConfigured,
    authLoading: authLoading || verifyingServer,
    session: authSession,
    roles: userRoles,
    roleError: userRolesError,
    roleVerified: userRolesVerified,
  });

  useEffect(() => {
    if (decision.status === 'unauthenticated') {
      const reason = decision.redirectReason ?? 'auth_required';
      onNavigate(`/login?next=/admin&reason=${reason}`);
    }
  }, [decision.status, decision.redirectReason, onNavigate]);

  if (decision.status === 'loading') {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 pt-24 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#dc2626]" aria-hidden="true" />
        <h1 className="mt-4 font-display text-xl font-semibold text-white">
          Verifying access
        </h1>
        <p className="mt-2 text-xs text-[#a3a3a3]">{decision.message}</p>
      </div>
    );
  }

  if (decision.status === 'unauthenticated') {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 pt-24 text-center">
        <div className="w-full rounded-xl border border-[#262626] bg-[#141414] p-7 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-950/40 text-amber-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Sign in required</h1>
          <p className="text-xs leading-relaxed text-[#a3a3a3]">{decision.message}</p>
          <button
            type="button"
            onClick={() =>
              onNavigate(`/login?next=/admin&reason=${decision.redirectReason ?? 'auth_required'}`)
            }
            className="w-full rounded-md bg-[#dc2626] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (decision.status === 'error') {
    return (
      <div
        role="alert"
        className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 pt-24 text-center"
      >
        <div className="w-full rounded-xl border border-amber-500/40 bg-[#141414] p-7 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-950/40 text-amber-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Role verification unavailable
          </h1>
          <p className="text-xs leading-relaxed text-[#cfcfcf]">
            We could not verify your permissions with the database. Access to the admin console
            remains blocked until verification succeeds.
          </p>
          <p className="rounded-md border border-[#2a2a2a] bg-[#0c0c0c] px-3 py-2 text-xs text-amber-200">
            {decision.message}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => runVerification(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry Verification
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-md border border-[#323232] px-4 py-2 text-xs text-[#e5e5e5] hover:border-white cursor-pointer"
            >
              Return Home
            </button>
            <button
              type="button"
              onClick={() => {
                void signOutAccount().then(() => onNavigate('/login'));
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] px-4 py-2 text-xs text-[#d4d4d4] hover:border-red-500 hover:text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (decision.status === 'forbidden') {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 pt-24 text-center">
        <div className="w-full rounded-xl border border-red-500/35 bg-[#141414] p-7 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-950/40 text-red-400">
            <ShieldOff className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Access Denied</h1>
          <p className="text-xs leading-relaxed text-[#cfcfcf]">{decision.message}</p>
          {authUser?.email && (
            <p className="text-[11px] text-[#8a8a8a]">
              Signed in as <span className="text-[#e5e5e5]">{authUser.email}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-md bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
            >
              Return Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/profile')}
              className="rounded-md border border-[#323232] px-4 py-2 text-xs text-[#e5e5e5] hover:border-white cursor-pointer"
            >
              Open Profile
            </button>
            <button
              type="button"
              onClick={() => {
                void signOutAccount().then(() => onNavigate('/login'));
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] px-4 py-2 text-xs text-[#d4d4d4] hover:border-red-500 hover:text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminPage
      accessLevel={decision.level === 'admin' ? 'admin' : 'editor'}
      onNavigate={onNavigate}
    />
  );
}
