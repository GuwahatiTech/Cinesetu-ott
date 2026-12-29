export type LanguageCode = 'english' | 'hindi' | 'assamese';

export type AccessType = 'FREE' | 'PREMIUM';

export type GenreName =
  | 'Action'
  | 'Adventure'
  | 'Comedy'
  | 'Drama'
  | 'Romance'
  | 'Thriller'
  | 'Horror'
  | 'Mystery'
  | 'Documentary'
  | 'Animation'
  | 'Family'
  | 'Historical';

export type EnglishSubCategory = 'Hollywood' | 'British' | 'International';
export type HindiSubCategory = 'Bollywood' | 'Independent' | 'Classics';
export type AssameseSubCategory =
  | 'Feature Films'
  | 'Classics'
  | 'New Releases'
  | 'Independent'
  | 'Family Entertainment'
  | 'Award-Winning';

export type MovieSubCategory =
  | EnglishSubCategory
  | HindiSubCategory
  | AssameseSubCategory;

export interface MovieArtworkTheme {
  from: string;
  via: string;
  to: string;
  accent: string;
  objectPosition?: string;
  imageFilter?: string;
  motif: 'river' | 'noir' | 'horizon' | 'monsoon' | 'lantern' | 'fort' | 'fog' | 'prism';
}

export interface Movie {
  id: string;
  title: string;
  description: string;
  language: LanguageCode;
  languageLabel: string;
  subCategories: MovieSubCategory[];
  releaseYear: number;
  duration: number; // minutes
  genre: GenreName[];
  rating: number; // 0-10
  poster: string;
  backdrop: string;
  artworkTheme: MovieArtworkTheme;
  accessType: AccessType;
  isFeatured: boolean;
  isTrending: boolean;
  isLatest: boolean;
  isPopularInAssam?: boolean;
  isClassic?: boolean;
  isAwardWinning?: boolean;
  isDemoContent: boolean;
  isPublished?: boolean;
  cast: string[];
  director: string;
  subtitles: string[];
  audioTracks: string[];
  videoUrl: string | null; // Strictly null for demo metadata until licensed videos are attached
  trailerUrl: string | null;
  ageRating: 'U' | 'U/A 13+' | 'U/A 16+' | 'A';
}

export interface LanguageInfo {
  code: LanguageCode;
  name: string;
  nativeLabel: string;
  headline: string;
  description: string;
  heroImage: string;
  subCategories: string[];
}

export interface GenreInfo {
  id: GenreName;
  label: string;
  description: string;
  accentColor: string;
}

export type PlanId = 'free' | 'monthly' | 'yearly';

export interface PricingPlan {
  id: PlanId;
  name: string;
  audience: string;
  priceInr: number;
  billingCycle: 'forever' | 'month' | 'year';
  billingLabel: string;
  description: string;
  features: string[];
  highlighted: boolean;
  ctaLabel: string;
}

export interface WatchHistoryItem {
  movieId: string;
  progressSeconds: number;
  durationSeconds: number;
  lastWatchedAt: string;
}

export interface DemoUserProfile {
  name: string;
  email: string;
  preferredLanguage: LanguageCode;
  isDemoSession: true;
}

export interface AdminBanner {
  id: string;
  title: string;
  movieId: string;
  subtitle: string;
  isActive: boolean;
  priority: number;
}

export interface AdSlotConfig {
  id: string;
  name: string;
  placement: 'pre-roll' | 'mid-roll' | 'pause-screen' | 'browse-banner';
  enabled: boolean;
  skipAfterSeconds: number;
  providerStatus: 'Not connected (Stage 2/3 integration)';
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
  region: string;
  joinedDate: string;
  status: 'Active' | 'Paused';
}

export interface FilterState {
  query: string;
  language: LanguageCode | 'all';
  genre: GenreName | 'all';
  year: number | 'all';
  accessType: AccessType | 'all';
  minRating: number;
  sortBy: 'trending' | 'newest' | 'rating' | 'title';
}

export type AdminSection =
  | 'overview'
  | 'movies'
  | 'categories'
  | 'languages'
  | 'users'
  | 'subscriptions'
  | 'advertising'
  | 'banners'
  | 'reports'
  | 'settings';
