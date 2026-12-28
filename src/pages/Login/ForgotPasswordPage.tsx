import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { validateEmail } from '../../utils/catalog';

export function ForgotPasswordPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentDemo, setSentDemo] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    setSentDemo(!err);
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md flex-col justify-center px-4 pt-24 pb-16">
      <div className="rounded-xl border border-[#262626] bg-[#141414] p-7 sm:p-8 space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="inline-flex items-center gap-1.5 text-xs text-[#a3a3a3] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Login
        </button>

        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-white">Reset password</h1>
          <p className="text-xs leading-relaxed text-[#a3a3a3]">
            Enter your account email to preview validation. Password reset emails are disabled in
            Stage 1.
          </p>
        </div>

        {sentDemo && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-950/25 p-3 text-xs text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <p>
              Email format is valid. No reset link was actually dispatched because authentication is
              not connected in Stage 1.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs font-medium text-[#d4d4d4]">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-11 w-full rounded-md border border-[#323232] bg-[#0f0f0f] px-3.5 text-sm text-white placeholder:text-[#6b6b6b] focus:border-[#dc2626] focus:outline-none"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
          <button
            type="submit"
            className="w-full rounded-md bg-[#dc2626] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#b91c1c] cursor-pointer"
          >
            Validate Reset Request (Demo)
          </button>
        </form>
      </div>
    </div>
  );
}
