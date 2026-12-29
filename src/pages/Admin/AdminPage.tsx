import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BarChart3,
  CreditCard,
  Film,
  Globe,
  Image,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Tags,
  Trash2,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { resolveDemoArtwork } from '../../assets/demoArtwork';
import { AccessBadge } from '../../components/common/AccessBadge';
import { GENRES } from '../../data/genres';
import { LANGUAGES } from '../../data/languages';
import { PRICING_CONFIG, PRICING_PLANS } from '../../data/pricing';
import { useApp } from '../../hooks/useAppContext';
import type { AppRole } from '../../types/database';
import type {
  AccessType,
  AdminSection,
  GenreName,
  LanguageCode,
  Movie,
} from '../../types';
import {
  getAdminCapabilities,
  isApprovedHttpsArtworkUrl,
  isApprovedHttpsStreamUrl,
} from '../../utils/authz';
import { validateMovieInput } from '../../utils/catalog';
import { formatDuration, formatInr } from '../../utils/format';

interface AdminPageProps {
  accessLevel: 'admin' | 'editor';
  onNavigate: (path: string) => void;
}

const ALL_SIDEBAR_ITEMS: Array<{
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'movies', label: 'Movies', icon: Film },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'languages', label: 'Languages', icon: Globe },
  { id: 'users', label: 'Users & Roles', icon: Users, adminOnly: true },
  { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard, adminOnly: true },
  { id: 'advertising', label: 'Advertising', icon: Tv, adminOnly: true },
  { id: 'banners', label: 'Banners', icon: Image },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ROLE_OPTIONS: AppRole[] = ['user', 'editor', 'admin'];

interface MovieFormState {
  id?: string;
  title: string;
  description: string;
  language: LanguageCode;
  releaseYear: number;
  duration: number;
  rating: number;
  director: string;
  castText: string;
  genre: GenreName[];
  accessType: AccessType;
  isFeatured: boolean;
  isTrending: boolean;
  isPublished: boolean;
  isDemoContent: boolean;
  poster: string;
  backdrop: string;
  videoUrl: string;
  trailerUrl: string;
}

const EMPTY_FORM: MovieFormState = {
  title: '',
  description: '',
  language: 'assamese',
  releaseYear: 2026,
  duration: 120,
  rating: 8.0,
  director: '',
  castText: '',
  genre: ['Drama'],
  accessType: 'FREE',
  isFeatured: false,
  isTrending: false,
  isPublished: false,
  isDemoContent: true,
  poster: '',
  backdrop: '',
  videoUrl: '',
  trailerUrl: '',
};

export function AdminPage({ accessLevel, onNavigate }: AdminPageProps) {
  const {
    movies,
    catalogSource,
    catalogLoading,
    catalogError,
    refreshCatalog,
    addMovie,
    updateMovie,
    deleteMovie,
    banners,
    toggleBannerActive,
    adSlots,
    updateAdSlot,
    adminUsersDirectory,
    adminUsersLoading,
    adminUsersError,
    refreshAdminUsers,
    grantUserRole,
    revokeUserRole,
    authUser,
    signOutAccount,
  } = useApp();

  const capabilities = useMemo(() => getAdminCapabilities(accessLevel), [accessLevel]);
  const sidebarItems = useMemo(
    () => ALL_SIDEBAR_ITEMS.filter((item) => !item.adminOnly || capabilities.canManageRoles),
    [capabilities.canManageRoles]
  );

  const [section, setSection] = useState<AdminSection>('overview');
  const [formOpen, setFormOpen] = useState(false);
  const [formState, setFormState] = useState<MovieFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [movieSearch, setMovieSearch] = useState('');
  const [busyRoleKey, setBusyRoleKey] = useState<string | null>(null);
  const [roleActionError, setRoleActionError] = useState<string | null>(null);

  useEffect(() => {
    if (section === 'users' && capabilities.canManageRoles) {
      void refreshAdminUsers();
    }
  }, [section, capabilities.canManageRoles, refreshAdminUsers]);

  const stats = useMemo(() => {
    const freeCount = movies.filter((m) => m.accessType === 'FREE').length;
    const premiumCount = movies.filter((m) => m.accessType === 'PREMIUM').length;
    const draftCount = movies.filter((m) => m.isPublished === false).length;
    const featuredCount = movies.filter((m) => m.isFeatured).length;
    const trendingCount = movies.filter((m) => m.isTrending).length;
    return {
      total: movies.length,
      freeCount,
      premiumCount,
      draftCount,
      featuredCount,
      trendingCount,
    };
  }, [movies]);

  const filteredTableMovies = useMemo(() => {
    const q = movieSearch.trim().toLowerCase();
    if (!q) return movies;
    return movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.languageLabel.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q)
    );
  }, [movies, movieSearch]);

  const openAddForm = () => {
    setFormState({
      ...EMPTY_FORM,
      isPublished: false,
      isDemoContent: true,
      accessType: 'FREE',
    });
    setFormErrors({});
    setSubmitError(null);
    setFormOpen(true);
    setSection('movies');
  };

  const openEditForm = (movie: Movie) => {
    setFormState({
      id: movie.id,
      title: movie.title,
      description: movie.description,
      language: movie.language,
      releaseYear: movie.releaseYear,
      duration: movie.duration,
      rating: movie.rating,
      director: movie.director,
      castText: movie.cast.join(', '),
      genre: movie.genre,
      accessType: movie.accessType,
      isFeatured: movie.isFeatured,
      isTrending: movie.isTrending,
      isPublished: movie.isPublished ?? false,
      isDemoContent: movie.isDemoContent,
      poster: movie.poster,
      backdrop: movie.backdrop,
      videoUrl: movie.videoUrl ?? '',
      trailerUrl: movie.trailerUrl ?? '',
    });
    setFormErrors({});
    setSubmitError(null);
    setFormOpen(true);
  };

  const toggleGenreSelection = (g: GenreName) => {
    setFormState((prev) => ({
      ...prev,
      genre: prev.genre.includes(g) ? prev.genre.filter((x) => x !== g) : [...prev.genre, g],
    }));
  };

  const handleMovieSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validateMovieInput({
      title: formState.title,
      description: formState.description,
      director: formState.director,
      releaseYear: formState.releaseYear,
      duration: formState.duration,
      rating: formState.rating,
      genre: formState.genre,
    });

    const trimmedPoster = formState.poster.trim();
    const trimmedBackdrop = formState.backdrop.trim();
    if (!isApprovedHttpsArtworkUrl(trimmedPoster)) {
      errs.poster = 'Poster must be empty or a valid https:// URL (no data:, http:, or /src/assets/ paths).';
    }
    if (!isApprovedHttpsArtworkUrl(trimmedBackdrop)) {
      errs.backdrop =
        'Backdrop must be empty or a valid https:// URL (no data:, http:, or /src/assets/ paths).';
    }

    if (capabilities.canEditMediaUrls) {
      if (!isApprovedHttpsStreamUrl(formState.videoUrl)) {
        errs.videoUrl = 'Video URL must be empty or a valid https:// URL.';
      }
      if (!isApprovedHttpsStreamUrl(formState.trailerUrl)) {
        errs.trailerUrl = 'Trailer URL must be empty or a valid https:// URL.';
      }
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      setSubmitError(null);
      return;
    }

    const langObj = LANGUAGES.find((l) => l.code === formState.language)!;
    const castArray = formState.castText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const existing = formState.id ? movies.find((m) => m.id === formState.id) : undefined;
    const safeNewId = `${formState.language.slice(0, 2)}-${formState.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40)}-${Date.now().toString(36).slice(-4)}`;

    const moviePayload: Movie = {
      id: formState.id ?? safeNewId,
      title: formState.title.trim(),
      description: formState.description.trim(),
      language: formState.language,
      languageLabel: langObj.name,
      subCategories: existing?.subCategories ?? [
        formState.language === 'assamese'
          ? 'Feature Films'
          : formState.language === 'hindi'
            ? 'Bollywood'
            : 'Hollywood',
      ],
      releaseYear: formState.releaseYear,
      duration: formState.duration,
      genre: formState.genre,
      rating: formState.rating,
      poster: trimmedPoster,
      backdrop: trimmedBackdrop,
      artworkTheme: existing?.artworkTheme ?? {
        from: '#2b1b19',
        via: '#161619',
        to: '#090909',
        accent: '#dc2626',
        motif: 'horizon',
      },
      // For editors, repository + PostgreSQL triggers strictly ignore/reject privileged fields.
      accessType: capabilities.canChangeAccessType
        ? formState.accessType
        : existing?.accessType ?? 'FREE',
      isFeatured: formState.isFeatured,
      isTrending: formState.isTrending,
      isLatest: formState.releaseYear >= 2025,
      isPopularInAssam: existing?.isPopularInAssam ?? formState.language === 'assamese',
      isClassic: existing?.isClassic ?? formState.releaseYear < 2000,
      isAwardWinning: existing?.isAwardWinning ?? false,
      isDemoContent: capabilities.canChangeDemoFlag
        ? formState.isDemoContent
        : existing?.isDemoContent ?? true,
      isPublished: capabilities.canPublish ? formState.isPublished : existing?.isPublished ?? false,
      cast: castArray.length > 0 ? castArray : ['Cast TBA'],
      director: formState.director.trim(),
      subtitles: existing?.subtitles ?? ['English', langObj.name],
      audioTracks: existing?.audioTracks ?? [`${langObj.name} Stereo`],
      videoUrl: capabilities.canEditMediaUrls
        ? formState.videoUrl.trim() || null
        : existing?.videoUrl ?? null,
      trailerUrl: capabilities.canEditMediaUrls
        ? formState.trailerUrl.trim() || null
        : existing?.trailerUrl ?? null,
      ageRating: existing?.ageRating ?? 'U/A 13+',
    };

    setSubmitting(true);
    setSubmitError(null);
    const res = existing ? await updateMovie(moviePayload) : await addMovie(moviePayload);
    setSubmitting(false);

    if (!res.ok) {
      setSubmitError(res.message);
      return;
    }

    setFormOpen(false);
    setFormState(EMPTY_FORM);
    setFormErrors({});
  };

  const handleToggleUserRole = async (userId: string, role: AppRole, hasRole: boolean) => {
    setBusyRoleKey(`${userId}:${role}`);
    setRoleActionError(null);
    const res = hasRole
      ? await revokeUserRole(userId, role)
      : await grantUserRole(userId, role);
    setBusyRoleKey(null);
    if (!res.ok) {
      setRoleActionError(res.message);
    }
  };

  const posterPreviewUrl = isApprovedHttpsArtworkUrl(formState.poster)
    ? resolveDemoArtwork(
        formState.id ?? '',
        'poster',
        formState.poster.trim(),
        formState.isDemoContent
      )
    : '';
  const backdropPreviewUrl = isApprovedHttpsArtworkUrl(formState.backdrop)
    ? resolveDemoArtwork(
        formState.id ?? '',
        'backdrop',
        formState.backdrop.trim(),
        formState.isDemoContent
      )
    : '';

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-20 pb-20 sm:px-6 lg:px-10 lg:pt-24">
      {/* Verified Role Status Banner */}
      <div className="mb-6 flex flex-col gap-3 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-4 py-3 text-xs leading-relaxed text-emerald-100 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <p>
            <span className="font-semibold">
              {accessLevel === 'admin'
                ? 'Verified Administrator Session'
                : 'Verified Editor Session (Draft & Metadata Only)'}
            </span>{' '}
            {authUser?.email ? `· ${authUser.email}` : ''} · All permissions are enforced by
            PostgreSQL Row Level Security and database triggers.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="text-xs font-medium text-white underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Storefront
          </button>
          <button
            type="button"
            onClick={() => {
              void signOutAccount().then(() => onNavigate('/login'));
            }}
            className="inline-flex items-center gap-1 rounded border border-emerald-500/30 px-2.5 py-1 text-xs font-medium text-white hover:border-red-400 hover:bg-red-950/40 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>

      {catalogError ? (
        <div
          role="alert"
          className="mb-6 flex flex-col gap-3 rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-3 text-xs text-red-100 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold text-white">
                Live Supabase catalogue unavailable — demo movies are not shown
              </p>
              <p className="text-red-100/90">{catalogError}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={catalogLoading}
            onClick={() => void refreshCatalog()}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-400/50 bg-[#1a0d0d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-900/50 disabled:opacity-60 cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${catalogLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {catalogLoading ? 'Retrying…' : 'Retry'}
          </button>
        </div>
      ) : (
        <div
          className={`mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs ${
            catalogSource === 'supabase'
              ? 'border-emerald-500/25 bg-emerald-950/15 text-emerald-100'
              : 'border-amber-500/35 bg-amber-950/20 text-amber-100'
          }`}
        >
          <p>
            <span className="font-semibold">Catalogue Data Source:</span>{' '}
            {catalogSource === 'supabase'
              ? 'Live Supabase Database (RLS Enforced)'
              : catalogSource === 'demo-local'
                ? 'Local Demo Data (Supabase Not Configured)'
                : catalogLoading
                  ? 'Connecting to live Supabase database…'
                  : 'Supabase Unavailable (No Live Records Loaded)'}
          </p>
          {catalogSource === 'supabase' && (
            <span className="font-mono text-[11px] text-emerald-300">
              {movies.filter((m) => !m.isDemoContent).length} production ·{' '}
              {movies.filter((m) => m.isDemoContent).length} demo-flagged
            </span>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        {/* Sidebar */}
        <aside className="rounded-xl border border-[#242424] bg-[#121212] p-3 h-fit">
          <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8a8a8a]">
            {accessLevel === 'admin' ? 'Admin Console' : 'Editor Console'}
          </p>
          <nav
            className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col"
            aria-label="Admin sections"
          >
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#dc2626] text-white'
                      : 'text-[#b5b5b5] hover:bg-[#1c1c1c] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Panel */}
        <div className="min-w-0 space-y-6">
          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Overview</h1>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshCatalog()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] px-3 py-2 text-xs text-[#d4d4d4] hover:text-white cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={openAddForm}
                    className="inline-flex items-center gap-2 rounded-md bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {capabilities.canPublish ? 'Add Movie' : 'New Draft'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  {
                    label: 'Total Titles',
                    value: catalogSource === 'unavailable' ? '—' : stats.total,
                  },
                  {
                    label: 'Unpublished Drafts',
                    value: catalogSource === 'unavailable' ? '—' : stats.draftCount,
                  },
                  {
                    label: 'Free (Ad-Supported)',
                    value: catalogSource === 'unavailable' ? '—' : stats.freeCount,
                  },
                  {
                    label: 'Premium Catalogue',
                    value: catalogSource === 'unavailable' ? '—' : stats.premiumCount,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-[#242424] bg-[#121212] p-5"
                  >
                    <p className="text-xs text-[#a3a3a3]">{kpi.label}</p>
                    <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#242424] bg-[#121212] p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Language Catalogue Distribution
                </h2>
                <div className="space-y-3">
                  {LANGUAGES.map((lang) => {
                    const count = movies.filter((m) => m.language === lang.code).length;
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                    return (
                      <div key={lang.code} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-white font-medium">{lang.name}</span>
                          <span className="font-mono tabular-nums text-[#a3a3a3]">
                            {count} titles ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#222222] overflow-hidden">
                          <div className="h-full bg-[#dc2626]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MOVIES MANAGEMENT */}
          {section === 'movies' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Movies Catalogue
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshCatalog()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] px-3 py-2 text-xs text-[#d4d4d4] hover:text-white cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reload
                  </button>
                  <button
                    type="button"
                    onClick={openAddForm}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {capabilities.canPublish ? 'Add Movie' : 'New Draft'}
                  </button>
                </div>
              </div>

              {!capabilities.canPublish && (
                <div className="rounded-lg border border-[#323232] bg-[#161616] px-4 py-3 text-xs text-[#d4d4d4]">
                  Editor policy: You can create unpublished drafts and update ordinary movie
                  metadata. Publishing, monetization (FREE/PREMIUM), media URLs, demo flags, and
                  deletions require an administrator account and are blocked at the database layer.
                </div>
              )}

              {/* Add / Edit Movie Form */}
              {formOpen && (
                <form
                  onSubmit={(e) => void handleMovieSubmit(e)}
                  noValidate
                  className="rounded-xl border border-[#323232] bg-[#141414] p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                    <h2 className="font-display text-lg font-semibold text-white">
                      {formState.id
                        ? capabilities.canPublish
                          ? 'Edit Movie'
                          : 'Edit Movie Metadata'
                        : capabilities.canPublish
                          ? 'Add New Movie'
                          : 'Create Unpublished Draft'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setFormOpen(false)}
                      aria-label="Close movie form"
                      className="rounded p-1 text-[#a3a3a3] hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {submitError && (
                    <div className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-100">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                      <p>{submitError}</p>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label htmlFor="adm-title" className="text-xs text-[#d4d4d4]">
                        Title
                      </label>
                      <input
                        id="adm-title"
                        type="text"
                        value={formState.title}
                        onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Movie title"
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                      />
                      {formErrors.title && <p className="text-xs text-red-400">{formErrors.title}</p>}
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="adm-lang" className="text-xs text-[#d4d4d4]">
                        Language
                      </label>
                      <select
                        id="adm-lang"
                        value={formState.language}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, language: e.target.value as LanguageCode }))
                        }
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm text-white"
                      >
                        {LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {capabilities.canChangeAccessType && (
                      <div className="space-y-1">
                        <label htmlFor="adm-access" className="text-xs text-[#d4d4d4]">
                          Access Type (Admin Only)
                        </label>
                        <select
                          id="adm-access"
                          value={formState.accessType}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, accessType: e.target.value as AccessType }))
                          }
                          className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm text-white"
                        >
                          <option value="FREE">FREE (Ad-supported)</option>
                          <option value="PREMIUM">PREMIUM (Subscription)</option>
                        </select>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label htmlFor="adm-director" className="text-xs text-[#d4d4d4]">
                        Director
                      </label>
                      <input
                        id="adm-director"
                        type="text"
                        value={formState.director}
                        onChange={(e) => setFormState((p) => ({ ...p, director: e.target.value }))}
                        placeholder="Director name"
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm text-white"
                      />
                      {formErrors.director && (
                        <p className="text-xs text-red-400">{formErrors.director}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="adm-cast" className="text-xs text-[#d4d4d4]">
                        Cast (comma-separated)
                      </label>
                      <input
                        id="adm-cast"
                        type="text"
                        value={formState.castText}
                        onChange={(e) => setFormState((p) => ({ ...p, castText: e.target.value }))}
                        placeholder="Actor One, Actor Two"
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="adm-year" className="text-xs text-[#d4d4d4]">
                        Release Year
                      </label>
                      <input
                        id="adm-year"
                        type="number"
                        value={formState.releaseYear}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, releaseYear: Number(e.target.value) }))
                        }
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm font-mono tabular-nums text-white"
                      />
                      {formErrors.releaseYear && (
                        <p className="text-xs text-red-400">{formErrors.releaseYear}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="adm-duration" className="text-xs text-[#d4d4d4]">
                        Duration (minutes)
                      </label>
                      <input
                        id="adm-duration"
                        type="number"
                        value={formState.duration}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, duration: Number(e.target.value) }))
                        }
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm font-mono tabular-nums text-white"
                      />
                      {formErrors.duration && (
                        <p className="text-xs text-red-400">{formErrors.duration}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="adm-rating" className="text-xs text-[#d4d4d4]">
                        Rating (0–10)
                      </label>
                      <input
                        id="adm-rating"
                        type="number"
                        step="0.1"
                        value={formState.rating}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, rating: Number(e.target.value) }))
                        }
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-sm font-mono tabular-nums text-white"
                      />
                      {formErrors.rating && (
                        <p className="text-xs text-red-400">{formErrors.rating}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="adm-desc" className="text-xs text-[#d4d4d4]">
                      Synopsis
                    </label>
                    <textarea
                      id="adm-desc"
                      rows={3}
                      value={formState.description}
                      onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Concise movie description..."
                      className="w-full rounded-md border border-[#323232] bg-[#0d0d0d] p-3 text-sm text-white focus:border-[#dc2626] focus:outline-none"
                    />
                    {formErrors.description && (
                      <p className="text-xs text-red-400">{formErrors.description}</p>
                    )}
                  </div>

                  {/* Genre Multi-select */}
                  <div className="space-y-2">
                    <p className="text-xs text-[#d4d4d4]">Genres</p>
                    <div className="flex flex-wrap gap-1.5">
                      {GENRES.map((g) => {
                        const checked = formState.genre.includes(g.id);
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => toggleGenreSelection(g.id)}
                            className={`rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                              checked
                                ? 'bg-[#dc2626] text-white'
                                : 'border border-[#323232] bg-[#0d0d0d] text-[#b5b5b5] hover:text-white'
                            }`}
                          >
                            {g.label}
                          </button>
                        );
                      })}
                    </div>
                    {formErrors.genre && <p className="text-xs text-red-400">{formErrors.genre}</p>}
                  </div>

                  {/* Approved HTTPS Artwork Workflow */}
                  <div className="grid gap-4 sm:grid-cols-2 border-t border-[#242424] pt-4">
                    <div className="space-y-2">
                      <label htmlFor="adm-poster-url" className="block text-xs text-[#d4d4d4]">
                        Poster Artwork (Approved HTTPS URL or blank for fallback)
                      </label>
                      <input
                        id="adm-poster-url"
                        type="url"
                        value={formState.poster}
                        onChange={(e) => setFormState((p) => ({ ...p, poster: e.target.value }))}
                        placeholder="https://cdn.example.com/posters/movie.jpg"
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-xs text-white placeholder:text-[#666]"
                      />
                      {formErrors.poster && (
                        <p className="text-xs text-red-400">{formErrors.poster}</p>
                      )}
                      {posterPreviewUrl ? (
                        <div className="flex items-center gap-3 pt-1">
                          <img
                            src={posterPreviewUrl}
                            alt="Poster preview"
                            referrerPolicy="no-referrer"
                            className="h-16 w-11 rounded border border-[#2c2c2c] object-cover"
                          />
                          <span className="text-[11px] text-[#a3a3a3]">
                            {formState.poster.trim() ? 'Approved HTTPS preview' : 'Bundled demo fallback'}
                          </span>
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#8a8a8a]">
                          Leave empty to render the bespoke typographic poster fallback.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="adm-backdrop-url" className="block text-xs text-[#d4d4d4]">
                        Backdrop Artwork (Approved HTTPS URL or blank for fallback)
                      </label>
                      <input
                        id="adm-backdrop-url"
                        type="url"
                        value={formState.backdrop}
                        onChange={(e) => setFormState((p) => ({ ...p, backdrop: e.target.value }))}
                        placeholder="https://cdn.example.com/backdrops/movie.jpg"
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-xs text-white placeholder:text-[#666]"
                      />
                      {formErrors.backdrop && (
                        <p className="text-xs text-red-400">{formErrors.backdrop}</p>
                      )}
                      {backdropPreviewUrl ? (
                        <div className="flex items-center gap-3 pt-1">
                          <img
                            src={backdropPreviewUrl}
                            alt="Backdrop preview"
                            referrerPolicy="no-referrer"
                            className="h-14 w-24 rounded border border-[#2c2c2c] object-cover"
                          />
                          <span className="text-[11px] text-[#a3a3a3]">
                            {formState.backdrop.trim() ? 'Approved HTTPS preview' : 'Bundled demo fallback'}
                          </span>
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#8a8a8a]">
                          Leave empty to use bundled demo backdrop or dark editorial gradient.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Admin-Only Media URLs */}
                  {capabilities.canEditMediaUrls && (
                    <div className="grid gap-4 sm:grid-cols-2 border-t border-[#242424] pt-4">
                      <div className="space-y-1">
                        <label htmlFor="adm-video-url" className="block text-xs text-[#d4d4d4]">
                          Video URL (Admin Only · HTTPS · Optional)
                        </label>
                        <input
                          id="adm-video-url"
                          type="url"
                          value={formState.videoUrl}
                          onChange={(e) => setFormState((p) => ({ ...p, videoUrl: e.target.value }))}
                          placeholder="Leave empty for demo metadata"
                          className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-xs text-white placeholder:text-[#666]"
                        />
                        {formErrors.videoUrl && (
                          <p className="text-xs text-red-400">{formErrors.videoUrl}</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="adm-trailer-url" className="block text-xs text-[#d4d4d4]">
                          Trailer URL (Admin Only · HTTPS · Optional)
                        </label>
                        <input
                          id="adm-trailer-url"
                          type="url"
                          value={formState.trailerUrl}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, trailerUrl: e.target.value }))
                          }
                          placeholder="Leave empty for demo metadata"
                          className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-xs text-white placeholder:text-[#666]"
                        />
                        {formErrors.trailerUrl && (
                          <p className="text-xs text-red-400">{formErrors.trailerUrl}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Toggles */}
                  <div className="flex flex-wrap items-center gap-6">
                    <label className="inline-flex items-center gap-2 text-xs text-[#e5e5e5] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.isFeatured}
                        onChange={(e) => setFormState((p) => ({ ...p, isFeatured: e.target.checked }))}
                        className="accent-[#dc2626] h-4 w-4"
                      />
                      Featured Hero Movie
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-[#e5e5e5] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.isTrending}
                        onChange={(e) => setFormState((p) => ({ ...p, isTrending: e.target.checked }))}
                        className="accent-[#dc2626] h-4 w-4"
                      />
                      Trending Movie
                    </label>
                    {capabilities.canPublish && (
                      <label className="inline-flex items-center gap-2 text-xs text-[#e5e5e5] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formState.isPublished}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, isPublished: e.target.checked }))
                          }
                          className="accent-[#dc2626] h-4 w-4"
                        />
                        Published (Visible in Storefront)
                      </label>
                    )}
                    {capabilities.canChangeDemoFlag && (
                      <label className="inline-flex items-center gap-2 text-xs text-[#e5e5e5] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formState.isDemoContent}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, isDemoContent: e.target.checked }))
                          }
                          className="accent-[#dc2626] h-4 w-4"
                        />
                        Demo Catalogue Entry
                      </label>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setFormOpen(false)}
                      className="rounded-md border border-[#323232] px-4 py-2 text-xs text-[#e5e5e5] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-md bg-[#dc2626] px-5 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-60 cursor-pointer"
                    >
                      {submitting
                        ? 'Saving…'
                        : formState.id
                          ? 'Save Changes'
                          : capabilities.canPublish
                            ? 'Create Movie'
                            : 'Save Draft'}
                    </button>
                  </div>
                </form>
              )}

              {/* Search inside table */}
              <input
                type="search"
                value={movieSearch}
                onChange={(e) => setMovieSearch(e.target.value)}
                placeholder="Filter table by title, language, or director..."
                aria-label="Filter movies table"
                className="h-10 w-full max-w-sm rounded-md border border-[#2c2c2c] bg-[#121212] px-3 text-sm text-white placeholder:text-[#737373] focus:border-[#dc2626] focus:outline-none"
              />

              {/* Movie Listing Table */}
              <div className="overflow-x-auto rounded-xl border border-[#242424] bg-[#121212]">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#242424] text-[#a3a3a3] uppercase tracking-[0.05em]">
                      <th className="px-4 py-3 font-medium">Title</th>
                      <th className="px-4 py-3 font-medium">Language</th>
                      <th className="px-4 py-3 font-medium">Access</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Source</th>
                      <th className="px-4 py-3 font-medium">Year</th>
                      <th className="px-4 py-3 font-medium">Duration</th>
                      <th className="px-4 py-3 font-medium">Rating</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1e1e]">
                    {catalogSource === 'unavailable' && filteredTableMovies.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-10 text-center text-[#a3a3a3]">
                          {catalogLoading
                            ? 'Connecting to live Supabase database…'
                            : 'Live catalogue is unavailable. Use Retry above to reconnect — demo records are not shown here.'}
                        </td>
                      </tr>
                    ) : (
                      filteredTableMovies.map((movie) => {
                        const published = movie.isPublished ?? true;
                        const sourceLabel =
                          catalogSource === 'supabase'
                            ? movie.isDemoContent
                              ? 'Live DB · Demo'
                              : 'Live DB'
                            : 'Local Demo';
                        const sourceClass =
                          catalogSource === 'supabase'
                            ? movie.isDemoContent
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                            : 'text-amber-300';
                        return (
                          <tr key={movie.id} className="hover:bg-[#181818] transition-colors">
                            <td className="px-4 py-3 font-medium text-white max-w-[220px] truncate">
                              {movie.title}
                            </td>
                            <td className="px-4 py-3 text-[#d4d4d4]">{movie.languageLabel}</td>
                            <td className="px-4 py-3">
                              <AccessBadge accessType={movie.accessType} />
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`text-[11px] font-medium ${
                                  published ? 'text-emerald-400' : 'text-amber-300'
                                }`}
                              >
                                {published ? 'Published' : 'Draft'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-[11px] font-medium whitespace-nowrap ${sourceClass}`}>
                                {sourceLabel}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums text-[#d4d4d4]">
                              {movie.releaseYear}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums text-[#a3a3a3]">
                              {formatDuration(movie.duration)}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums text-white">
                              {movie.rating.toFixed(1)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditForm(movie)}
                                  aria-label={`Edit ${movie.title}`}
                                  className="rounded border border-[#2c2c2c] p-1.5 text-[#d4d4d4] hover:border-white hover:text-white cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                {capabilities.canDeleteMovie && (
                                  <button
                                    type="button"
                                    onClick={() => void deleteMovie(movie.id)}
                                    aria-label={`Delete ${movie.title}`}
                                    className="rounded border border-[#2c2c2c] p-1.5 text-[#d4d4d4] hover:border-[#dc2626] hover:text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {section === 'categories' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Categories & Genres</h1>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {GENRES.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-lg border border-[#242424] bg-[#121212] p-4 space-y-1"
                  >
                    <div className="flex justify-between items-center">
                      <p className="font-display text-sm font-semibold text-white">{g.label}</p>
                      <span className="font-mono text-xs tabular-nums text-[#a3a3a3]">
                        {movies.filter((m) => m.genre.includes(g.id)).length} titles
                      </span>
                    </div>
                    <p className="text-xs text-[#a3a3a3]">{g.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LANGUAGES */}
          {section === 'languages' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Languages</h1>
              <div className="grid gap-4 md:grid-cols-3">
                {LANGUAGES.map((lang) => (
                  <div
                    key={lang.code}
                    className="rounded-xl border border-[#242424] bg-[#121212] p-5 space-y-2"
                  >
                    <p className="text-xs text-[#dc2626]">{lang.nativeLabel}</p>
                    <h2 className="font-display text-lg font-semibold text-white">{lang.name}</h2>
                    <p className="font-mono text-2xl font-bold tabular-nums text-white">
                      {movies.filter((m) => m.language === lang.code).length}
                    </p>
                    <p className="text-xs text-[#a3a3a3]">
                      Categories: {lang.subCategories.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* USERS & ROLES (ADMIN ONLY) */}
          {section === 'users' && capabilities.canManageRoles && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white">Users & Roles</h1>
                  <p className="mt-1 text-xs text-[#a3a3a3]">
                    Reads from <code className="text-[#d4d4d4]">public.profiles</code> and{' '}
                    <code className="text-[#d4d4d4]">public.user_roles</code>. Removal of the final
                    administrator is blocked by PostgreSQL.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void refreshAdminUsers()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] px-3 py-2 text-xs text-[#d4d4d4] hover:text-white cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Refresh Directory
                </button>
              </div>

              {(adminUsersError || roleActionError) && (
                <div className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-100">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                  <p>{roleActionError ?? adminUsersError}</p>
                </div>
              )}

              <div className="overflow-x-auto rounded-xl border border-[#242424] bg-[#121212]">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#242424] text-[#a3a3a3] uppercase tracking-[0.05em]">
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">User ID</th>
                      <th className="px-4 py-3 font-medium">Language</th>
                      <th className="px-4 py-3 font-medium">Roles (Grant / Revoke)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1e1e]">
                    {adminUsersLoading ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-[#a3a3a3]">
                          Loading directory…
                        </td>
                      </tr>
                    ) : adminUsersDirectory.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-[#a3a3a3]">
                          No user profiles returned from Supabase.
                        </td>
                      </tr>
                    ) : (
                      adminUsersDirectory.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-3 font-medium text-white">{u.fullName}</td>
                          <td className="px-4 py-3 font-mono text-[11px] text-[#8a8a8a]">
                            {u.id.slice(0, 8)}…
                          </td>
                          <td className="px-4 py-3 capitalize text-[#d4d4d4]">
                            {u.preferredLanguage}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              {ROLE_OPTIONS.map((role) => {
                                const hasRole = u.roles.includes(role);
                                const busy = busyRoleKey === `${u.id}:${role}`;
                                return (
                                  <button
                                    key={role}
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleToggleUserRole(u.id, role, hasRole)}
                                    className={`rounded border px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide transition-colors cursor-pointer disabled:opacity-50 ${
                                      hasRole
                                        ? 'border-[#dc2626] bg-[#dc2626]/20 text-white hover:bg-[#dc2626]/35'
                                        : 'border-[#323232] bg-[#0d0d0d] text-[#a3a3a3] hover:border-white hover:text-white'
                                    }`}
                                  >
                                    {busy ? '…' : `${hasRole ? 'Revoke' : 'Grant'} ${role}`}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBSCRIPTIONS (ADMIN ONLY) */}
          {section === 'subscriptions' && capabilities.canManageRoles && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Subscription Plans (INR)</h1>
              <div className="grid gap-4 md:grid-cols-3">
                {PRICING_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-xl border border-[#242424] bg-[#121212] p-5 space-y-2"
                  >
                    <h2 className="font-display text-lg font-semibold text-white">{plan.name}</h2>
                    <p className="font-mono text-3xl font-bold tabular-nums text-white">
                      {formatInr(plan.priceInr)}
                    </p>
                    <p className="text-xs text-[#a3a3a3]">{plan.billingLabel}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#a3a3a3]">{PRICING_CONFIG.disclaimer}</p>
            </div>
          )}

          {/* ADVERTISING (ADMIN ONLY) */}
          {section === 'advertising' && capabilities.canManageRoles && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">
                Advertising Configuration
              </h1>
              <p className="text-xs text-[#a3a3a3]">
                Preview ad slot rules for FREE content. Real ad servers connect in Stage 3.
              </p>
              <div className="space-y-3">
                {adSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-col gap-3 rounded-xl border border-[#242424] bg-[#121212] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-white">{slot.name}</p>
                      <p className="text-xs text-[#a3a3a3]">
                        Placement: {slot.placement} · Provider: {slot.providerStatus}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      {slot.placement === 'pre-roll' || slot.placement === 'mid-roll' ? (
                        <label className="text-xs text-[#a3a3a3] flex items-center gap-2">
                          Skip (s)
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={slot.skipAfterSeconds}
                            onChange={(e) =>
                              updateAdSlot(slot.id, { skipAfterSeconds: Number(e.target.value) })
                            }
                            className="h-8 w-16 rounded border border-[#323232] bg-[#0e0e0e] px-2 font-mono text-white"
                          />
                        </label>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => updateAdSlot(slot.id, { enabled: !slot.enabled })}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          slot.enabled
                            ? 'bg-[#dc2626] text-white'
                            : 'border border-[#323232] text-[#a3a3a3]'
                        }`}
                      >
                        {slot.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BANNERS */}
          {section === 'banners' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Hero Banners</h1>
              <div className="space-y-3">
                {banners.map((banner) => (
                  <div
                    key={banner.id}
                    className="flex flex-col gap-3 rounded-xl border border-[#242424] bg-[#121212] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">{banner.title}</p>
                      <p className="text-xs text-[#a3a3a3]">{banner.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBannerActive(banner.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer self-start sm:self-auto ${
                        banner.isActive
                          ? 'bg-[#dc2626] text-white'
                          : 'border border-[#323232] text-[#a3a3a3]'
                      }`}
                    >
                      {banner.isActive ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REPORTS */}
          {section === 'reports' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Catalogue Reports</h1>
              <div className="rounded-xl border border-[#242424] bg-[#121212] p-6 space-y-3 text-sm">
                <p className="flex justify-between border-b border-[#202020] pb-2">
                  <span className="text-[#a3a3a3]">Total Catalogue Entries</span>
                  <span className="font-mono tabular-nums text-white">
                    {catalogSource === 'unavailable' ? '—' : stats.total}
                  </span>
                </p>
                <p className="flex justify-between border-b border-[#202020] pb-2">
                  <span className="text-[#a3a3a3]">Unpublished Drafts</span>
                  <span className="font-mono tabular-nums text-white">
                    {catalogSource === 'unavailable' ? '—' : stats.draftCount}
                  </span>
                </p>
                <p className="flex justify-between border-b border-[#202020] pb-2">
                  <span className="text-[#a3a3a3]">Trending Entries</span>
                  <span className="font-mono tabular-nums text-white">
                    {catalogSource === 'unavailable' ? '—' : stats.trendingCount}
                  </span>
                </p>
                <p className="flex justify-between border-b border-[#202020] pb-2">
                  <span className="text-[#a3a3a3]">Video Sources Attached</span>
                  <span className="font-mono tabular-nums text-amber-300">
                    {catalogSource === 'unavailable'
                      ? '—'
                      : movies.filter((m) => Boolean(m.videoUrl)).length}
                  </span>
                </p>
                <p className="text-xs text-[#8a8a8a] pt-2">
                  Streaming analytics, revenue telemetry, and playback QoE metrics will populate
                  once licensed video delivery and payments go live.
                </p>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {section === 'settings' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Platform Settings</h1>
              <div className="rounded-xl border border-[#242424] bg-[#121212] p-6 space-y-4 text-sm">
                <div className="flex justify-between border-b border-[#202020] pb-3">
                  <span className="text-[#a3a3a3]">Brand Name</span>
                  <span className="text-white font-medium">CineSetu OTT</span>
                </div>
                <div className="flex justify-between border-b border-[#202020] pb-3">
                  <span className="text-[#a3a3a3]">Tagline</span>
                  <span className="text-white">Stories Without Borders.</span>
                </div>
                <div className="flex justify-between border-b border-[#202020] pb-3">
                  <span className="text-[#a3a3a3]">Currency</span>
                  <span className="font-mono text-white">
                    {PRICING_CONFIG.currency} ({PRICING_CONFIG.currencySymbol})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a3a3a3]">Catalogue Source</span>
                  <span
                    className={
                      catalogSource === 'supabase'
                        ? 'text-emerald-400'
                        : catalogSource === 'unavailable'
                          ? 'text-red-400'
                          : 'text-amber-300'
                    }
                  >
                    {catalogSource === 'supabase'
                      ? 'Live Supabase Database (RLS Enforced)'
                      : catalogSource === 'unavailable'
                        ? 'Supabase Unavailable (No Demo Fallback)'
                        : 'Local Demo Data (Supabase Not Configured)'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
