import { Logo } from '../common/Logo';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-[#1f1f1f] bg-[#0c0c0c] pb-24 lg:pb-12">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="cursor-pointer"
              aria-label="CineSetu OTT Home"
            >
              <Logo />
            </button>
            <p className="text-sm font-medium text-[#e5e5e5]">Stories Without Borders.</p>
            <p className="max-w-sm text-xs leading-relaxed text-[#a3a3a3]">
              A hybrid multilingual streaming platform dedicated to English, Hindi, and Assamese
              cinema across India and Northeast India. Stage 1 frontend architecture using local
              demo catalogue data.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Cinema</h3>
            <ul className="space-y-2 text-xs text-[#a3a3a3]">
              <li>
                <button type="button" onClick={() => onNavigate('/english')} className="hover:text-white cursor-pointer">
                  English Cinema
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/hindi')} className="hover:text-white cursor-pointer">
                  Hindi Cinema
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/assamese')} className="hover:text-white cursor-pointer">
                  Assamese Cinema
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/genres')} className="hover:text-white cursor-pointer">
                  Genre Explorer
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Access Plans</h3>
            <ul className="space-y-2 text-xs text-[#a3a3a3]">
              <li>
                <button type="button" onClick={() => onNavigate('/free')} className="hover:text-white cursor-pointer">
                  Free Movies
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/premium')} className="hover:text-white cursor-pointer">
                  Premium Movies
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/pricing')} className="hover:text-white cursor-pointer">
                  Subscription Plans (INR)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/my-list')} className="hover:text-white cursor-pointer">
                  My List
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Account & Console</h3>
            <ul className="space-y-2 text-xs text-[#a3a3a3]">
              <li>
                <button type="button" onClick={() => onNavigate('/login')} className="hover:text-white cursor-pointer">
                  Login (Demo UI)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/register')} className="hover:text-white cursor-pointer">
                  Register (Demo UI)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/profile')} className="hover:text-white cursor-pointer">
                  Profile & History
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/admin')} className="hover:text-white cursor-pointer">
                  Admin Dashboard (Demo)
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#1f1f1f] pt-6 text-xs text-[#737373] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CineSetu OTT. All demo metadata entries are fictional placeholders.</p>
          <p>Advertising, payments, and backend authentication are reserved for Stages 2–3.</p>
        </div>
      </div>
    </footer>
  );
}
