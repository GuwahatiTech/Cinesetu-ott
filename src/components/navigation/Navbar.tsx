import { useEffect, useState } from 'react';
import {
  Bookmark,
  Compass,
  Home,
  Search,
  User,
} from 'lucide-react';
import { Logo } from '../common/Logo';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  myListCount: number;
}

const DESKTOP_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Movies', path: '/movies' },
  { label: 'English', path: '/english' },
  { label: 'Hindi', path: '/hindi' },
  { label: 'Assamese', path: '/assamese' },
  { label: 'Genres', path: '/genres' },
  { label: 'Free Movies', path: '/free' },
  { label: 'Premium', path: '/premium' },
  { label: 'My List', path: '/my-list' },
];

export function Navbar({ currentPath, onNavigate, myListCount }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'bg-[#090909]/95 backdrop-blur-md border-b border-[#242424]'
            : 'bg-gradient-to-b from-[#090909]/95 via-[#090909]/70 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-14 lg:h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Logo */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            aria-label="CineSetu OTT Home"
            className="flex items-center cursor-pointer shrink-0 focus-visible:rounded"
          >
            <Logo />
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-6 min-w-0"
          >
            {DESKTOP_LINKS.map((link) => {
              const active = isActive(link.path);
              return (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => onNavigate(link.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-[#b5b5b5] hover:text-white'
                  }`}
                >
                  {link.label}
                  {link.path === '/my-list' && myListCount > 0 && (
                    <span className="ml-1 text-[11px] font-mono tabular-nums text-[#dc2626]">
                      {myListCount}
                    </span>
                  )}
                  {active && (
                    <span
                      className="absolute -bottom-[17px] left-0 right-0 h-[2px] bg-[#dc2626]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Icons (Search & Profile) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/search')}
              aria-label="Search movies"
              aria-current={isActive('/search') ? 'page' : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-md transition-colors cursor-pointer ${
                isActive('/search')
                  ? 'bg-[#202020] text-white'
                  : 'text-[#d4d4d4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/profile')}
              aria-label="User profile and account"
              aria-current={isActive('/profile') ? 'page' : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-md transition-colors cursor-pointer ${
                isActive('/profile') || isActive('/login') || isActive('/register')
                  ? 'bg-[#dc2626] text-white'
                  : 'text-[#d4d4d4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <User className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation (Home, Explore, My List, Profile) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] border-t border-[#242424] bg-[#090909]/95 backdrop-blur-md"
      >
        <div className="grid h-full grid-cols-4">
          {[
            { label: 'Home', path: '/', icon: Home },
            { label: 'Explore', path: '/movies', icon: Compass },
            { label: 'My List', path: '/my-list', icon: Bookmark },
            { label: 'Profile', path: '/profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              item.path === '/'
                ? currentPath === '/'
                : item.path === '/movies'
                  ? ['/movies', '/english', '/hindi', '/assamese', '/genres', '/free', '/premium'].some(
                      (prefix) => currentPath === prefix || currentPath.startsWith(`${prefix}/`)
                    )
                  : isActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer min-h-[44px] ${
                  active ? 'text-[#dc2626]' : 'text-[#a3a3a3] hover:text-white'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
