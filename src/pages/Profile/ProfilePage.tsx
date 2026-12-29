import { useMemo, useState } from 'react';
import {
  Bookmark,
  Clock,
  CreditCard,
  LogOut,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { MovieCard } from '../../components/movies/MovieCard';
import { LANGUAGES } from '../../data/languages';
import { PRICING_PLANS } from '../../data/pricing';
import { useApp } from '../../hooks/useAppContext';
import type { LanguageCode } from '../../types';
import { deriveAccessLevel } from '../../utils/authz';
import { formatInr, formatTimecode } from '../../utils/format';

type ProfileTab = 'overview' | 'subscription' | 'history' | 'list';

export function ProfilePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const {
    movies,
    demoProfile,
    updateDemoProfile,
    demoPlan,
    myListIds,
    watchHistory,
    clearWatchHistory,
    isSupabaseConfigured,
    authUser,
    authProfile,
    userRoles,
    signOutAccount,
  } = useApp();

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [nameInput, setNameInput] = useState(authProfile?.full_name || demoProfile.name);
  const [langInput, setLangInput] = useState<LanguageCode>(
    authProfile?.preferred_language ?? demoProfile.preferredLanguage
  );

  const staffLevel = deriveAccessLevel(userRoles);
  const isAuthenticated = Boolean(authUser);
  const displayName = isAuthenticated
    ? authProfile?.full_name || authUser?.email || 'CineSetu Member'
    : demoProfile.name;

  const currentPlanInfo = PRICING_PLANS.find((p) => p.id === demoPlan) ?? PRICING_PLANS[0];

  const savedMovies = useMemo(
    () =>
      myListIds
        .map((id) => movies.find((m) => m.id === id))
        .filter((m): m is (typeof movies)[number] => Boolean(m)),
    [movies, myListIds]
  );

  const historyEntries = useMemo(
    () =>
      watchHistory
        .map((entry) => {
          const movie = movies.find((m) => m.id === entry.movieId);
          return movie ? { ...entry, movie } : null;
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null),
    [movies, watchHistory]
  );

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col gap-5 border-b border-[#1f1f1f] pb-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#323232] bg-[#171717] text-[#e5e5e5]">
            <User className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <p
              className={`text-xs font-medium ${
                isAuthenticated ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {isAuthenticated
                ? `Signed in · Role: ${userRoles.length > 0 ? userRoles.join(', ') : 'user'}`
                : isSupabaseConfigured
                  ? 'Signed out — sign in to sync your list & history'
                  : 'Unauthenticated Demo Preview Profile'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {displayName}
            </h1>
            <p className="text-xs text-[#a3a3a3]">
              Plan preview: {currentPlanInfo.name} · My List: {myListIds.length} · History:{' '}
              {watchHistory.length}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                void signOutAccount().then(() => onNavigate('/login'));
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] bg-[#141414] px-4 py-2 text-xs font-medium text-white hover:border-[#dc2626] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="rounded-md border border-[#323232] bg-[#141414] px-4 py-2 text-xs font-medium text-white hover:border-white cursor-pointer whitespace-nowrap"
              >
                {isSupabaseConfigured ? 'Sign In' : 'Login UI'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="rounded-md border border-[#323232] bg-[#141414] px-4 py-2 text-xs font-medium text-white hover:border-white cursor-pointer whitespace-nowrap"
              >
                {isSupabaseConfigured ? 'Create Account' : 'Register UI'}
              </button>
            </>
          )}
          {staffLevel !== 'none' && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#202020] px-4 py-2 text-xs font-medium text-[#e5e5e5] hover:bg-[#dc2626] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              {staffLevel === 'admin' ? 'Admin Console' : 'Editor Console'}
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div
        className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-[#1f1f1f]"
        role="tablist"
        aria-label="Profile sections"
      >
        {[
          { id: 'overview' as const, label: 'Profile', icon: User },
          { id: 'subscription' as const, label: 'Subscription Status', icon: CreditCard },
          { id: 'history' as const, label: 'Watch History', icon: Clock },
          { id: 'list' as const, label: 'My List', icon: Bookmark },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[#dc2626] text-white'
                  : 'border-transparent text-[#a3a3a3] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-xl border border-[#262626] bg-[#141414] p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Local Demo Preferences</h2>
            <p className="text-xs leading-relaxed text-[#a3a3a3]">
              Changes here update local browser storage for Stage 1 previews only. No real account
              credentials are stored or transmitted.
            </p>
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="block text-xs font-medium text-[#d4d4d4]">
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="h-10 w-full rounded-md border border-[#323232] bg-[#0e0e0e] px-3 text-sm text-white focus:border-[#dc2626] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="profile-lang" className="block text-xs font-medium text-[#d4d4d4]">
                Preferred cinema language
              </label>
              <select
                id="profile-lang"
                value={langInput}
                onChange={(e) => setLangInput(e.target.value as LanguageCode)}
                className="h-10 w-full rounded-md border border-[#323232] bg-[#0e0e0e] px-3 text-sm text-white focus:border-[#dc2626] focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.nativeLabel})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => updateDemoProfile({ name: nameInput.trim() || 'Guest Viewer (Demo)', preferredLanguage: langInput })}
              className="rounded-md bg-[#dc2626] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
            >
              Save Preferences
            </button>
          </div>

          <div className="rounded-xl border border-[#262626] bg-[#141414] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Account Architecture Status</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-[#222222] pb-2">
                <dt className="text-[#a3a3a3]">Authentication Backend</dt>
                <dd
                  className={`font-medium ${
                    isSupabaseConfigured ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {isSupabaseConfigured ? 'Supabase Auth Active' : 'Demo-Local Mode'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[#222222] pb-2">
                <dt className="text-[#a3a3a3]">Session Status</dt>
                <dd className="text-white">
                  {isAuthenticated ? 'Authenticated' : 'Signed Out (Demo Preview)'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[#222222] pb-2">
                <dt className="text-[#a3a3a3]">Active Demo Tier</dt>
                <dd className="text-white font-medium">{currentPlanInfo.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#a3a3a3]">Saved My List Titles</dt>
                <dd className="font-mono tabular-nums text-white">{myListIds.length}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'subscription' && (
        <div className="rounded-xl border border-[#262626] bg-[#141414] p-6 sm:p-8 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#dc2626] uppercase tracking-[0.08em]">
                Subscription Status (Demo Preview)
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {currentPlanInfo.name}
              </h2>
              <p className="mt-1 text-sm text-[#a3a3a3]">
                {formatInr(currentPlanInfo.priceInr)} · {currentPlanInfo.billingLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/pricing')}
              className="rounded-md bg-[#dc2626] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#b91c1c] cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              Change Demo Plan
            </button>
          </div>
          <p className="border-t border-[#242424] pt-4 text-xs leading-relaxed text-[#a3a3a3]">
            This status reflects a local preview state only. Real billing, receipts, and payment
            authorization will be integrated in Stage 2/3.
          </p>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-white">Watch History</h2>
            {historyEntries.length > 0 && (
              <button
                type="button"
                onClick={clearWatchHistory}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] px-3 py-1.5 text-xs text-[#d4d4d4] hover:border-[#dc2626] hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear History
              </button>
            )}
          </div>
          {historyEntries.length === 0 ? (
            <EmptyState
              icon={<Clock className="h-6 w-6" aria-hidden="true" />}
              title="No watch history recorded"
              description="Open any movie player to track resume positions locally."
              actionLabel="Browse Catalogue"
              onAction={() => onNavigate('/movies')}
            />
          ) : (
            <div className="divide-y divide-[#202020] rounded-xl border border-[#262626] bg-[#141414]">
              {historyEntries.map(({ movie, progressSeconds, durationSeconds }) => {
                const pct = durationSeconds > 0 ? Math.min(100, (progressSeconds / durationSeconds) * 100) : 0;
                const displayTitle = movie.title.replace(/\s*\(DEMO\)\s*/i, '');
                return (
                  <div
                    key={movie.id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="font-display text-base font-semibold text-white">
                        {displayTitle}
                      </p>
                      <p className="text-xs text-[#a3a3a3] tabular-nums">
                        {movie.languageLabel} · {formatTimecode(progressSeconds)} /{' '}
                        {formatTimecode(durationSeconds)} ({Math.round(pct)}%)
                      </p>
                      <div className="mt-1 h-1 w-48 rounded-full bg-[#2a2a2a] overflow-hidden">
                        <div className="h-full bg-[#dc2626]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/watch/${movie.id}`)}
                        className="rounded-md bg-[#dc2626] px-4 py-2 text-xs font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/movie/${movie.id}`)}
                        className="rounded-md border border-[#323232] px-4 py-2 text-xs text-[#e5e5e5] hover:border-white cursor-pointer"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'list' && (
        savedMovies.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" aria-hidden="true" />}
            title="My List is empty"
            description="Bookmark movies from any catalogue page to find them quickly here."
            actionLabel="Explore Movies"
            onAction={() => onNavigate('/movies')}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {savedMovies.map((m) => (
              <MovieCard key={m.id} movie={m} onNavigate={onNavigate} />
            ))}
          </div>
        )
      )}
    </div>
  );
}
