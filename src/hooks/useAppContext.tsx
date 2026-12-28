import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_AD_SLOTS, INITIAL_ADMIN_BANNERS, INITIAL_DEMO_USERS } from '../data/adminSeed';
import { DEMO_MOVIES } from '../data/movies';
import { storageService } from '../services/storageService';
import type {
  AdminBanner,
  AdminUserRecord,
  AdSlotConfig,
  DemoUserProfile,
  Movie,
  PlanId,
  WatchHistoryItem,
} from '../types';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface AppContextValue {
  movies: Movie[];
  addMovie: (movie: Movie) => void;
  updateMovie: (movie: Movie) => void;
  deleteMovie: (movieId: string) => void;
  resetCatalog: () => void;

  myListIds: string[];
  isInMyList: (movieId: string) => boolean;
  toggleMyList: (movieId: string) => void;
  removeFromMyList: (movieId: string) => void;
  clearMyList: () => void;

  watchHistory: WatchHistoryItem[];
  recordWatchProgress: (movieId: string, progressSeconds: number, durationSeconds: number) => void;
  clearWatchHistory: () => void;

  demoPlan: PlanId;
  setDemoPlan: (plan: PlanId) => void;

  demoProfile: DemoUserProfile;
  updateDemoProfile: (patch: Partial<DemoUserProfile>) => void;

  quickViewMovie: Movie | null;
  openQuickView: (movie: Movie) => void;
  closeQuickView: () => void;

  banners: AdminBanner[];
  toggleBannerActive: (bannerId: string) => void;

  adSlots: AdSlotConfig[];
  updateAdSlot: (slotId: string, patch: Partial<AdSlotConfig>) => void;

  adminUsers: AdminUserRecord[];

  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [movies, setMovies] = useState<Movie[]>(() =>
    storageService.getCatalogMovies(DEMO_MOVIES)
  );
  const [myListIds, setMyListIds] = useState<string[]>(() => storageService.getMyList());
  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>(() =>
    storageService.getWatchHistory()
  );
  const [demoPlan, setDemoPlanState] = useState<PlanId>(() => storageService.getDemoPlan());
  const [demoProfile, setDemoProfile] = useState<DemoUserProfile>(() =>
    storageService.getDemoProfile()
  );
  const [quickViewMovie, setQuickViewMovie] = useState<Movie | null>(null);
  const [banners, setBanners] = useState<AdminBanner[]>(INITIAL_ADMIN_BANNERS);
  const [adSlots, setAdSlots] = useState<AdSlotConfig[]>(INITIAL_AD_SLOTS);
  const [adminUsers] = useState<AdminUserRecord[]>(INITIAL_DEMO_USERS);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const addMovie = useCallback(
    (movie: Movie) => {
      setMovies((prev) => {
        const next = [movie, ...prev];
        storageService.saveCatalogMovies(next);
        return next;
      });
      showToast(`Added "${movie.title}" to demo catalogue.`, 'success');
    },
    [showToast]
  );

  const updateMovie = useCallback(
    (movie: Movie) => {
      setMovies((prev) => {
        const next = prev.map((item) => (item.id === movie.id ? movie : item));
        storageService.saveCatalogMovies(next);
        return next;
      });
      showToast(`Updated "${movie.title}".`, 'success');
    },
    [showToast]
  );

  const deleteMovie = useCallback(
    (movieId: string) => {
      setMovies((prev) => {
        const next = prev.filter((item) => item.id !== movieId);
        storageService.saveCatalogMovies(next);
        return next;
      });
      setMyListIds((prev) => {
        const next = prev.filter((id) => id !== movieId);
        storageService.saveMyList(next);
        return next;
      });
      showToast('Removed movie from demo catalogue.', 'info');
    },
    [showToast]
  );

  const resetCatalog = useCallback(() => {
    storageService.resetCatalogMovies();
    setMovies(DEMO_MOVIES);
    showToast('Restored default 30-title DEMO catalogue.', 'info');
  }, [showToast]);

  const isInMyList = useCallback((movieId: string) => myListIds.includes(movieId), [myListIds]);

  const toggleMyList = useCallback(
    (movieId: string) => {
      setMyListIds((prev) => {
        const exists = prev.includes(movieId);
        const next = exists ? prev.filter((id) => id !== movieId) : [movieId, ...prev];
        storageService.saveMyList(next);
        showToast(
          exists ? 'Removed from My List (local demo state).' : 'Added to My List (local demo state).',
          exists ? 'info' : 'success'
        );
        return next;
      });
    },
    [showToast]
  );

  const removeFromMyList = useCallback(
    (movieId: string) => {
      setMyListIds((prev) => {
        const next = prev.filter((id) => id !== movieId);
        storageService.saveMyList(next);
        return next;
      });
      showToast('Removed from My List.', 'info');
    },
    [showToast]
  );

  const clearMyList = useCallback(() => {
    setMyListIds([]);
    storageService.saveMyList([]);
    showToast('Cleared My List.', 'info');
  }, [showToast]);

  const recordWatchProgress = useCallback(
    (movieId: string, progressSeconds: number, durationSeconds: number) => {
      setWatchHistory((prev) => {
        const filtered = prev.filter((item) => item.movieId !== movieId);
        const next: WatchHistoryItem[] = [
          {
            movieId,
            progressSeconds,
            durationSeconds,
            lastWatchedAt: new Date().toISOString(),
          },
          ...filtered,
        ].slice(0, 20);
        storageService.saveWatchHistory(next);
        return next;
      });
    },
    []
  );

  const clearWatchHistory = useCallback(() => {
    setWatchHistory([]);
    storageService.saveWatchHistory([]);
    showToast('Cleared local watch history.', 'info');
  }, [showToast]);

  const setDemoPlan = useCallback(
    (plan: PlanId) => {
      setDemoPlanState(plan);
      storageService.saveDemoPlan(plan);
      const label = plan === 'free' ? 'Free Plan' : plan === 'monthly' ? 'Monthly Premium' : 'Yearly Premium';
      showToast(`Demo preview switched to ${label} (no real charge).`, 'success');
    },
    [showToast]
  );

  const updateDemoProfile = useCallback(
    (patch: Partial<DemoUserProfile>) => {
      setDemoProfile((prev) => {
        const next = { ...prev, ...patch, isDemoSession: true as const };
        storageService.saveDemoProfile(next);
        return next;
      });
      showToast('Saved demo profile preferences locally.', 'success');
    },
    [showToast]
  );

  const toggleBannerActive = useCallback((bannerId: string) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === bannerId ? { ...b, isActive: !b.isActive } : b))
    );
  }, []);

  const updateAdSlot = useCallback((slotId: string, patch: Partial<AdSlotConfig>) => {
    setAdSlots((prev) =>
      prev.map((slot) => (slot.id === slotId ? { ...slot, ...patch } : slot))
    );
  }, []);

  const openQuickView = useCallback((movie: Movie) => setQuickViewMovie(movie), []);
  const closeQuickView = useCallback(() => setQuickViewMovie(null), []);

  const value = useMemo<AppContextValue>(
    () => ({
      movies,
      addMovie,
      updateMovie,
      deleteMovie,
      resetCatalog,
      myListIds,
      isInMyList,
      toggleMyList,
      removeFromMyList,
      clearMyList,
      watchHistory,
      recordWatchProgress,
      clearWatchHistory,
      demoPlan,
      setDemoPlan,
      demoProfile,
      updateDemoProfile,
      quickViewMovie,
      openQuickView,
      closeQuickView,
      banners,
      toggleBannerActive,
      adSlots,
      updateAdSlot,
      adminUsers,
      toast,
      showToast,
      dismissToast,
    }),
    [
      movies,
      addMovie,
      updateMovie,
      deleteMovie,
      resetCatalog,
      myListIds,
      isInMyList,
      toggleMyList,
      removeFromMyList,
      clearMyList,
      watchHistory,
      recordWatchProgress,
      clearWatchHistory,
      demoPlan,
      setDemoPlan,
      demoProfile,
      updateDemoProfile,
      quickViewMovie,
      openQuickView,
      closeQuickView,
      banners,
      toggleBannerActive,
      adSlots,
      updateAdSlot,
      adminUsers,
      toast,
      showToast,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
