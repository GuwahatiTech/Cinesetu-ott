import type { MovieRow, MovieInsert, WatchHistoryRow } from '../types/database';
import type {
  GenreName,
  Movie,
  MovieArtworkTheme,
  MovieSubCategory,
  WatchHistoryItem,
} from '../types';

const DEFAULT_THEME: MovieArtworkTheme = {
  from: '#1f1f1f',
  via: '#121212',
  to: '#090909',
  accent: '#dc2626',
  motif: 'horizon',
};

const VALID_MOTIFS: ReadonlySet<MovieArtworkTheme['motif']> = new Set([
  'river',
  'noir',
  'horizon',
  'monsoon',
  'lantern',
  'fort',
  'fog',
  'prism',
]);

export function isPlaceholderAnonKey(key: string | undefined | null): boolean {
  if (!key) return true;
  const trimmed = key.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('your_supabase') ||
    lower.includes('placeholder') ||
    lower.includes('example') ||
    trimmed.length < 20
  );
}

export function isSafeSupabaseUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return Boolean(parsed.hostname);
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isApprovedHttpsMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  return isApprovedHttpsMediaUrl(trimmed);
}

export function isSafeStreamUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function slugifyIdentifier(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeArtworkTheme(raw: unknown): MovieArtworkTheme {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_THEME;
  }
  const obj = raw as Record<string, unknown>;
  const motifCandidate = obj.motif;
  const motif: MovieArtworkTheme['motif'] =
    typeof motifCandidate === 'string' &&
    VALID_MOTIFS.has(motifCandidate as MovieArtworkTheme['motif'])
      ? (motifCandidate as MovieArtworkTheme['motif'])
      : DEFAULT_THEME.motif;

  return {
    from: typeof obj.from === 'string' ? obj.from : DEFAULT_THEME.from,
    via: typeof obj.via === 'string' ? obj.via : DEFAULT_THEME.via,
    to: typeof obj.to === 'string' ? obj.to : DEFAULT_THEME.to,
    accent: typeof obj.accent === 'string' ? obj.accent : DEFAULT_THEME.accent,
    objectPosition: typeof obj.objectPosition === 'string' ? obj.objectPosition : undefined,
    imageFilter: typeof obj.imageFilter === 'string' ? obj.imageFilter : undefined,
    motif,
  };
}

export function mapMovieRowToDomain(row: MovieRow, genres: GenreName[]): Movie {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    language: row.language,
    languageLabel: row.language_label,
    subCategories: row.sub_categories as MovieSubCategory[],
    releaseYear: row.release_year,
    duration: row.duration_minutes,
    genre: genres,
    rating: Number(row.rating),
    poster: isApprovedHttpsMediaUrl(row.poster_url) ? row.poster_url : '',
    backdrop: isApprovedHttpsMediaUrl(row.backdrop_url) ? row.backdrop_url : '',
    artworkTheme: normalizeArtworkTheme(row.artwork_theme),
    accessType: row.access_type,
    isFeatured: row.is_featured,
    isTrending: row.is_trending,
    isLatest: row.is_latest,
    isPopularInAssam: row.is_popular_in_assam,
    isClassic: row.is_classic,
    isAwardWinning: row.is_award_winning,
    isDemoContent: Boolean(row.is_demo_content),
    isPublished: Boolean(row.is_published),
    cast: row.cast_members,
    director: row.director,
    subtitles: row.subtitles,
    audioTracks: row.audio_tracks,
    videoUrl: isSafeStreamUrl(row.video_url) ? row.video_url : null,
    trailerUrl: isSafeStreamUrl(row.trailer_url) ? row.trailer_url : null,
    ageRating: row.age_rating,
  };
}

export function mapDomainMovieToInsert(movie: Movie, createdBy?: string | null): MovieInsert {
  const safeId = slugifyIdentifier(movie.id);
  return {
    id: safeId,
    slug: safeId,
    title: movie.title.trim(),
    description: movie.description.trim(),
    language: movie.language,
    language_label: movie.languageLabel.trim(),
    sub_categories: movie.subCategories,
    release_year: movie.releaseYear,
    duration_minutes: movie.duration,
    rating: Number(movie.rating.toFixed(1)),
    age_rating: movie.ageRating,
    poster_url: isApprovedHttpsMediaUrl(movie.poster) ? movie.poster.trim() : '',
    backdrop_url: isApprovedHttpsMediaUrl(movie.backdrop) ? movie.backdrop.trim() : '',
    artwork_theme: movie.artworkTheme,
    access_type: movie.accessType,
    is_featured: Boolean(movie.isFeatured),
    is_trending: Boolean(movie.isTrending),
    is_latest: Boolean(movie.isLatest),
    is_popular_in_assam: Boolean(movie.isPopularInAssam),
    is_classic: Boolean(movie.isClassic),
    is_award_winning: Boolean(movie.isAwardWinning),
    is_demo_content: Boolean(movie.isDemoContent),
    is_published: Boolean(movie.isPublished ?? false),
    cast_members: movie.cast,
    director: movie.director.trim(),
    subtitles: movie.subtitles,
    audio_tracks: movie.audioTracks,
    video_url: isSafeStreamUrl(movie.videoUrl) ? movie.videoUrl!.trim() : null,
    trailer_url: isSafeStreamUrl(movie.trailerUrl) ? movie.trailerUrl!.trim() : null,
    created_by: createdBy ?? null,
  };
}

/**
 * Editor INSERT mapper strictly matching `enforce_movie_admin_only_fields()`:
 * forces FREE access, NULL media URLs, unpublished draft (`is_published = false`),
 * and `is_demo_content = true`.
 */
export function mapDomainMovieToEditorInsert(movie: Movie, createdBy: string): MovieInsert {
  const safeId = slugifyIdentifier(movie.id);
  return {
    id: safeId,
    slug: safeId,
    title: movie.title.trim(),
    description: movie.description.trim(),
    language: movie.language,
    language_label: movie.languageLabel.trim(),
    sub_categories: movie.subCategories,
    release_year: movie.releaseYear,
    duration_minutes: movie.duration,
    rating: Number(movie.rating.toFixed(1)),
    age_rating: movie.ageRating,
    poster_url: isApprovedHttpsMediaUrl(movie.poster) ? movie.poster.trim() : '',
    backdrop_url: isApprovedHttpsMediaUrl(movie.backdrop) ? movie.backdrop.trim() : '',
    artwork_theme: movie.artworkTheme,
    access_type: 'FREE',
    is_featured: Boolean(movie.isFeatured),
    is_trending: Boolean(movie.isTrending),
    is_latest: Boolean(movie.isLatest),
    is_popular_in_assam: Boolean(movie.isPopularInAssam),
    is_classic: Boolean(movie.isClassic),
    is_award_winning: Boolean(movie.isAwardWinning),
    is_demo_content: true,
    is_published: false,
    cast_members: movie.cast,
    director: movie.director.trim(),
    subtitles: movie.subtitles,
    audio_tracks: movie.audioTracks,
    video_url: null,
    trailer_url: null,
    created_by: createdBy,
  };
}

/**
 * Editor UPDATE mapper: explicitly omits admin-only fields
 * (`access_type`, `video_url`, `trailer_url`, `is_published`, `is_demo_content`)
 * plus immutable identity/audit columns (`id`, `created_by`, `created_at`, `updated_at`).
 */
export function mapDomainMovieToEditorUpdate(movie: Movie) {
  const safeId = slugifyIdentifier(movie.id);
  return {
    slug: safeId,
    title: movie.title.trim(),
    description: movie.description.trim(),
    language: movie.language,
    language_label: movie.languageLabel.trim(),
    sub_categories: movie.subCategories,
    release_year: movie.releaseYear,
    duration_minutes: movie.duration,
    rating: Number(movie.rating.toFixed(1)),
    age_rating: movie.ageRating,
    poster_url: isApprovedHttpsMediaUrl(movie.poster) ? movie.poster.trim() : '',
    backdrop_url: isApprovedHttpsMediaUrl(movie.backdrop) ? movie.backdrop.trim() : '',
    artwork_theme: movie.artworkTheme,
    is_featured: Boolean(movie.isFeatured),
    is_trending: Boolean(movie.isTrending),
    is_latest: Boolean(movie.isLatest),
    is_popular_in_assam: Boolean(movie.isPopularInAssam),
    is_classic: Boolean(movie.isClassic),
    is_award_winning: Boolean(movie.isAwardWinning),
    cast_members: movie.cast,
    director: movie.director.trim(),
    subtitles: movie.subtitles,
    audio_tracks: movie.audioTracks,
  };
}

export function mapWatchHistoryRowToDomain(row: WatchHistoryRow): WatchHistoryItem {
  return {
    movieId: row.movie_id,
    progressSeconds: row.progress_seconds,
    durationSeconds: row.duration_seconds,
    lastWatchedAt: row.last_watched_at,
  };
}

export function buildSameOriginRedirectUrl(origin: string, hashPath = '/login'): string {
  const safeHash = hashPath.startsWith('/') ? hashPath : `/${hashPath}`;
  const base = origin.replace(/\/+$/, '');
  return `${base}/#${safeHash}`;
}
