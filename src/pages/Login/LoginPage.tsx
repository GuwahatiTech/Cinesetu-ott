import { useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { validateEmail, validatePassword } from '../../utils/catalog';

export function LoginPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    if (emailErr || passErr) {
      setErrors({ email: emailErr ?? undefined, password: passErr ?? undefined });
      setSubmittedNotice(false);
      return;
    }
    setErrors({});
    setSubmittedNotice(true);
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md flex-col justify-center px-4 pt-24 pb-16">
      <div className="rounded-xl border border-[#262626] bg-[#141414] p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <Logo />
          <h1 className="font-display text-2xl font-bold text-white pt-2">Sign in</h1>
          <p className="text-xs text-[#a3a3a3]">
            Frontend demonstration form. Real user authentication is planned for Stage 2 via
            Supabase.
          </p>
        </div>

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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white placeholder:text-[#6b6b6b] focus:border-[#dc2626] focus:outline-none"
            />
            {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
          </div>

          <button
            type="submit"
            className="w-full rounded-md bg-[#dc2626] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] cursor-pointer"
          >
            Validate Sign In (Demo)
          </button>
        </form>

        <p className="text-center text-xs text-[#a3a3a3]">
          New to CineSetu?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="font-medium text-white hover:text-[#dc2626] cursor-pointer"
          >
            Create account UI
          </button>
        </p>
      </div>
    </div>
  );
}
