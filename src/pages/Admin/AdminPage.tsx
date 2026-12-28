import { useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CreditCard,
  Film,
  Globe,
  Image,
  LayoutDashboard,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  ShieldAlert,
  Tags,
  Trash2,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { AccessBadge } from '../../components/common/AccessBadge';
import { GENRES } from '../../data/genres';
import { LANGUAGES } from '../../data/languages';
import { PRICING_CONFIG, PRICING_PLANS } from '../../data/pricing';
import { useApp } from '../../hooks/useAppContext';
import type {
  AccessType,
  AdminSection,
  GenreName,
  LanguageCode,
  Movie,
} from '../../types';
import { validateMovieInput } from '../../utils/catalog';
import { formatDuration, formatInr } from '../../utils/format';

const SIDEBAR_ITEMS: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'movies', label: 'Movies', icon: Film },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'languages', label: 'Languages', icon: Globe },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
  { id: 'advertising', label: 'Advertising', icon: Tv },
  { id: 'banners', label: 'Banners', icon: Image },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ARTWORK_PRESETS = [
  { label: 'No Photo (Typographic Poster)', value: '' },
  { label: 'Brahmaputra Dawn Still', value: '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg' },
  { label: 'Assam Tea Mist Still', value: '/src/assets/images/assam_tea_twilight_1798482941113.jpg' },
  { label: 'Mumbai Noir Rain Still', value: '/src/assets/images/hindi_mumbai_noir_1798482940162.jpg' },
  { label: 'Desert Fort Epic Still', value: '/src/assets/images/hindi_desert_epic_1798482940377.jpg' },
  { label: 'Coastal Observatory Still', value: '/src/assets/images/english_coastal_observatory_1798482942986.jpg' },
  { label: 'Alpine Bridge Still', value: '/src/assets/images/english_alpine_bridge_1798482940219.jpg' },
];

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
  poster: string;
  backdrop: string;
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
  poster: '',
  backdrop: '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg',
};

export function AdminPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const {
    movies,
    addMovie,
    updateMovie,
    deleteMovie,
    resetCatalog,
    banners,
    toggleBannerActive,
    adSlots,
    updateAdSlot,
    adminUsers,
    showToast,
  } = useApp();

  const [section, setSection] = useState<AdminSection>('overview');
  const [formOpen, setFormOpen] = useState(false);
  const [formState, setFormState] = useState<MovieFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [movieSearch, setMovieSearch] = useState('');

  const stats = useMemo(() => {
    const freeCount = movies.filter((m) => m.accessType === 'FREE').length;
    const premiumCount = movies.filter((m) => m.accessType === 'PREMIUM').length;
    const featuredCount = movies.filter((m) => m.isFeatured).length;
    const trendingCount = movies.filter((m) => m.isTrending).length;
    return { total: movies.length, freeCount, premiumCount, featuredCount, trendingCount };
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
    setFormState(EMPTY_FORM);
    setFormErrors({});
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
      poster: movie.poster,
      backdrop: movie.backdrop,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const handleFileUpload = (file: File | undefined, target: 'poster' | 'backdrop') => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormState((prev) => ({ ...prev, [target]: reader.result as string }));
        showToast(`Loaded local ${target} preview.`, 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleGenreSelection = (g: GenreName) => {
    setFormState((prev) => ({
      ...prev,
      genre: prev.genre.includes(g) ? prev.genre.filter((x) => x !== g) : [...prev.genre, g],
    }));
  };

  const handleMovieSubmit = (e: FormEvent) => {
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
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const langObj = LANGUAGES.find((l) => l.code === formState.language)!;
    const castArray = formState.castText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const existing = formState.id ? movies.find((m) => m.id === formState.id) : undefined;
    const moviePayload: Movie = {
      id: formState.id ?? `demo-${Date.now()}`,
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
      poster: formState.poster,
      backdrop: formState.backdrop || ARTWORK_PRESETS[1].value,
      artworkTheme: existing?.artworkTheme ?? {
        from: '#2b1b19',
        via: '#161619',
        to: '#090909',
        accent: '#dc2626',
        motif: 'horizon',
      },
      accessType: formState.accessType,
      isFeatured: formState.isFeatured,
      isTrending: formState.isTrending,
      isLatest: formState.releaseYear >= 2025,
      isPopularInAssam: existing?.isPopularInAssam ?? formState.language === 'assamese',
      isClassic: existing?.isClassic ?? formState.releaseYear < 2000,
      isDemoContent: true,
      cast: castArray.length > 0 ? castArray : ['Demo Cast Ensemble'],
      director: formState.director.trim(),
      subtitles: existing?.subtitles ?? ['English', langObj.name],
      audioTracks: existing?.audioTracks ?? [`${langObj.name} Stereo`],
      videoUrl: null,
      trailerUrl: null,
      ageRating: existing?.ageRating ?? 'U/A 13+',
    };

    if (existing) {
      updateMovie(moviePayload);
    } else {
      addMovie(moviePayload);
    }
    setFormOpen(false);
    setFormState(EMPTY_FORM);
    setFormErrors({});
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-20 pb-20 sm:px-6 lg:px-10 lg:pt-24">
      {/* Stage 1 Security & Demo Notice */}
      <div className="mb-6 flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs leading-relaxed text-amber-100 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <p>
            <span className="font-semibold">Admin Console UI Preview (Demo Data Only):</span>{' '}
            No insecure frontend-only password protects this screen. Real role-based administrator
            authorization will be enforced via Supabase in Stage 2/3.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="text-xs font-medium text-white underline underline-offset-2 whitespace-nowrap cursor-pointer self-start sm:self-auto"
        >
          Back to Storefront
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        {/* Sidebar */}
        <aside className="rounded-xl border border-[#242424] bg-[#121212] p-3 h-fit">
          <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8a8a8a]">
            Admin Console
          </p>
          <nav className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col" aria-label="Admin sections">
            {SIDEBAR_ITEMS.map((item) => {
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
                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex items-center gap-2 rounded-md bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Movie
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  { label: 'Total Demo Titles', value: stats.total },
                  { label: 'Free (Ad-Supported)', value: stats.freeCount },
                  { label: 'Premium Catalogue', value: stats.premiumCount },
                  { label: 'Featured Spotlight', value: stats.featuredCount },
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
                    onClick={resetCatalog}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] px-3 py-2 text-xs text-[#d4d4d4] hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Seed
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormState(EMPTY_FORM);
                      setFormErrors({});
                      setFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#dc2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Movie
                  </button>
                </div>
              </div>

              {/* Add / Edit Movie Form */}
              {formOpen && (
                <form
                  onSubmit={handleMovieSubmit}
                  noValidate
                  className="rounded-xl border border-[#323232] bg-[#141414] p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                    <h2 className="font-display text-lg font-semibold text-white">
                      {formState.id ? 'Edit Demo Movie' : 'Add New Demo Movie'}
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
                        placeholder="Movie title (DEMO)"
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

                    <div className="space-y-1">
                      <label htmlFor="adm-access" className="text-xs text-[#d4d4d4]">
                        Access Type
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

                  {/* Poster & Backdrop Upload / Preset UI */}
                  <div className="grid gap-4 sm:grid-cols-2 border-t border-[#242424] pt-4">
                    <div className="space-y-2">
                      <label htmlFor="adm-poster-preset" className="block text-xs text-[#d4d4d4]">
                        Poster Artwork (Preset or Local File Preview)
                      </label>
                      <select
                        id="adm-poster-preset"
                        value={ARTWORK_PRESETS.some((p) => p.value === formState.poster) ? formState.poster : ''}
                        onChange={(e) => setFormState((p) => ({ ...p, poster: e.target.value }))}
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-xs text-white"
                      >
                        {ARTWORK_PRESETS.map((preset) => (
                          <option key={preset.label} value={preset.value}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="file"
                        accept="image/*"
                        aria-label="Upload poster image preview"
                        onChange={(e) => handleFileUpload(e.target.files?.[0], 'poster')}
                        className="block w-full text-xs text-[#a3a3a3] file:mr-3 file:rounded file:border-0 file:bg-[#242424] file:px-3 file:py-1.5 file:text-xs file:text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="adm-backdrop-preset" className="block text-xs text-[#d4d4d4]">
                        Backdrop Artwork (Preset or Local File Preview)
                      </label>
                      <select
                        id="adm-backdrop-preset"
                        value={ARTWORK_PRESETS.some((p) => p.value === formState.backdrop) ? formState.backdrop : ''}
                        onChange={(e) => setFormState((p) => ({ ...p, backdrop: e.target.value }))}
                        className="h-10 w-full rounded-md border border-[#323232] bg-[#0d0d0d] px-3 text-xs text-white"
                      >
                        {ARTWORK_PRESETS.slice(1).map((preset) => (
                          <option key={preset.label} value={preset.value}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="file"
                        accept="image/*"
                        aria-label="Upload backdrop image preview"
                        onChange={(e) => handleFileUpload(e.target.files?.[0], 'backdrop')}
                        className="block w-full text-xs text-[#a3a3a3] file:mr-3 file:rounded file:border-0 file:bg-[#242424] file:px-3 file:py-1.5 file:text-xs file:text-white"
                      />
                    </div>
                  </div>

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
                      className="rounded-md bg-[#dc2626] px-5 py-2 text-xs font-semibold text-white hover:bg-[#b91c1c] cursor-pointer"
                    >
                      {formState.id ? 'Save Changes' : 'Create Demo Movie'}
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
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#242424] text-[#a3a3a3] uppercase tracking-[0.05em]">
                      <th className="px-4 py-3 font-medium">Title</th>
                      <th className="px-4 py-3 font-medium">Language</th>
                      <th className="px-4 py-3 font-medium">Access</th>
                      <th className="px-4 py-3 font-medium">Year</th>
                      <th className="px-4 py-3 font-medium">Duration</th>
                      <th className="px-4 py-3 font-medium">Rating</th>
                      <th className="px-4 py-3 font-medium">Flags</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1e1e]">
                    {filteredTableMovies.map((movie) => (
                      <tr key={movie.id} className="hover:bg-[#181818] transition-colors">
                        <td className="px-4 py-3 font-medium text-white max-w-[220px] truncate">
                          {movie.title}
                        </td>
                        <td className="px-4 py-3 text-[#d4d4d4]">{movie.languageLabel}</td>
                        <td className="px-4 py-3">
                          <AccessBadge accessType={movie.accessType} />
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
                        <td className="px-4 py-3 text-[#a3a3a3]">
                          {[
                            movie.isFeatured ? 'Featured' : '',
                            movie.isTrending ? 'Trending' : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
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
                            <button
                              type="button"
                              onClick={() => deleteMovie(movie.id)}
                              aria-label={`Delete ${movie.title}`}
                              className="rounded border border-[#2c2c2c] p-1.5 text-[#d4d4d4] hover:border-[#dc2626] hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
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
                  <div key={g.id} className="rounded-lg border border-[#242424] bg-[#121212] p-4 space-y-1">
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
                  <div key={lang.code} className="rounded-xl border border-[#242424] bg-[#121212] p-5 space-y-2">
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

          {/* USERS */}
          {section === 'users' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Demo Users Directory</h1>
              <div className="overflow-x-auto rounded-xl border border-[#242424] bg-[#121212]">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#242424] text-[#a3a3a3] uppercase tracking-[0.05em]">
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Region</th>
                      <th className="px-4 py-3 font-medium">Plan</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1e1e]">
                    {adminUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-medium text-white">{u.name}</td>
                        <td className="px-4 py-3 text-[#a3a3a3]">{u.email}</td>
                        <td className="px-4 py-3 text-[#d4d4d4]">{u.region}</td>
                        <td className="px-4 py-3 uppercase text-[#e5e5e5]">{u.plan}</td>
                        <td className="px-4 py-3 text-[#d4d4d4]">{u.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBSCRIPTIONS */}
          {section === 'subscriptions' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Subscription Plans (INR)</h1>
              <div className="grid gap-4 md:grid-cols-3">
                {PRICING_PLANS.map((plan) => (
                  <div key={plan.id} className="rounded-xl border border-[#242424] bg-[#121212] p-5 space-y-2">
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

          {/* ADVERTISING */}
          {section === 'advertising' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">
                Advertising Configuration
              </h1>
              <p className="text-xs text-[#a3a3a3]">
                Configure placeholder ad slot rules for FREE content. Real ad servers connect in
                Stage 2/3.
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
                  <span className="font-mono tabular-nums text-white">{stats.total}</span>
                </p>
                <p className="flex justify-between border-b border-[#202020] pb-2">
                  <span className="text-[#a3a3a3]">Trending Entries</span>
                  <span className="font-mono tabular-nums text-white">{stats.trendingCount}</span>
                </p>
                <p className="flex justify-between border-b border-[#202020] pb-2">
                  <span className="text-[#a3a3a3]">Video Sources Attached</span>
                  <span className="font-mono tabular-nums text-amber-300">0 (Stage 1 Demo)</span>
                </p>
                <p className="text-xs text-[#8a8a8a] pt-2">
                  Streaming analytics, revenue telemetry, and playback QoE metrics will populate
                  once Stage 2/3 video delivery and payments go live.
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
                  <span className="font-mono text-white">{PRICING_CONFIG.currency} ({PRICING_CONFIG.currencySymbol})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a3a3a3]">Data Backend</span>
                  <span className="text-amber-300">Local Demo State (Supabase Ready)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
