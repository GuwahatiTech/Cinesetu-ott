import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { LANGUAGES } from '../../data/languages';
import { isSupabaseConfigured } from '../../lib/supabase';
import { authService } from '../../services/authService';
import type { LanguageCode } from '../../types';
import { validateEmail, validatePassword } from '../../utils/catalog';

export function RegisterPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [preferredLang, setPreferredLang] = useState<LanguageCode>('assamese');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Full name is required.';
    const emailErr = validateEmail(email);
    if (emailErr) next.email = emailErr;
    const passErr = validatePassword(password);
    if (passErr) next.password = passErr;
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';

    setErrors(next);
    setAuthError(null);
    setSuccessMessage(null);

    if (Object.keys(next).length > 0) {
      setSubmittedNotice(false);
      return;
    }

    if (!isSupabaseConfigured) {
      setSubmittedNotice(true);
      return;
    }

    setIsSubmitting(true);
    const result = await authService.signUpWithEmail({
      email,
      password,
      fullName: name,
      preferredLanguage: preferredLang,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      setAuthError(result.message);
      return;
    }

    setSuccessMessage(
      result.message ?? 'Account created. Please check your email to verify your address.'
    );
    if (!result.data.needsEmailConfirmation) {
      onNavigate('/profile');
    }
  };

  return (
    <div className="mx-auto flex min-h-[84vh] max-w-md flex-col justify-center px-4 pt-24 pb-16">
      <div className="rounded-xl border border-[#262626] bg-[#141414] p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <Logo />
          <h1 className="font-display text-2xl font-bold text-white pt-2">Create account</h1>
          <p className="text-xs text-[#a3a3a3]">
            {isSupabaseConfigured
              ? 'Create your standard viewer account. Email verification may be required.'
              : 'Stage 1 registration interface only. No accounts are created or persisted until Supabase authentication is connected.'}
          </p>
        </div>

        {authError && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs leading-relaxed text-red-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <p>{authError}</p>
          </div>
        )}

        {successMessage && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs leading-relaxed text-emerald-100">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <p>{successMessage}</p>
          </div>
        )}

        {submittedNotice && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-950/25 p-3 text-xs leading-relaxed text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <p>
              Registration details passed client validation. Backend account creation is reserved
              for Stage 2 (no real user record was created).
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#d4d4d4]">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white placeholder:text-[#6b6b6b] focus:border-[#dc2626] focus:outline-none"
            />
            {errors.name && <p className="text-xs text-red-400">{errors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#d4d4d4]">
              Email address
            </label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-lang" className="block text-xs font-medium text-[#d4d4d4]">
              Preferred cinema language
            </label>
            <select
              id="reg-lang"
              value={preferredLang}
              onChange={(e) => setPreferredLang(e.target.value as LanguageCode)}
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white focus:border-[#dc2626] focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#d4d4d4]">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white placeholder:text-[#6b6b6b] focus:border-[#dc2626] focus:outline-none"
            />
            {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#d4d4d4]">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white placeholder:text-[#6b6b6b] focus:border-[#dc2626] focus:outline-none"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-red-400">{errors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-[#dc2626] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting
              ? 'Creating account…'
              : isSupabaseConfigured
                ? 'Create Account'
                : 'Validate Registration (Demo)'}
          </button>
        </form>

        <p className="text-center text-xs text-[#a3a3a3]">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="font-medium text-white hover:text-[#dc2626] cursor-pointer"
          >
            {isSupabaseConfigured ? 'Sign in' : 'Sign in UI'}
          </button>
        </p>
      </div>
    </div>
  );
}
