import type { DemoUserProfile, Movie, PlanId, WatchHistoryItem } from '../types';

const STORAGE_KEYS = {
  myList: 'cinesetu_stage1_my_list',
  watchHistory: 'cinesetu_stage1_watch_history',
  demoPlan: 'cinesetu_stage1_demo_plan',
  demoProfile: 'cinesetu_stage1_demo_profile',
  catalogMovies: 'cinesetu_stage1_catalog_movies',
} as const;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted iframe environments.
  }
}

/**
 * Local demo persistence adapter for Stage 1.
 * Keep calls routed through this service so Stage 2 can swap directly to Supabase tables.
 */
export const storageService = {
  getMyList(): string[] {
    return safeReadJson<string[]>(STORAGE_KEYS.myList, ['as-river-of-dawn', 'hi-rain-over-colaba']);
  },
  saveMyList(ids: string[]): void {
    safeWriteJson(STORAGE_KEYS.myList, ids);
  },

  getWatchHistory(): WatchHistoryItem[] {
    return safeReadJson<WatchHistoryItem[]>(STORAGE_KEYS.watchHistory, [
      {
        movieId: 'as-lanterns-of-dibrugarh',
        progressSeconds: 2140,
        durationSeconds: 7080,
        lastWatchedAt: '2026-12-27T18:30:00Z',
      },
      {
        movieId: 'en-meridian-station',
        progressSeconds: 1680,
        durationSeconds: 8460,
        lastWatchedAt: '2026-12-26T21:10:00Z',
      },
    ]);
  },
  saveWatchHistory(items: WatchHistoryItem[]): void {
    safeWriteJson(STORAGE_KEYS.watchHistory, items);
  },

  getDemoPlan(): PlanId {
    return safeReadJson<PlanId>(STORAGE_KEYS.demoPlan, 'free');
  },
  saveDemoPlan(plan: PlanId): void {
    safeWriteJson(STORAGE_KEYS.demoPlan, plan);
  },

  getDemoProfile(): DemoUserProfile {
    return safeReadJson<DemoUserProfile>(STORAGE_KEYS.demoProfile, {
      name: 'Guest Viewer (Demo)',
      email: 'guest.demo@cinesetu.example',
      preferredLanguage: 'assamese',
      isDemoSession: true,
    });
  },
  saveDemoProfile(profile: DemoUserProfile): void {
    safeWriteJson(STORAGE_KEYS.demoProfile, profile);
  },

  getCatalogMovies(seed: Movie[]): Movie[] {
    const stored = safeReadJson<Movie[] | null>(STORAGE_KEYS.catalogMovies, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) return seed;
    return stored;
  },
  saveCatalogMovies(movies: Movie[]): void {
    safeWriteJson(STORAGE_KEYS.catalogMovies, movies);
  },
  resetCatalogMovies(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.catalogMovies);
    } catch {
      // Ignore
    }
  },
};
