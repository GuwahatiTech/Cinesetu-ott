-- CineSetu OTT — Stage 2 Initial Schema Migration
-- Migration: 20261229000100_initial_schema.sql
-- Status: PREPARED FOR MANUAL REVIEW (DO NOT AUTO-APPLY TO PRODUCTION)
--
-- Creates:
--   Enums:    public.app_role, public.language_code, public.access_type, public.age_rating
--   Tables:   public.profiles, public.user_roles, public.genres, public.movies,
--             public.movie_genres, public.watchlists, public.watch_history
--   Triggers: public.set_updated_at(), public.handle_new_user()

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Domain Enums
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace = 'public'::regnamespace AND typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('user', 'editor', 'admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace = 'public'::regnamespace AND typname = 'language_code') THEN
    CREATE TYPE public.language_code AS ENUM ('english', 'hindi', 'assamese');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace = 'public'::regnamespace AND typname = 'access_type') THEN
    CREATE TYPE public.access_type AS ENUM ('FREE', 'PREMIUM');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace = 'public'::regnamespace AND typname = 'age_rating') THEN
    CREATE TYPE public.age_rating AS ENUM ('U', 'U/A 13+', 'U/A 16+', 'A');
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 2. Shared Timestamp Trigger Helper
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Profiles (linked 1:1 to auth.users; NO role/admin columns here)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  avatar_url text CHECK (avatar_url IS NULL OR avatar_url ~* '^(https://|/)'),
  preferred_language public.language_code NOT NULL DEFAULT 'assamese',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. User Roles (isolated RBAC table; never writable by non-admin clients)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles (user_id);

-- ---------------------------------------------------------------------------
-- 5. Genres
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.genres (
  id text PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 64),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 64),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 400),
  accent_color text NOT NULL DEFAULT '#dc2626' CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_genres_updated_at ON public.genres;
CREATE TRIGGER trg_genres_updated_at
  BEFORE UPDATE ON public.genres
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. Movies (video_url / trailer_url strictly NULL until licensed media exists)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.movies (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]+$' AND char_length(id) BETWEEN 2 AND 100),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description text NOT NULL CHECK (char_length(description) <= 2000),
  language public.language_code NOT NULL,
  language_label text NOT NULL CHECK (char_length(language_label) BETWEEN 1 AND 40),
  sub_categories text[] NOT NULL DEFAULT '{}',
  release_year integer NOT NULL CHECK (release_year BETWEEN 1920 AND 2035),
  duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 10 AND 480),
  rating numeric(3,1) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 10),
  age_rating public.age_rating NOT NULL DEFAULT 'U/A 13+',
  poster_url text NOT NULL DEFAULT '' CHECK (poster_url = '' OR poster_url ~* '^(https://|/)'),
  backdrop_url text NOT NULL DEFAULT '' CHECK (backdrop_url = '' OR backdrop_url ~* '^(https://|/)'),
  artwork_theme jsonb NOT NULL DEFAULT '{}'::jsonb,
  access_type public.access_type NOT NULL DEFAULT 'FREE',
  is_featured boolean NOT NULL DEFAULT false,
  is_trending boolean NOT NULL DEFAULT false,
  is_latest boolean NOT NULL DEFAULT false,
  is_popular_in_assam boolean NOT NULL DEFAULT false,
  is_classic boolean NOT NULL DEFAULT false,
  is_award_winning boolean NOT NULL DEFAULT false,
  is_demo_content boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT true,
  cast_members text[] NOT NULL DEFAULT '{}',
  director text NOT NULL DEFAULT '' CHECK (char_length(director) <= 160),
  subtitles text[] NOT NULL DEFAULT '{}',
  audio_tracks text[] NOT NULL DEFAULT '{}',
  video_url text CHECK (video_url IS NULL OR video_url ~* '^https://'),
  trailer_url text CHECK (trailer_url IS NULL OR trailer_url ~* '^https://'),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_movies_language_published ON public.movies (language, is_published);
CREATE INDEX IF NOT EXISTS idx_movies_access_published ON public.movies (access_type, is_published);
CREATE INDEX IF NOT EXISTS idx_movies_release_year ON public.movies (release_year DESC);
CREATE INDEX IF NOT EXISTS idx_movies_rating ON public.movies (rating DESC);
CREATE INDEX IF NOT EXISTS idx_movies_trending ON public.movies (is_trending) WHERE is_trending = true;
CREATE INDEX IF NOT EXISTS idx_movies_latest ON public.movies (is_latest) WHERE is_latest = true;
CREATE INDEX IF NOT EXISTS idx_movies_popular_assam ON public.movies (is_popular_in_assam) WHERE is_popular_in_assam = true;

DROP TRIGGER IF EXISTS trg_movies_updated_at ON public.movies;
CREATE TRIGGER trg_movies_updated_at
  BEFORE UPDATE ON public.movies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Movie <-> Genre Join Table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.movie_genres (
  movie_id text NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  genre_id text NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (movie_id, genre_id)
);

CREATE INDEX IF NOT EXISTS idx_movie_genres_genre_id ON public.movie_genres (genre_id);

-- ---------------------------------------------------------------------------
-- 8. Watchlists (My List per user)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.watchlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  movie_id text NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT watchlists_user_id_movie_id_key UNIQUE (user_id, movie_id)
);

CREATE INDEX IF NOT EXISTS idx_watchlists_user_created ON public.watchlists (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 9. Watch History (Continue Watching & playback progress per user)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.watch_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  movie_id text NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  progress_seconds integer NOT NULL DEFAULT 0 CHECK (progress_seconds >= 0),
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  completed boolean NOT NULL DEFAULT false,
  last_watched_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT watch_history_user_id_movie_id_key UNIQUE (user_id, movie_id),
  CONSTRAINT watch_history_progress_within_duration CHECK (
    duration_seconds = 0 OR progress_seconds <= duration_seconds
  )
);

CREATE INDEX IF NOT EXISTS idx_watch_history_user_last_watched
  ON public.watch_history (user_id, last_watched_at DESC);

DROP TRIGGER IF EXISTS trg_watch_history_updated_at ON public.watch_history;
CREATE TRIGGER trg_watch_history_updated_at
  BEFORE UPDATE ON public.watch_history
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 10. New Auth User Trigger (creates profile + default 'user' role ONLY)
--     SECURITY: Never reads role/admin flags from raw_user_meta_data.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_full_name text;
  v_lang_raw text;
  v_lang public.language_code;
BEGIN
  v_full_name := left(btrim(coalesce(NEW.raw_user_meta_data ->> 'full_name', '')), 120);
  v_lang_raw := lower(btrim(coalesce(NEW.raw_user_meta_data ->> 'preferred_language', 'assamese')));

  IF v_lang_raw IN ('english', 'hindi', 'assamese') THEN
    v_lang := v_lang_raw::public.language_code;
  ELSE
    v_lang := 'assamese'::public.language_code;
  END IF;

  INSERT INTO public.profiles (id, full_name, preferred_language)
  VALUES (NEW.id, v_full_name, v_lang)
  ON CONFLICT (id) DO NOTHING;

  -- Strictly assign the least-privilege default role. Admin roles are granted
  -- manually by the project owner via SQL Editor (see docs/SUPABASE_STAGE2.md).
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
