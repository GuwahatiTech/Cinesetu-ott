import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { INITIAL_AD_SLOTS, INITIAL_ADMIN_BANNERS, INITIAL_DEMO_USERS } from '../data/adminSeed';
import { DEMO_MOVIES } from '../data/movies';
import { isSupabaseConfigured } from '../lib/supabase';
import { authService } from '../services/authService';
import { storageService } from '../services/storageService';
import {
  supabaseRepository,
  type AdminDirectoryUser,
  type RepoResult,
} from '../services/supabaseRepository';
import type { AppRole, ProfileRow } from '../types/database';
import type {
  AdminBanner,
  AdminUserRecord,
  AdSlotConfig,
  DemoUserProfile,
  Movie,
  PlanId,
  WatchHistoryItem,
} from '../types';
import { deriveAccessLevel, isSessionExpired } from '../utils/authz';
import {
  createRequestTracker,
  resolveCatalogFetchState,
  resolveSessionTransition,
  rollbackMyListItem,
  shouldApplyUserScopedResult,
  shouldClearSessionOnAuthError,
  type CatalogSource,
} from '../utils/sessionGuards';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface AppContextValue {
  movies: Movie[];
  catalogSource: CatalogSource;
  catalogLoading: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;

  addMovie: (movie: Movie) => Promise<RepoResult<string>>;
  updateMovie: (movie: Movie) => Promise<RepoResult<null>>;
  deleteMovie: (movieId: string) => Promise<RepoResult<null>>;
  resetCatalog: () => void;

  myListIds: string[];
  myListLoading: boolean;
  isInMyList: (movieId: string) => boolean;
  toggleMyList: (movieId: string) => void;
  removeFromMyList: (movieId: string) => void;
  clearMyList: () => void;

  watchHistory: WatchHistoryItem[];
  watchHistoryLoading: boolean;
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
  adminUsersDirectory: AdminDirectoryUser[];
  adminUsersLoading: boolean;
  adminUsersError: string | null;
  refreshAdminUsers: () => Promise<void>;
  grantUserRole: (targetUserId: string, role: AppRole) => Promise<RepoResult<null>>;
  revokeUserRole: (targetUserId: string, role: AppRole) => Promise<RepoResult<null>>;

  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;

  // Supabase Auth state (strictly verified against server/DB when configured)
  isSupabaseConfigured: boolean;
  authLoading: boolean;
  authSession: Session | null;
  authUser: User | null;
  authProfile: ProfileRow | null;
  userRoles: AppRole[];
  userRolesError: string | null;
  userRolesVerified: boolean;
  refreshAuthContext: () => Promise<{
    user: User | null;
    roles: AppRole[];
    expiredOrInvalid: boolean;
    roleError: string | null;
  }>;
  signOutAccount: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const NOT_AUTHENTICATED_ERR: RepoResult<never> = {
  ok: false,
  status: 'error',
  message: 'Sign in required before performing this operation.',
};

const FORBIDDEN_ERR: RepoResult<never> = {
  ok: false,
  status: 'error',
  message: 'Your account does not have permission for this operation.',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [movies, setMovies] = useState<Movie[]>(() =>
    isSupabaseConfigured ? [] : storageService.getCatalogMovies(DEMO_MOVIES)
  );
  const [catalogSource, setCatalogSource] = useState<CatalogSource>(() =>
    isSupabaseConfigured ? 'unavailable' : 'demo-local'
  );
  const [catalogLoading, setCatalogLoading] = useState<boolean>(isSupabaseConfigured);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [myListIds, setMyListIds] = useState<string[]>(() =>
    isSupabaseConfigured ? [] : storageService.getMyList()
  );
  const [myListLoading, setMyListLoading] = useState<boolean>(false);

  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>(() =>
    isSupabaseConfigured ? [] : storageService.getWatchHistory()
  );
  const [watchHistoryLoading, setWatchHistoryLoading] = useState<boolean>(false);

  const [demoPlan, setDemoPlanState] = useState<PlanId>(() => storageService.getDemoPlan());
  const [demoProfile, setDemoProfile] = useState<DemoUserProfile>(() =>
    storageService.getDemoProfile()
  );
  const [quickViewMovie, setQuickViewMovie] = useState<Movie | null>(null);
  const [banners, setBanners] = useState<AdminBanner[]>(INITIAL_ADMIN_BANNERS);
  const [adSlots, setAdSlots] = useState<AdSlotConfig[]>(INITIAL_AD_SLOTS);
  const [adminUsers] = useState<AdminUserRecord[]>(INITIAL_DEMO_USERS);

  const [adminUsersDirectory, setAdminUsersDirectory] = useState<AdminDirectoryUser[]>([]);
  const [adminUsersLoading, setAdminUsersLoading] = useState<boolean>(false);
  const [adminUsersError, setAdminUsersError] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authProfile, setAuthProfile] = useState<ProfileRow | null>(null);
  const [userRoles, setUserRoles] = useState<AppRole[]>([]);
  const [userRolesError, setUserRolesError] = useState<string | null>(null);
  const [userRolesVerified, setUserRolesVerified] = useState<boolean>(!isSupabaseConfigured);

  const activeUserIdRef = useRef<string | null>(null);
  const sessionEpochRef = useRef<number>(0);
  const authSeqRef = useRef(createRequestTracker());
  const catalogSeqRef = useRef(createRequestTracker());
  const librarySeqRef = useRef(createRequestTracker());
  const adminUsersSeqRef = useRef(createRequestTracker());

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const isCurrentSession = useCallback(
    (userId: string, epoch: number) =>
      activeUserIdRef.current === userId && sessionEpochRef.current === epoch,
    []
  );

  const clearAuthenticatedState = useCallback(() => {
    sessionEpochRef.current += 1;
    activeUserIdRef.current = null;
    authSeqRef.current.invalidate();
    librarySeqRef.current.invalidate();
    adminUsersSeqRef.current.invalidate();
    setAuthSession(null);
    setAuthProfile(null);
    setUserRoles([]);
    setUserRolesError(null);
    setUserRolesVerified(false);
    setAdminUsersDirectory([]);
    setAdminUsersError(null);
    setAdminUsersLoading(false);
    if (isSupabaseConfigured) {
      setMyListIds([]);
      setWatchHistory([]);
      setMyListLoading(false);
      setWatchHistoryLoading(false);
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    const reqId = catalogSeqRef.current.next();
    if (!isSupabaseConfigured) {
      const outcome = resolveCatalogFetchState({
        isSupabaseConfigured: false,
        demoMovies: storageService.getCatalogMovies(DEMO_MOVIES),
      });
      setMovies(outcome.movies);
      setCatalogSource(outcome.catalogSource);
      setCatalogError(outcome.catalogError);
      setCatalogLoading(outcome.catalogLoading);
      return;
    }

    setCatalogLoading(true);
    setCatalogError(null);
    const res = await supabaseRepository.fetchMovies();
    if (!catalogSeqRef.current.isLatest(reqId)) return;

    const outcome = resolveCatalogFetchState({
      isSupabaseConfigured: true,
      demoMovies: DEMO_MOVIES,
      result: res.ok ? { ok: true, data: res.data } : { ok: false, message: res.message },
    });
    setMovies(outcome.movies);
    setCatalogSource(outcome.catalogSource);
    setCatalogError(outcome.catalogError);
    setCatalogLoading(outcome.catalogLoading);
  }, []);

  const loadUserLibrary = useCallback(
    async (userId: string, expectedEpoch: number) => {
      const reqId = librarySeqRef.current.next();
      setMyListLoading(true);
      setWatchHistoryLoading(true);
      const [listRes, historyRes] = await Promise.all([
        supabaseRepository.fetchWatchlist(userId),
        supabaseRepository.fetchWatchHistory(userId),
      ]);
      if (
        !shouldApplyUserScopedResult({
          activeUserId: activeUserIdRef.current,
          activeSessionEpoch: sessionEpochRef.current,
          requestUserId: userId,
          requestSessionEpoch: expectedEpoch,
          requestId: reqId,
          latestRequestId: librarySeqRef.current.current(),
        })
      ) {
        return;
      }
      if (listRes.ok) {
        setMyListIds(listRes.data);
      } else {
        setMyListIds([]);
        showToast(`Could not load My List: ${listRes.message}`, 'warning');
      }
      if (historyRes.ok) {
        setWatchHistory(historyRes.data);
      } else {
        setWatchHistory([]);
        showToast(`Could not load watch history: ${historyRes.message}`, 'warning');
      }
      setMyListLoading(false);
      setWatchHistoryLoading(false);
    },
    [showToast]
  );

  const applySession = useCallback(
    async (session: Session | null) => {
      const transition = resolveSessionTransition(activeUserIdRef.current, session);
      if (transition.action === 'clear') {
        const hadActiveUser = activeUserIdRef.current !== null;
        clearAuthenticatedState();
        setAuthLoading(false);
        if (transition.expired && hadActiveUser) {
          showToast('Your session has expired. Please sign in again.', 'warning');
        }
        return;
      }

      if (transition.action === 'switch' && session) {
        // Immediately wipe previous user's scoped state and invalidate all in-flight requests.
        sessionEpochRef.current += 1;
        const reqEpoch = sessionEpochRef.current;
        const reqUserId = transition.nextUserId;
        activeUserIdRef.current = reqUserId;

        authSeqRef.current.invalidate();
        librarySeqRef.current.invalidate();
        adminUsersSeqRef.current.invalidate();
        catalogSeqRef.current.invalidate();

        setAuthSession(session);
        setAuthProfile(null);
        setUserRoles([]);
        setUserRolesError(null);
        setUserRolesVerified(false);
        setAdminUsersDirectory([]);
        setAdminUsersError(null);
        setAdminUsersLoading(false);
        setMyListIds([]);
        setWatchHistory([]);
        setMyListLoading(true);
        setWatchHistoryLoading(true);
        setMovies([]);
        setCatalogSource('unavailable');
        setCatalogError(null);
        setCatalogLoading(true);
        setAuthLoading(true);

        const reqId = authSeqRef.current.next();
        const [profile, rolesRes] = await Promise.all([
          authService.getCurrentProfile(reqUserId),
          authService.getCurrentUserRoles(reqUserId),
        ]);
        if (
          !shouldApplyUserScopedResult({
            activeUserId: activeUserIdRef.current,
            activeSessionEpoch: sessionEpochRef.current,
            requestUserId: reqUserId,
            requestSessionEpoch: reqEpoch,
            requestId: reqId,
            latestRequestId: authSeqRef.current.current(),
          })
        ) {
          return;
        }

        setAuthProfile(profile);
        if (rolesRes.ok) {
          setUserRoles(rolesRes.roles);
          setUserRolesError(null);
          setUserRolesVerified(true);
        } else {
          // Fail closed: keep roles empty while flagging the DB/network error distinctly.
          setUserRoles([]);
          setUserRolesError(rolesRes.message);
          setUserRolesVerified(false);
        }
        setAuthLoading(false);

        await Promise.all([loadUserLibrary(reqUserId, reqEpoch), refreshCatalog()]);
        return;
      }

      if (transition.action === 'refresh' && session) {
        // Same user (e.g., TOKEN_REFRESHED): update token without flashing UI state,
        // and re-verify DB roles under the active session epoch & sequence guard.
        const reqUserId = transition.nextUserId;
        const reqEpoch = sessionEpochRef.current;
        const reqId = authSeqRef.current.next();
        setAuthSession(session);

        const rolesRes = await authService.getCurrentUserRoles(reqUserId);
        if (
          !shouldApplyUserScopedResult({
            activeUserId: activeUserIdRef.current,
            activeSessionEpoch: sessionEpochRef.current,
            requestUserId: reqUserId,
            requestSessionEpoch: reqEpoch,
            requestId: reqId,
            latestRequestId: authSeqRef.current.current(),
          })
        ) {
          return;
        }
        if (rolesRes.ok) {
          setUserRoles(rolesRes.roles);
          setUserRolesError(null);
          setUserRolesVerified(true);
        } else {
          setUserRoles([]);
          setUserRolesError(rolesRes.message);
          setUserRolesVerified(false);
        }
        setAuthLoading(false);
      }
    },
    [clearAuthenticatedState, loadUserLibrary, refreshCatalog, showToast]
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      setCatalogLoading(false);
      return;
    }

    let active = true;

    void refreshCatalog();
    void authService.getCurrentSession().then((session) => {
      if (!active) return;
      if (!session) {
        if (activeUserIdRef.current !== null) {
          clearAuthenticatedState();
        }
        setAuthLoading(false);
        return;
      }
      void applySession(session);
    });

    const unsubscribe = authService.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'INITIAL_SESSION' && !session) {
        if (activeUserIdRef.current !== null) {
          clearAuthenticatedState();
        }
        setAuthLoading(false);
        return;
      }
      if (event === 'SIGNED_OUT' || !session) {
        clearAuthenticatedState();
        setAuthLoading(false);
        // Clear previous user's catalogue view before reloading public catalogue.
        setMovies([]);
        setCatalogSource('unavailable');
        setCatalogError(null);
        setCatalogLoading(true);
        void refreshCatalog();
        return;
      }
      void applySession(session);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [applySession, clearAuthenticatedState, refreshCatalog]);

  // Monitor active Supabase session expiry and proactively revoke client state on expiry.
  useEffect(() => {
    if (!isSupabaseConfigured || !authSession?.expires_at || !authSession.user?.id) return;
    const expectedUserId = authSession.user.id;
    const msUntilExpiry = authSession.expires_at * 1000 - Date.now();
    if (msUntilExpiry <= 0) {
      if (activeUserIdRef.current === expectedUserId) {
        clearAuthenticatedState();
        showToast('Your session has expired. Please sign in again.', 'warning');
      }
      return;
    }
    const cappedDelay = Math.min(msUntilExpiry + 250, 2_147_483_647);
    const timer = window.setTimeout(() => {
      const expectedEpoch = sessionEpochRef.current;
      const reqId = authSeqRef.current.next();
      void authService.getCurrentSession().then((fresh) => {
        if (!fresh || isSessionExpired(fresh)) {
          if (
            shouldClearSessionOnAuthError({
              activeUserId: activeUserIdRef.current,
              activeSessionEpoch: sessionEpochRef.current,
              requestUserId: expectedUserId,
              requestSessionEpoch: expectedEpoch,
              requestId: reqId,
              latestRequestId: authSeqRef.current.current(),
            })
          ) {
            clearAuthenticatedState();
            showToast('Your session has expired. Please sign in again.', 'warning');
          }
          return;
        }
        if (fresh.user?.id && fresh.user.id !== expectedUserId) {
          if (authSeqRef.current.isLatest(reqId) && sessionEpochRef.current === expectedEpoch) {
            void applySession(fresh);
          }
          return;
        }
        if (
          shouldApplyUserScopedResult({
            activeUserId: activeUserIdRef.current,
            activeSessionEpoch: sessionEpochRef.current,
            requestUserId: expectedUserId,
            requestSessionEpoch: expectedEpoch,
            requestId: reqId,
            latestRequestId: authSeqRef.current.current(),
          })
        ) {
          setAuthSession(fresh);
        }
      });
    }, cappedDelay);
    return () => window.clearTimeout(timer);
  }, [applySession, authSession?.expires_at, authSession?.user?.id, clearAuthenticatedState, showToast]);

  const refreshAuthContext = useCallback(async () => {
    if (!isSupabaseConfigured) {
      clearAuthenticatedState();
      return { user: null, roles: [], expiredOrInvalid: true, roleError: null };
    }
    const expectedUserId = activeUserIdRef.current;
    const expectedEpoch = sessionEpochRef.current;
    const reqId = authSeqRef.current.next();

    const verified = await authService.getVerifiedUserAndRoles();
    if (verified.expiredOrInvalid) {
      if (
        shouldClearSessionOnAuthError({
          activeUserId: activeUserIdRef.current,
          activeSessionEpoch: sessionEpochRef.current,
          requestUserId: expectedUserId,
          requestSessionEpoch: expectedEpoch,
          requestId: reqId,
          latestRequestId: authSeqRef.current.current(),
        })
      ) {
        clearAuthenticatedState();
        return verified;
      }
      // Stale failure from a superseded session must not clear a newer valid session.
      return { user: null, roles: [], expiredOrInvalid: false, roleError: null };
    }

    if (verified.roleError) {
      const targetUserId = verified.user?.id ?? expectedUserId;
      if (
        targetUserId &&
        shouldApplyUserScopedResult({
          activeUserId: activeUserIdRef.current,
          activeSessionEpoch: sessionEpochRef.current,
          requestUserId: targetUserId,
          requestSessionEpoch: expectedEpoch,
          requestId: reqId,
          latestRequestId: authSeqRef.current.current(),
        })
      ) {
        setUserRoles([]);
        setUserRolesError(verified.roleError);
        setUserRolesVerified(false);
        return verified;
      }
      return { user: null, roles: [], expiredOrInvalid: false, roleError: null };
    }

    if (!verified.user) {
      return { user: null, roles: [], expiredOrInvalid: false, roleError: null };
    }

    if (
      !shouldApplyUserScopedResult({
        activeUserId: activeUserIdRef.current,
        activeSessionEpoch: sessionEpochRef.current,
        requestUserId: verified.user.id,
        requestSessionEpoch: expectedEpoch,
        requestId: reqId,
        latestRequestId: authSeqRef.current.current(),
      })
    ) {
      return { user: null, roles: [], expiredOrInvalid: false, roleError: null };
    }

    setUserRoles(verified.roles);
    setUserRolesError(null);
    setUserRolesVerified(true);
    const profile = await authService.getCurrentProfile(verified.user.id);
    if (
      shouldApplyUserScopedResult({
        activeUserId: activeUserIdRef.current,
        activeSessionEpoch: sessionEpochRef.current,
        requestUserId: verified.user.id,
        requestSessionEpoch: expectedEpoch,
        requestId: reqId,
        latestRequestId: authSeqRef.current.current(),
      })
    ) {
      setAuthProfile(profile);
    }
    return verified;
  }, [clearAuthenticatedState]);

  const refreshAdminUsers = useCallback(async () => {
    const expectedUserId = activeUserIdRef.current;
    if (!isSupabaseConfigured || !expectedUserId) {
      adminUsersSeqRef.current.invalidate();
      setAdminUsersDirectory([]);
      setAdminUsersError(null);
      setAdminUsersLoading(false);
      return;
    }
    const expectedEpoch = sessionEpochRef.current;
    const reqId = adminUsersSeqRef.current.next();
    setAdminUsersLoading(true);
    setAdminUsersError(null);
    const res = await supabaseRepository.fetchAdminUsers();
    if (
      !shouldApplyUserScopedResult({
        activeUserId: activeUserIdRef.current,
        activeSessionEpoch: sessionEpochRef.current,
        requestUserId: expectedUserId,
        requestSessionEpoch: expectedEpoch,
        requestId: reqId,
        latestRequestId: adminUsersSeqRef.current.current(),
      })
    ) {
      return;
    }
    if (res.ok) {
      setAdminUsersDirectory(res.data);
    } else {
      setAdminUsersDirectory([]);
      setAdminUsersError(res.message);
    }
    setAdminUsersLoading(false);
  }, []);

  const grantUserRole = useCallback(
    async (targetUserId: string, role: AppRole): Promise<RepoResult<null>> => {
      if (!isSupabaseConfigured || !authSession?.user || isSessionExpired(authSession)) {
        return NOT_AUTHENTICATED_ERR;
      }
      if (!userRolesVerified || userRolesError || deriveAccessLevel(userRoles) !== 'admin') {
        return FORBIDDEN_ERR;
      }
      const actorId = authSession.user.id;
      const reqEpoch = sessionEpochRef.current;
      const res = await supabaseRepository.grantUserRole(targetUserId, role, actorId);
      if (!isCurrentSession(actorId, reqEpoch)) return res;
      if (res.ok) {
        showToast(`Granted "${role}" role.`, 'success');
        await refreshAdminUsers();
      } else {
        showToast(res.message, 'warning');
      }
      return res;
    },
    [authSession, isCurrentSession, refreshAdminUsers, showToast, userRoles, userRolesError, userRolesVerified]
  );

  const revokeUserRole = useCallback(
    async (targetUserId: string, role: AppRole): Promise<RepoResult<null>> => {
      if (!isSupabaseConfigured || !authSession?.user || isSessionExpired(authSession)) {
        return NOT_AUTHENTICATED_ERR;
      }
      if (!userRolesVerified || userRolesError || deriveAccessLevel(userRoles) !== 'admin') {
        return FORBIDDEN_ERR;
      }
      const actorId = authSession.user.id;
      const reqEpoch = sessionEpochRef.current;
      const res = await supabaseRepository.revokeUserRole(targetUserId, role);
      if (!isCurrentSession(actorId, reqEpoch)) return res;
      if (res.ok) {
        showToast(`Revoked "${role}" role.`, 'info');
        await refreshAdminUsers();
        if (targetUserId === actorId && isCurrentSession(actorId, reqEpoch)) {
          await refreshAuthContext();
        }
      } else {
        showToast(res.message, 'warning');
      }
      return res;
    },
    [authSession, isCurrentSession, refreshAdminUsers, refreshAuthContext, showToast, userRoles, userRolesError, userRolesVerified]
  );

  const addMovie = useCallback(
    async (movie: Movie): Promise<RepoResult<string>> => {
      if (!isSupabaseConfigured) {
        return FORBIDDEN_ERR;
      }
      if (!authSession?.user || isSessionExpired(authSession)) {
        return NOT_AUTHENTICATED_ERR;
      }
      const level = deriveAccessLevel(userRoles);
      if (!userRolesVerified || userRolesError || level === 'none') {
        return FORBIDDEN_ERR;
      }

      const actorId = authSession.user.id;
      const reqEpoch = sessionEpochRef.current;
      const res =
        level === 'admin'
          ? await supabaseRepository.createMovieAdmin(movie, actorId)
          : await supabaseRepository.createMovieEditor(movie, actorId);

      if (!isCurrentSession(actorId, reqEpoch)) return res;
      if (res.ok) {
        await refreshCatalog();
        if (isCurrentSession(actorId, reqEpoch)) {
          showToast(
            level === 'admin'
              ? `Saved "${movie.title}" to catalogue.`
              : `Saved draft "${movie.title}" for admin review.`,
            'success'
          );
        }
      } else {
        showToast(res.message, 'warning');
      }
      return res;
    },
    [authSession, isCurrentSession, refreshCatalog, showToast, userRoles, userRolesError, userRolesVerified]
  );

  const updateMovie = useCallback(
    async (movie: Movie): Promise<RepoResult<null>> => {
      if (!isSupabaseConfigured) {
        return FORBIDDEN_ERR;
      }
      if (!authSession?.user || isSessionExpired(authSession)) {
        return NOT_AUTHENTICATED_ERR;
      }
      const level = deriveAccessLevel(userRoles);
      if (!userRolesVerified || userRolesError || level === 'none') {
        return FORBIDDEN_ERR;
      }

      const actorId = authSession.user.id;
      const reqEpoch = sessionEpochRef.current;
      const res =
        level === 'admin'
          ? await supabaseRepository.updateMovieAdmin(movie)
          : await supabaseRepository.updateMovieEditor(movie);

      if (!isCurrentSession(actorId, reqEpoch)) return res;
      if (res.ok) {
        await refreshCatalog();
        if (isCurrentSession(actorId, reqEpoch)) {
          showToast(`Updated "${movie.title}".`, 'success');
        }
      } else {
        showToast(res.message, 'warning');
      }
      return res;
    },
    [authSession, isCurrentSession, refreshCatalog, showToast, userRoles, userRolesError, userRolesVerified]
  );

  const deleteMovie = useCallback(
    async (movieId: string): Promise<RepoResult<null>> => {
      if (!isSupabaseConfigured) {
        return FORBIDDEN_ERR;
      }
      if (!authSession?.user || isSessionExpired(authSession)) {
        return NOT_AUTHENTICATED_ERR;
      }
      if (!userRolesVerified || userRolesError || deriveAccessLevel(userRoles) !== 'admin') {
        return FORBIDDEN_ERR;
      }

      const actorId = authSession.user.id;
      const reqEpoch = sessionEpochRef.current;
      const res = await supabaseRepository.deleteMovieAdmin(movieId);
      if (!isCurrentSession(actorId, reqEpoch)) return res;
      if (res.ok) {
        await refreshCatalog();
        if (isCurrentSession(actorId, reqEpoch)) {
          setMyListIds((prev) => prev.filter((id) => id !== movieId));
          showToast('Removed movie from catalogue.', 'info');
        }
      } else {
        showToast(res.message, 'warning');
      }
      return res;
    },
    [authSession, isCurrentSession, refreshCatalog, showToast, userRoles, userRolesError, userRolesVerified]
  );

  const resetCatalog = useCallback(() => {
    if (isSupabaseConfigured) {
      showToast('Seed reset is disabled when connected to Supabase.', 'warning');
      return;
    }
    storageService.resetCatalogMovies();
    setMovies(DEMO_MOVIES);
    showToast('Restored default 30-title DEMO catalogue.', 'info');
  }, [showToast]);

  const isInMyList = useCallback((movieId: string) => myListIds.includes(movieId), [myListIds]);

  const toggleMyList = useCallback(
    (movieId: string) => {
      if (isSupabaseConfigured) {
        const userId = authSession?.user?.id;
        if (!userId || isSessionExpired(authSession)) {
          showToast('Sign in to save movies to your synced My List.', 'warning');
          return;
        }
        const reqEpoch = sessionEpochRef.current;
        const exists = myListIds.includes(movieId);
        setMyListIds((prev) =>
          exists
            ? prev.filter((id) => id !== movieId)
            : prev.includes(movieId)
              ? prev
              : [movieId, ...prev]
        );

        const op = exists
          ? supabaseRepository.removeFromWatchlist(userId, movieId)
          : supabaseRepository.addToWatchlist(userId, movieId);

        void op.then((res) => {
          if (!isCurrentSession(userId, reqEpoch)) return;
          if (res.ok) {
            showToast(exists ? 'Removed from My List.' : 'Saved to My List.', exists ? 'info' : 'success');
          } else {
            setMyListIds((prev) => rollbackMyListItem(prev, movieId, !exists));
            showToast(res.message, 'warning');
          }
        });
        return;
      }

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
    [authSession, isCurrentSession, myListIds, showToast]
  );

  const removeFromMyList = useCallback(
    (movieId: string) => {
      if (isSupabaseConfigured) {
        const userId = authSession?.user?.id;
        if (!userId || isSessionExpired(authSession)) {
          showToast('Sign in to modify your My List.', 'warning');
          return;
        }
        const reqEpoch = sessionEpochRef.current;
        setMyListIds((prev) => prev.filter((id) => id !== movieId));
        void supabaseRepository.removeFromWatchlist(userId, movieId).then((res) => {
          if (!isCurrentSession(userId, reqEpoch)) return;
          if (res.ok) {
            showToast('Removed from My List.', 'info');
          } else {
            setMyListIds((prev) => rollbackMyListItem(prev, movieId, false));
            showToast(res.message, 'warning');
          }
        });
        return;
      }

      setMyListIds((prev) => {
        const next = prev.filter((id) => id !== movieId);
        storageService.saveMyList(next);
        return next;
      });
      showToast('Removed from My List.', 'info');
    },
    [authSession, isCurrentSession, showToast]
  );

  const clearMyList = useCallback(() => {
    if (isSupabaseConfigured) {
      const userId = authSession?.user?.id;
      if (!userId || isSessionExpired(authSession)) {
        showToast('Sign in to clear your My List.', 'warning');
        return;
      }
      const reqEpoch = sessionEpochRef.current;
      const reqId = librarySeqRef.current.next();
      const previous = myListIds;
      setMyListIds([]);
      void supabaseRepository.clearWatchlist(userId).then((res) => {
        if (
          !shouldApplyUserScopedResult({
            activeUserId: activeUserIdRef.current,
            activeSessionEpoch: sessionEpochRef.current,
            requestUserId: userId,
            requestSessionEpoch: reqEpoch,
            requestId: reqId,
            latestRequestId: librarySeqRef.current.current(),
          })
        ) {
          return;
        }
        if (res.ok) {
          showToast('Cleared My List.', 'info');
        } else {
          setMyListIds(previous);
          showToast(res.message, 'warning');
        }
      });
      return;
    }

    setMyListIds([]);
    storageService.saveMyList([]);
    showToast('Cleared My List.', 'info');
  }, [authSession, myListIds, showToast]);

  const recordWatchProgress = useCallback(
    (movieId: string, progressSeconds: number, durationSeconds: number) => {
      const nowIso = new Date().toISOString();

      if (isSupabaseConfigured) {
        const userId = authSession?.user?.id;
        if (!userId || isSessionExpired(authSession)) {
          return;
        }
        const reqEpoch = sessionEpochRef.current;
        setWatchHistory((prev) => {
          const filtered = prev.filter((item) => item.movieId !== movieId);
          return [
            { movieId, progressSeconds, durationSeconds, lastWatchedAt: nowIso },
            ...filtered,
          ].slice(0, 20);
        });
        void supabaseRepository
          .upsertWatchProgress(userId, { movieId, progressSeconds, durationSeconds })
          .then((res) => {
            if (!isCurrentSession(userId, reqEpoch)) return;
            if (!res.ok) {
              showToast(`Could not sync playback progress: ${res.message}`, 'warning');
            }
          });
        return;
      }

      setWatchHistory((prev) => {
        const filtered = prev.filter((item) => item.movieId !== movieId);
        const next: WatchHistoryItem[] = [
          {
            movieId,
            progressSeconds,
            durationSeconds,
            lastWatchedAt: nowIso,
          },
          ...filtered,
        ].slice(0, 20);
        storageService.saveWatchHistory(next);
        return next;
      });
    },
    [authSession, isCurrentSession, showToast]
  );

  const clearWatchHistory = useCallback(() => {
    if (isSupabaseConfigured) {
      const userId = authSession?.user?.id;
      if (!userId || isSessionExpired(authSession)) {
        showToast('Sign in to clear your watch history.', 'warning');
        return;
      }
      const reqEpoch = sessionEpochRef.current;
      const reqId = librarySeqRef.current.next();
      const previous = watchHistory;
      setWatchHistory([]);
      void supabaseRepository.clearWatchHistory(userId).then((res) => {
        if (
          !shouldApplyUserScopedResult({
            activeUserId: activeUserIdRef.current,
            activeSessionEpoch: sessionEpochRef.current,
            requestUserId: userId,
            requestSessionEpoch: reqEpoch,
            requestId: reqId,
            latestRequestId: librarySeqRef.current.current(),
          })
        ) {
          return;
        }
        if (res.ok) {
          showToast('Cleared watch history.', 'info');
        } else {
          setWatchHistory(previous);
          showToast(res.message, 'warning');
        }
      });
      return;
    }

    setWatchHistory([]);
    storageService.saveWatchHistory([]);
    showToast('Cleared local watch history.', 'info');
  }, [authSession, showToast, watchHistory]);

  const setDemoPlan = useCallback(
    (plan: PlanId) => {
      setDemoPlanState(plan);
      storageService.saveDemoPlan(plan);
      const label =
        plan === 'free' ? 'Free Plan' : plan === 'monthly' ? 'Monthly Premium' : 'Yearly Premium';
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

  const signOutAccount = useCallback(async () => {
    let res: Awaited<ReturnType<typeof authService.signOut>> | null = null;
    try {
      res = await authService.signOut();
    } catch {
      res = {
        ok: false,
        status: 'error',
        localCleared: false,
        message: 'Signed out locally, but remote session revocation could not be confirmed.',
      };
    } finally {
      // Always wipe local session, roles, directory, and user-scoped data even if remote sign-out fails.
      clearAuthenticatedState();
      if (isSupabaseConfigured) {
        setMovies([]);
        setCatalogSource('unavailable');
        setCatalogError(null);
        setCatalogLoading(true);
        void refreshCatalog();
      }
    }

    if (res?.ok) {
      showToast('Signed out successfully.', 'info');
    } else if (res?.status === 'error') {
      showToast(res.message, 'warning');
    }
  }, [clearAuthenticatedState, refreshCatalog, showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      movies,
      catalogSource,
      catalogLoading,
      catalogError,
      refreshCatalog,
      addMovie,
      updateMovie,
      deleteMovie,
      resetCatalog,
      myListIds,
      myListLoading,
      isInMyList,
      toggleMyList,
      removeFromMyList,
      clearMyList,
      watchHistory,
      watchHistoryLoading,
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
      adminUsersDirectory,
      adminUsersLoading,
      adminUsersError,
      refreshAdminUsers,
      grantUserRole,
      revokeUserRole,
      toast,
      showToast,
      dismissToast,
      isSupabaseConfigured,
      authLoading,
      authSession,
      authUser: authSession?.user ?? null,
      authProfile,
      userRoles,
      userRolesError,
      userRolesVerified,
      refreshAuthContext,
      signOutAccount,
    }),
    [
      movies,
      catalogSource,
      catalogLoading,
      catalogError,
      refreshCatalog,
      addMovie,
      updateMovie,
      deleteMovie,
      resetCatalog,
      myListIds,
      myListLoading,
      isInMyList,
      toggleMyList,
      removeFromMyList,
      clearMyList,
      watchHistory,
      watchHistoryLoading,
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
      adminUsersDirectory,
      adminUsersLoading,
      adminUsersError,
      refreshAdminUsers,
      grantUserRole,
      revokeUserRole,
      toast,
      showToast,
      dismissToast,
      authLoading,
      authSession,
      authProfile,
      userRoles,
      userRolesError,
      userRolesVerified,
      refreshAuthContext,
      signOutAccount,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
