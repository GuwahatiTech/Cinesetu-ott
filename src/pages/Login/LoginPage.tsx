import { useState, type FormEvent } from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { isSupabaseConfigured } from '../../lib/supabase';
import { authService } from '../../services/authService';
import { sanitizeNextPath } from '../../utils/authz';
import { validateEmail, validatePassword } from '../../utils/catalog';

const REASON_MESSAGES: Record<string, string> = {
  auth_required: 'Sign in with an authorized editor or administrator account to access the Admin Console.',
  session_expired: 'Your session expired. Please sign in again to continue.',
  supabase_required:
    'The Admin Console requires a verified Supabase Auth session and database roles. It is locked until Supabase is configured and migrations are applied.',
};

interface LoginPageProps {
  onNavigate: (path: string) => void;
  nextPath?: string | null;
  noticeReason?: string | null;
}

export function LoginPage({ onNavigate, nextPath, noticeReason }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const safeNext = sanitizeNextPath(nextPath, '/profile');
  const reasonBanner = noticeReason ? REASON_MESSAGES[noticeReason] : undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    if (emailErr || passErr) {
      setErrors({ email: emailErr ?? undefined, password: passErr ?? undefined });
      setAuthError(null);
      setSubmittedNotice(false);
      return;
    }

    setErrors({});
    setAuthError(null);

    if (!isSupabaseConfigured) {
      setSubmittedNotice(true);
      return;
    }

    setIsSubmitting(true);
    const result = await authService.signInWithEmail(email, password);
    setIsSubmitting(false);

    if (!result.ok) {
      setAuthError(result.message);
      return;
    }
    onNavigate(safeNext);
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md flex-col justify-center px-4 pt-24 pb-16">
      <div className="rounded-xl border border-[#262626] bg-[#141414] p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <Logo />
          <h1 className="font-display text-2xl font-bold text-white pt-2">Sign in</h1>
          <p className="text-xs text-[#a3a3a3]">
            {isSupabaseConfigured
              ? 'Sign in with your CineSetu account to sync preferences.'
              : 'Demo-local storefront active. Configure Supabase Auth to sign in and unlock role-protected screens.'}
          </p>
        </div>

        {reasonBanner && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-950/25 p-3 text-xs leading-relaxed text-amber-100">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <p>{reasonBanner}</p>
          </div>
        )}

        {authError && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs leading-relaxed text-red-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <p>{authError}</p>
          </div>
        )}

        {submittedNotice && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-950/25 p-3 text-xs leading-relaxed text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <div>
              <p className="font-semibold">Validation Passed — Backend Not Connected</p>
              <p className="mt-0.5 text-amber-200/85">
                You are not authenticated yet. Stage 1 intentionally never fakes signed-in
                sessions. Explore the demo Profile view to preview account layouts.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/profile')}
                className="mt-2 font-medium underline underline-offset-2 text-white cursor-pointer"
              >
                Open Demo Profile →
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-[#d4d4d4]">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white placeholder:text-[#6b6b6b] focus:border-[#dc2626] focus:outline-none"
            />
            {errors.email && <p className="text-xs text-red-400">{errors.email}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-medium text-[#d4d4d4]">
                Password
              </label>
              <button
                type="button"
                onClick={() => onNavigate('/forgot-password')}
                className="text-xs text-[#a3a3a3] hover:text-white cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white placeholder:text-[#6b6b6b] focus:border-[#dc2626] focus:outline-none"
            />
            {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-[#dc2626] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting
              ? 'Signing in…'
              : isSupabaseConfigured
                ? 'Sign In'
                : 'Validate Sign In (Demo)'}
          </button>
        </form>

        <p className="text-center text-xs text-[#a3a3a3]">
          New to CineSetu?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="font-medium text-white hover:text-[#dc2626] cursor-pointer"
          >
            {isSupabaseConfigured ? 'Create account' : 'Create account UI'}
          </button>
        </p>
      </div>
    </div>
  );
}
