-- CineSetu OTT — Stage 2 Row Level Security (RLS) & Grants Migration
-- Migration: 20261229000200_rls_policies.sql
-- Status: PREPARED FOR MANUAL REVIEW (DO NOT AUTO-APPLY TO PRODUCTION)
--
-- Security principles:
--   1. Deny by default: revoke default table privileges from PUBLIC/anon/authenticated,
--      then grant only the exact operations each role requires.
--   2. Enable RLS on every public table.
--   3. Non-recursive SECURITY DEFINER role checks with SET search_path = ''
--      and no cross-user role enumeration (checks auth.uid() only).
--   4. No client-side admin elevation: only existing admins or service_role
--      (via SQL Editor / trusted server) can mutate user_roles.

-- ---------------------------------------------------------------------------
-- 1. Role Helper Functions (scoped to current caller auth.uid())
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role = 'admin'::public.app_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_editor_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role IN ('editor'::public.app_role, 'admin'::public.app_role)
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_editor_or_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_editor_or_admin() TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Explicit Least-Privilege Table Grants
-- ---------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.profiles,
  public.user_roles,
  public.genres,
  public.movies,
  public.movie_genres,
  public.watchlists,
  public.watch_history
FROM PUBLIC, anon, authenticated;

-- Public catalogue read access (further filtered by RLS)
GRANT SELECT ON TABLE public.genres, public.movies, public.movie_genres TO anon, authenticated;

-- Authenticated user privileges (strictly constrained by RLS below)
GRANT SELECT, UPDATE (full_name, avatar_url, preferred_language) ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE (role, granted_by), DELETE ON TABLE public.user_roles TO authenticated;
GRANT INSERT, UPDATE (label, slug, description, accent_color, sort_order), DELETE ON TABLE public.genres TO authenticated;
GRANT INSERT, UPDATE (
  slug, title, description, language, language_label, sub_categories,
  release_year, duration_minutes, rating, age_rating, poster_url, backdrop_url,
  artwork_theme, access_type, is_featured, is_trending, is_latest,
  is_popular_in_assam, is_classic, is_award_winning, is_demo_content, is_published,
  cast_members, director, subtitles, audio_tracks, video_url, trailer_url
), DELETE ON TABLE public.movies TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.movie_genres TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.watchlists TO authenticated;
GRANT SELECT, INSERT, UPDATE (progress_seconds, duration_seconds, completed, last_watched_at), DELETE ON TABLE public.watch_history TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Enable Row Level Security on All Public Tables
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movie_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watch_history ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 4. profiles Policies
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- 5. user_roles Policies (prevent self-promotion; admin-only mutations)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_roles_select_own_or_admin" ON public.user_roles;
CREATE POLICY "user_roles_select_own_or_admin"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "user_roles_insert_admin_only" ON public.user_roles;
CREATE POLICY "user_roles_insert_admin_only"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    AND (granted_by IS NULL OR granted_by = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "user_roles_update_admin_only" ON public.user_roles;
CREATE POLICY "user_roles_update_admin_only"
  ON public.user_roles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (
    public.is_admin()
    AND (granted_by IS NULL OR granted_by = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "user_roles_delete_admin_only" ON public.user_roles;
CREATE POLICY "user_roles_delete_admin_only"
  ON public.user_roles
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. genres Policies (public read; admin-only write)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "genres_select_public" ON public.genres;
CREATE POLICY "genres_select_public"
  ON public.genres
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "genres_insert_admin_only" ON public.genres;
CREATE POLICY "genres_insert_admin_only"
  ON public.genres
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "genres_update_admin_only" ON public.genres;
CREATE POLICY "genres_update_admin_only"
  ON public.genres
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "genres_delete_admin_only" ON public.genres;
CREATE POLICY "genres_delete_admin_only"
  ON public.genres
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 7. movies Policies (published public read; editor/admin write; admin delete)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "movies_select_published_or_staff" ON public.movies;
CREATE POLICY "movies_select_published_or_staff"
  ON public.movies
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_editor_or_admin());

DROP POLICY IF EXISTS "movies_insert_staff_only" ON public.movies;
CREATE POLICY "movies_insert_staff_only"
  ON public.movies
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_editor_or_admin()
    AND (created_by IS NULL OR created_by = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "movies_update_staff_only" ON public.movies;
CREATE POLICY "movies_update_staff_only"
  ON public.movies
  FOR UPDATE
  TO authenticated
  USING (public.is_editor_or_admin())
  WITH CHECK (public.is_editor_or_admin());

DROP POLICY IF EXISTS "movies_delete_admin_only" ON public.movies;
CREATE POLICY "movies_delete_admin_only"
  ON public.movies
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 8. movie_genres Policies (mirrors parent movie visibility; staff write)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "movie_genres_select_visible_movie" ON public.movie_genres;
CREATE POLICY "movie_genres_select_visible_movie"
  ON public.movie_genres
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.movies m
      WHERE m.id = movie_genres.movie_id
        AND (m.is_published = true OR public.is_editor_or_admin())
    )
  );

DROP POLICY IF EXISTS "movie_genres_insert_staff_only" ON public.movie_genres;
CREATE POLICY "movie_genres_insert_staff_only"
  ON public.movie_genres
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_editor_or_admin());

DROP POLICY IF EXISTS "movie_genres_update_staff_only" ON public.movie_genres;
CREATE POLICY "movie_genres_update_staff_only"
  ON public.movie_genres
  FOR UPDATE
  TO authenticated
  USING (public.is_editor_or_admin())
  WITH CHECK (public.is_editor_or_admin());

DROP POLICY IF EXISTS "movie_genres_delete_staff_only" ON public.movie_genres;
CREATE POLICY "movie_genres_delete_staff_only"
  ON public.movie_genres
  FOR DELETE
  TO authenticated
  USING (public.is_editor_or_admin());

-- ---------------------------------------------------------------------------
-- 9. watchlists Policies (strict owner isolation)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "watchlists_select_own" ON public.watchlists;
CREATE POLICY "watchlists_select_own"
  ON public.watchlists
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "watchlists_insert_own" ON public.watchlists;
CREATE POLICY "watchlists_insert_own"
  ON public.watchlists
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.movies m
      WHERE m.id = watchlists.movie_id
        AND (m.is_published = true OR public.is_editor_or_admin())
    )
  );

DROP POLICY IF EXISTS "watchlists_delete_own" ON public.watchlists;
CREATE POLICY "watchlists_delete_own"
  ON public.watchlists
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 10. watch_history Policies (strict owner isolation)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "watch_history_select_own" ON public.watch_history;
CREATE POLICY "watch_history_select_own"
  ON public.watch_history
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "watch_history_insert_own" ON public.watch_history;
CREATE POLICY "watch_history_insert_own"
  ON public.watch_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.movies m
      WHERE m.id = watch_history.movie_id
        AND (m.is_published = true OR public.is_editor_or_admin())
    )
  );

DROP POLICY IF EXISTS "watch_history_update_own" ON public.watch_history;
CREATE POLICY "watch_history_update_own"
  ON public.watch_history
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "watch_history_delete_own" ON public.watch_history;
CREATE POLICY "watch_history_delete_own"
  ON public.watch_history
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
