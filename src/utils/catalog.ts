import type {
  FilterState,
  GenreName,
  LanguageCode,
  Movie,
  MovieSubCategory,
  PlanId,
  WatchHistoryItem,
} from '../types';

/**
 * Strictly returns only movies belonging to the selected language.
 * Prevents accidental mixing of English, Hindi, and Assamese catalogues.
 */
export function filterByLanguage(
  movies: Movie[],
  language: LanguageCode,
  subCategory?: MovieSubCategory | 'All'
): Movie[] {
  return movies.filter((movie) => {
    if (movie.language !== language) return false;
    if (!subCategory || subCategory === 'All') return true;
    return movie.subCategories.includes(subCategory);
  });
}

/**
 * Multi-facet search and filter function covering title, actors, director,
 * genres, language, year, access type, rating, and sort order.
 */
export function searchAndFilterMovies(movies: Movie[], filters: FilterState): Movie[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = movies.filter((movie) => {
    if (filters.language !== 'all' && movie.language !== filters.language) {
      return false;
    }
    if (filters.genre !== 'all' && !movie.genre.includes(filters.genre)) {
      return false;
    }
    if (filters.year !== 'all' && movie.releaseYear !== filters.year) {
      return false;
    }
    if (filters.accessType !== 'all' && movie.accessType !== filters.accessType) {
      return false;
    }
    if (filters.minRating > 0 && movie.rating < filters.minRating) {
      return false;
    }
    if (!q) return true;

    const haystack = [
      movie.title,
      movie.description,
      movie.director,
      movie.languageLabel,
      ...movie.cast,
      ...movie.genre,
      ...movie.subCategories,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'newest':
      sorted.sort((a, b) => b.releaseYear - a.releaseYear || b.rating - a.rating);
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.releaseYear - a.releaseYear);
      break;
    case 'title':
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'trending':
    default:
      sorted.sort((a, b) => {
        const trendDiff = Number(b.isTrending) - Number(a.isTrending);
        if (trendDiff !== 0) return trendDiff;
        return b.rating - a.rating;
      });
      break;
  }

  return sorted;
}

export function getSimilarMovies(movies: Movie[], target: Movie, limit = 8): Movie[] {
  return movies
    .filter((candidate) => candidate.id !== target.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.language === target.language) score += 3;
      const sharedGenres = candidate.genre.filter((g) => target.genre.includes(g)).length;
      score += sharedGenres * 2;
      if (candidate.accessType === target.accessType) score += 1;
      return { candidate, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.candidate.rating - a.candidate.rating)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

export function canAccessMovie(movie: Movie, activePlan: PlanId): boolean {
  if (movie.accessType === 'FREE') return true;
  return activePlan === 'monthly' || activePlan === 'yearly';
}

export function getAvailableYears(movies: Movie[]): number[] {
  const unique = Array.from(new Set(movies.map((m) => m.releaseYear)));
  return unique.sort((a, b) => b - a);
}

export interface HomepageRowSpec {
  id: string;
  title: string;
  movies: Movie[];
  ctaRoute?: string;
  ctaLabel?: string;
}

/**
 * Generates all 18 required homepage movie rows cleanly from the active catalogue.
 */
export function buildHomepageRows(
  movies: Movie[],
  watchHistory: WatchHistoryItem[] = []
): HomepageRowSpec[] {
  const byGenre = (genres: GenreName[]) =>
    movies.filter((m) => m.genre.some((g) => genres.includes(g)));

  const continueWatchingIds = new Set(watchHistory.map((w) => w.movieId));
  const continueWatchingMovies = watchHistory
    .map((item) => movies.find((m) => m.id === item.movieId))
    .filter((m): m is Movie => Boolean(m));

  const recommended = [...movies]
    .sort((a, b) => b.rating - a.rating)
    .filter((m) => !continueWatchingIds.has(m.id))
    .slice(0, 12);

  return [
    {
      id: 'trending-now',
      title: 'Trending Now',
      movies: movies.filter((m) => m.isTrending),
      ctaRoute: '/movies',
      ctaLabel: 'Browse all',
    },
    {
      id: 'latest-releases',
      title: 'Latest Releases',
      movies: [...movies]
        .filter((m) => m.isLatest || m.releaseYear >= 2025)
        .sort((a, b) => b.releaseYear - a.releaseYear || b.rating - a.rating),
      ctaRoute: '/movies',
      ctaLabel: 'View latest',
    },
    {
      id: 'free-movies',
      title: 'Free Movies',
      movies: movies.filter((m) => m.accessType === 'FREE'),
      ctaRoute: '/free',
      ctaLabel: 'All free',
    },
    {
      id: 'premium-movies',
      title: 'Premium Movies',
      movies: movies.filter((m) => m.accessType === 'PREMIUM'),
      ctaRoute: '/premium',
      ctaLabel: 'Explore premium',
    },
    {
      id: 'english-movies',
      title: 'English Movies',
      movies: filterByLanguage(movies, 'english'),
      ctaRoute: '/english',
      ctaLabel: 'English cinema',
    },
    {
      id: 'hindi-movies',
      title: 'Hindi Movies',
      movies: filterByLanguage(movies, 'hindi'),
      ctaRoute: '/hindi',
      ctaLabel: 'Hindi cinema',
    },
    {
      id: 'assamese-movies',
      title: 'Assamese Movies',
      movies: filterByLanguage(movies, 'assamese'),
      ctaRoute: '/assamese',
      ctaLabel: 'Assamese cinema',
    },
    {
      id: 'popular-in-assam',
      title: 'Popular in Assam',
      movies: movies.filter((m) => m.isPopularInAssam),
      ctaRoute: '/assamese',
      ctaLabel: 'Explore Assam',
    },
    {
      id: 'assamese-classics',
      title: 'Assamese Classics',
      movies: movies.filter(
        (m) => m.language === 'assamese' && (m.isClassic || m.subCategories.includes('Classics'))
      ),
      ctaRoute: '/assamese',
      ctaLabel: 'See classics',
    },
    {
      id: 'assamese-new-releases',
      title: 'Assamese New Releases',
      movies: movies.filter(
        (m) =>
          m.language === 'assamese' &&
          (m.isLatest || m.subCategories.includes('New Releases'))
      ),
      ctaRoute: '/assamese',
      ctaLabel: 'New in Assamese',
    },
    {
      id: 'action-adventure',
      title: 'Action and Adventure',
      movies: byGenre(['Action', 'Adventure']),
      ctaRoute: '/genres',
      ctaLabel: 'Genre explorer',
    },
    {
      id: 'romance',
      title: 'Romance',
      movies: byGenre(['Romance']),
      ctaRoute: '/genres',
      ctaLabel: 'See more',
    },
    {
      id: 'comedy',
      title: 'Comedy',
      movies: byGenre(['Comedy']),
      ctaRoute: '/genres',
      ctaLabel: 'See more',
    },
    {
      id: 'thriller',
      title: 'Thriller',
      movies: byGenre(['Thriller']),
      ctaRoute: '/genres',
      ctaLabel: 'See more',
    },
    {
      id: 'horror',
      title: 'Horror',
      movies: byGenre(['Horror']),
      ctaRoute: '/genres',
      ctaLabel: 'See more',
    },
    {
      id: 'family-entertainment',
      title: 'Family Entertainment',
      movies: byGenre(['Family', 'Animation']),
      ctaRoute: '/genres',
      ctaLabel: 'Family picks',
    },
    {
      id: 'continue-watching',
      title: 'Continue Watching',
      movies:
        continueWatchingMovies.length > 0
          ? continueWatchingMovies
          : movies.filter((m) => m.isFeatured).slice(0, 6),
      ctaRoute: '/profile',
      ctaLabel: 'Watch history',
    },
    {
      id: 'recommended-for-you',
      title: 'Recommended for You',
      movies: recommended,
      ctaRoute: '/movies',
      ctaLabel: 'Discover more',
    },
  ];
}

// Form validators (reusable across Login, Register, Forgot Password, and Admin)
export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(trimmed)) return 'Enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  return null;
}

export function validateMovieInput(input: {
  title: string;
  description: string;
  director: string;
  releaseYear: number;
  duration: number;
  rating: number;
  genre: GenreName[];
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) errors.title = 'Movie title is required.';
  if (input.description.trim().length < 20)
    errors.description = 'Description must be at least 20 characters.';
  if (!input.director.trim()) errors.director = 'Director name is required.';
  if (!Number.isFinite(input.releaseYear) || input.releaseYear < 1920 || input.releaseYear > 2035) {
    errors.releaseYear = 'Enter a release year between 1920 and 2035.';
  }
  if (!Number.isFinite(input.duration) || input.duration < 10 || input.duration > 480) {
    errors.duration = 'Duration must be between 10 and 480 minutes.';
  }
  if (!Number.isFinite(input.rating) || input.rating < 0 || input.rating > 10) {
    errors.rating = 'Rating must be between 0 and 10.';
  }
  if (input.genre.length === 0) errors.genre = 'Select at least one genre.';
  return errors;
}
