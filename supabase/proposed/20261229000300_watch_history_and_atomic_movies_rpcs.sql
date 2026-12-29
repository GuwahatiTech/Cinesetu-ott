-- CineSetu OTT — PROPOSED Stage 2B Transactional RPC Migration
-- File: supabase/proposed/20261229000300_watch_history_and_atomic_movies_rpcs.sql
-- Status: PROPOSED FOR MANUAL REVIEW ONLY (DO NOT EXECUTE OR AUTO-APPLY)
--
-- Purpose:
--   1. public.upsert_watch_progress_monotonic(...)
--      Atomic monotonic watch_history upsert so lagging browser tabs never
--      overwrite newer progress or clear a completed flag.
--   2. public.create_movie_with_genres(...)
--      Transactional movie + movie_genres creation preventing orphaned movie rows
--      for both editors and admins while keeping RLS and triggers enforced.
--   3. public.update_movie_with_genres(...)
--      Transactional movie + movie_genres replacement preventing partial genre loss
--      while preserving editor/admin column restrictions.
--
-- Security design:
--   * All functions run as SECURITY INVOKER (NOT SECURITY DEFINER) so existing
--     PostgreSQL RLS policies, column-level grants, and
--     public.enforce_movie_admin_only_fields() triggers remain authoritative.
--   * All functions pin SET search_path = ''.
--   * All functions revoke EXECUTE from PUBLIC and anon, granting only to authenticated.
--   * watch_history RPC derives user_id strictly from auth.uid() (never from caller input).
--   * Editor paths strictly enforce FREE access, NULL media URLs, unpublished draft,
--     and is_demo_content = true on INSERT, and never update admin-only columns.

-- ---------------------------------------------------------------------------
-- 1. Atomic Monotonic Watch History Upsert
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.upsert_watch_progress_monotonic(
  p_movie_id text,
  p_progress_seconds integer,
  p_duration_seconds integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_duration integer;
  v_progress integer;
  v_completed boolean;
BEGIN
  v_user_id := (SELECT auth.uid());
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF p_movie_id IS NULL OR btrim(p_movie_id) = '' THEN
    RAISE EXCEPTION 'movie_id is required.' USING ERRCODE = '22023';
  END IF;

  v_duration := GREATEST(0, coalesce(p_duration_seconds, 0));
  v_progress := CASE
    WHEN v_duration > 0 THEN LEAST(v_duration, GREATEST(0, coalesce(p_progress_seconds, 0)))
    ELSE GREATEST(0, coalesce(p_progress_seconds, 0))
  END;
  v_completed := (v_duration > 0 AND v_progress >= floor(v_duration * 0.95));

  INSERT INTO public.watch_history (
    user_id,
    movie_id,
    progress_seconds,
    duration_seconds,
    completed,
    last_watched_at
  )
  VALUES (
    v_user_id,
    p_movie_id,
    v_progress,
    v_duration,
    v_completed,
    now()
  )
  ON CONFLICT (user_id, movie_id) DO UPDATE
    SET duration_seconds = GREATEST(public.watch_history.duration_seconds, EXCLUDED.duration_seconds),
        progress_seconds = CASE
          WHEN GREATEST(public.watch_history.duration_seconds, EXCLUDED.duration_seconds) > 0 THEN
            LEAST(
              GREATEST(public.watch_history.duration_seconds, EXCLUDED.duration_seconds),
              GREATEST(public.watch_history.progress_seconds, EXCLUDED.progress_seconds)
            )
          ELSE
            GREATEST(public.watch_history.progress_seconds, EXCLUDED.progress_seconds)
        END,
        completed = public.watch_history.completed OR EXCLUDED.completed,
        last_watched_at = GREATEST(public.watch_history.last_watched_at, EXCLUDED.last_watched_at);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_watch_progress_monotonic(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_watch_progress_monotonic(text, integer, integer) TO authenticated;

-- ---------------------------------------------------------------------------
-- 2. Atomic Movie + Genre Creation (SECURITY INVOKER — RLS & triggers enforced)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_movie_with_genres(
  p_movie jsonb,
  p_genres text[] DEFAULT '{}'::text[]
)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_is_admin boolean;
  v_movie_id text;
  v_slug text;
  v_sub_categories text[];
  v_cast_members text[];
  v_subtitles text[];
  v_audio_tracks text[];
BEGIN
  v_user_id := (SELECT auth.uid());
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_editor_or_admin() THEN
    RAISE EXCEPTION 'Staff role required.' USING ERRCODE = '42501';
  END IF;

  IF p_movie IS NULL OR jsonb_typeof(p_movie) <> 'object' THEN
    RAISE EXCEPTION 'Movie payload must be a JSON object.' USING ERRCODE = '22023';
  END IF;

  v_is_admin := public.is_admin();
  v_movie_id := btrim(coalesce(p_movie ->> 'id', ''));
  v_slug := btrim(coalesce(p_movie ->> 'slug', v_movie_id));

  IF v_movie_id = '' THEN
    RAISE EXCEPTION 'Movie id is required.' USING ERRCODE = '22023';
  END IF;

  v_sub_categories := CASE
    WHEN jsonb_typeof(p_movie -> 'sub_categories') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_movie -> 'sub_categories'))
    ELSE '{}'::text[]
  END;
  v_cast_members := CASE
    WHEN jsonb_typeof(p_movie -> 'cast_members') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_movie -> 'cast_members'))
    ELSE '{}'::text[]
  END;
  v_subtitles := CASE
    WHEN jsonb_typeof(p_movie -> 'subtitles') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_movie -> 'subtitles'))
    ELSE '{}'::text[]
  END;
  v_audio_tracks := CASE
    WHEN jsonb_typeof(p_movie -> 'audio_tracks') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_movie -> 'audio_tracks'))
    ELSE '{}'::text[]
  END;

  INSERT INTO public.movies (
    id,
    slug,
    title,
    description,
    language,
    language_label,
    sub_categories,
    release_year,
    duration_minutes,
    rating,
    age_rating,
    poster_url,
    backdrop_url,
    artwork_theme,
    access_type,
    is_featured,
    is_trending,
    is_latest,
    is_popular_in_assam,
    is_classic,
    is_award_winning,
    is_demo_content,
    is_published,
    cast_members,
    director,
    subtitles,
    audio_tracks,
    video_url,
    trailer_url,
    created_by
  )
  VALUES (
    v_movie_id,
    v_slug,
    btrim(coalesce(p_movie ->> 'title', '')),
    btrim(coalesce(p_movie ->> 'description', '')),
    (p_movie ->> 'language')::public.language_code,
    btrim(coalesce(p_movie ->> 'language_label', '')),
    v_sub_categories,
    (p_movie ->> 'release_year')::integer,
    (p_movie ->> 'duration_minutes')::integer,
    coalesce((p_movie ->> 'rating')::numeric(3,1), 0),
    coalesce((p_movie ->> 'age_rating')::public.age_rating, 'U/A 13+'::public.age_rating),
    coalesce(btrim(p_movie ->> 'poster_url'), ''),
    coalesce(btrim(p_movie ->> 'backdrop_url'), ''),
    coalesce(p_movie -> 'artwork_theme', '{}'::jsonb),
    CASE
      WHEN v_is_admin THEN coalesce((p_movie ->> 'access_type')::public.access_type, 'FREE'::public.access_type)
      ELSE 'FREE'::public.access_type
    END,
    coalesce((p_movie ->> 'is_featured')::boolean, false),
    coalesce((p_movie ->> 'is_trending')::boolean, false),
    coalesce((p_movie ->> 'is_latest')::boolean, false),
    coalesce((p_movie ->> 'is_popular_in_assam')::boolean, false),
    coalesce((p_movie ->> 'is_classic')::boolean, false),
    coalesce((p_movie ->> 'is_award_winning')::boolean, false),
    CASE
      WHEN v_is_admin THEN coalesce((p_movie ->> 'is_demo_content')::boolean, true)
      ELSE true
    END,
    CASE
      WHEN v_is_admin THEN coalesce((p_movie ->> 'is_published')::boolean, false)
      ELSE false
    END,
    v_cast_members,
    btrim(coalesce(p_movie ->> 'director', '')),
    v_subtitles,
    v_audio_tracks,
    CASE WHEN v_is_admin THEN NULLIF(btrim(coalesce(p_movie ->> 'video_url', '')), '') ELSE NULL END,
    CASE WHEN v_is_admin THEN NULLIF(btrim(coalesce(p_movie ->> 'trailer_url', '')), '') ELSE NULL END,
    v_user_id
  );

  IF p_genres IS NOT NULL AND array_length(p_genres, 1) > 0 THEN
    INSERT INTO public.movie_genres (movie_id, genre_id)
    SELECT DISTINCT v_movie_id, g
    FROM unnest(p_genres) AS g
    WHERE g IS NOT NULL AND btrim(g) <> '';
  END IF;

  RETURN v_movie_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_movie_with_genres(jsonb, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_movie_with_genres(jsonb, text[]) TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Atomic Movie + Genre Update (SECURITY INVOKER — RLS & triggers enforced)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_movie_with_genres(
  p_movie_id text,
  p_patch jsonb,
  p_genres text[] DEFAULT '{}'::text[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_is_admin boolean;
  v_sub_categories text[];
  v_cast_members text[];
  v_subtitles text[];
  v_audio_tracks text[];
BEGIN
  v_user_id := (SELECT auth.uid());
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_editor_or_admin() THEN
    RAISE EXCEPTION 'Staff role required.' USING ERRCODE = '42501';
  END IF;

  IF p_movie_id IS NULL OR btrim(p_movie_id) = '' THEN
    RAISE EXCEPTION 'movie_id is required.' USING ERRCODE = '22023';
  END IF;

  IF p_patch IS NULL OR jsonb_typeof(p_patch) <> 'object' THEN
    RAISE EXCEPTION 'Patch payload must be a JSON object.' USING ERRCODE = '22023';
  END IF;

  v_is_admin := public.is_admin();

  v_sub_categories := CASE
    WHEN jsonb_typeof(p_patch -> 'sub_categories') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_patch -> 'sub_categories'))
    ELSE NULL
  END;
  v_cast_members := CASE
    WHEN jsonb_typeof(p_patch -> 'cast_members') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_patch -> 'cast_members'))
    ELSE NULL
  END;
  v_subtitles := CASE
    WHEN jsonb_typeof(p_patch -> 'subtitles') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_patch -> 'subtitles'))
    ELSE NULL
  END;
  v_audio_tracks := CASE
    WHEN jsonb_typeof(p_patch -> 'audio_tracks') = 'array'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_patch -> 'audio_tracks'))
    ELSE NULL
  END;

  IF v_is_admin THEN
    UPDATE public.movies
       SET slug = coalesce(NULLIF(btrim(p_patch ->> 'slug'), ''), slug),
           title = coalesce(NULLIF(btrim(p_patch ->> 'title'), ''), title),
           description = CASE WHEN p_patch ? 'description' THEN btrim(coalesce(p_patch ->> 'description', '')) ELSE description END,
           language = CASE WHEN p_patch ? 'language' THEN (p_patch ->> 'language')::public.language_code ELSE language END,
           language_label = CASE WHEN p_patch ? 'language_label' THEN btrim(coalesce(p_patch ->> 'language_label', '')) ELSE language_label END,
           sub_categories = coalesce(v_sub_categories, sub_categories),
           release_year = CASE WHEN p_patch ? 'release_year' THEN (p_patch ->> 'release_year')::integer ELSE release_year END,
           duration_minutes = CASE WHEN p_patch ? 'duration_minutes' THEN (p_patch ->> 'duration_minutes')::integer ELSE duration_minutes END,
           rating = CASE WHEN p_patch ? 'rating' THEN (p_patch ->> 'rating')::numeric(3,1) ELSE rating END,
           age_rating = CASE WHEN p_patch ? 'age_rating' THEN (p_patch ->> 'age_rating')::public.age_rating ELSE age_rating END,
           poster_url = CASE WHEN p_patch ? 'poster_url' THEN btrim(coalesce(p_patch ->> 'poster_url', '')) ELSE poster_url END,
           backdrop_url = CASE WHEN p_patch ? 'backdrop_url' THEN btrim(coalesce(p_patch ->> 'backdrop_url', '')) ELSE backdrop_url END,
           artwork_theme = CASE WHEN p_patch ? 'artwork_theme' THEN coalesce(p_patch -> 'artwork_theme', '{}'::jsonb) ELSE artwork_theme END,
           access_type = CASE WHEN p_patch ? 'access_type' THEN (p_patch ->> 'access_type')::public.access_type ELSE access_type END,
           is_featured = CASE WHEN p_patch ? 'is_featured' THEN (p_patch ->> 'is_featured')::boolean ELSE is_featured END,
           is_trending = CASE WHEN p_patch ? 'is_trending' THEN (p_patch ->> 'is_trending')::boolean ELSE is_trending END,
           is_latest = CASE WHEN p_patch ? 'is_latest' THEN (p_patch ->> 'is_latest')::boolean ELSE is_latest END,
           is_popular_in_assam = CASE WHEN p_patch ? 'is_popular_in_assam' THEN (p_patch ->> 'is_popular_in_assam')::boolean ELSE is_popular_in_assam END,
           is_classic = CASE WHEN p_patch ? 'is_classic' THEN (p_patch ->> 'is_classic')::boolean ELSE is_classic END,
           is_award_winning = CASE WHEN p_patch ? 'is_award_winning' THEN (p_patch ->> 'is_award_winning')::boolean ELSE is_award_winning END,
           is_demo_content = CASE WHEN p_patch ? 'is_demo_content' THEN (p_patch ->> 'is_demo_content')::boolean ELSE is_demo_content END,
           is_published = CASE WHEN p_patch ? 'is_published' THEN (p_patch ->> 'is_published')::boolean ELSE is_published END,
           cast_members = coalesce(v_cast_members, cast_members),
           director = CASE WHEN p_patch ? 'director' THEN btrim(coalesce(p_patch ->> 'director', '')) ELSE director END,
           subtitles = coalesce(v_subtitles, subtitles),
           audio_tracks = coalesce(v_audio_tracks, audio_tracks),
           video_url = CASE WHEN p_patch ? 'video_url' THEN NULLIF(btrim(coalesce(p_patch ->> 'video_url', '')), '') ELSE video_url END,
           trailer_url = CASE WHEN p_patch ? 'trailer_url' THEN NULLIF(btrim(coalesce(p_patch ->> 'trailer_url', '')), '') ELSE trailer_url END
     WHERE id = p_movie_id;
  ELSE
    -- Editors: strictly omit admin-only fields. public.enforce_movie_admin_only_fields()
    -- also runs independently as a BEFORE UPDATE trigger.
    UPDATE public.movies
       SET slug = coalesce(NULLIF(btrim(p_patch ->> 'slug'), ''), slug),
           title = coalesce(NULLIF(btrim(p_patch ->> 'title'), ''), title),
           description = CASE WHEN p_patch ? 'description' THEN btrim(coalesce(p_patch ->> 'description', '')) ELSE description END,
           language = CASE WHEN p_patch ? 'language' THEN (p_patch ->> 'language')::public.language_code ELSE language END,
           language_label = CASE WHEN p_patch ? 'language_label' THEN btrim(coalesce(p_patch ->> 'language_label', '')) ELSE language_label END,
           sub_categories = coalesce(v_sub_categories, sub_categories),
           release_year = CASE WHEN p_patch ? 'release_year' THEN (p_patch ->> 'release_year')::integer ELSE release_year END,
           duration_minutes = CASE WHEN p_patch ? 'duration_minutes' THEN (p_patch ->> 'duration_minutes')::integer ELSE duration_minutes END,
           rating = CASE WHEN p_patch ? 'rating' THEN (p_patch ->> 'rating')::numeric(3,1) ELSE rating END,
           age_rating = CASE WHEN p_patch ? 'age_rating' THEN (p_patch ->> 'age_rating')::public.age_rating ELSE age_rating END,
           poster_url = CASE WHEN p_patch ? 'poster_url' THEN btrim(coalesce(p_patch ->> 'poster_url', '')) ELSE poster_url END,
           backdrop_url = CASE WHEN p_patch ? 'backdrop_url' THEN btrim(coalesce(p_patch ->> 'backdrop_url', '')) ELSE backdrop_url END,
           artwork_theme = CASE WHEN p_patch ? 'artwork_theme' THEN coalesce(p_patch -> 'artwork_theme', '{}'::jsonb) ELSE artwork_theme END,
           is_featured = CASE WHEN p_patch ? 'is_featured' THEN (p_patch ->> 'is_featured')::boolean ELSE is_featured END,
           is_trending = CASE WHEN p_patch ? 'is_trending' THEN (p_patch ->> 'is_trending')::boolean ELSE is_trending END,
           is_latest = CASE WHEN p_patch ? 'is_latest' THEN (p_patch ->> 'is_latest')::boolean ELSE is_latest END,
           is_popular_in_assam = CASE WHEN p_patch ? 'is_popular_in_assam' THEN (p_patch ->> 'is_popular_in_assam')::boolean ELSE is_popular_in_assam END,
           is_classic = CASE WHEN p_patch ? 'is_classic' THEN (p_patch ->> 'is_classic')::boolean ELSE is_classic END,
           is_award_winning = CASE WHEN p_patch ? 'is_award_winning' THEN (p_patch ->> 'is_award_winning')::boolean ELSE is_award_winning END,
           cast_members = coalesce(v_cast_members, cast_members),
           director = CASE WHEN p_patch ? 'director' THEN btrim(coalesce(p_patch ->> 'director', '')) ELSE director END,
           subtitles = coalesce(v_subtitles, subtitles),
           audio_tracks = coalesce(v_audio_tracks, audio_tracks)
     WHERE id = p_movie_id;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Movie % not found or not editable.', p_movie_id USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM public.movie_genres
   WHERE movie_id = p_movie_id;

  IF p_genres IS NOT NULL AND array_length(p_genres, 1) > 0 THEN
    INSERT INTO public.movie_genres (movie_id, genre_id)
    SELECT DISTINCT p_movie_id, g
    FROM unnest(p_genres) AS g
    WHERE g IS NOT NULL AND btrim(g) <> '';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.update_movie_with_genres(text, jsonb, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_movie_with_genres(text, jsonb, text[]) TO authenticated;
