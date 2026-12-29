# CineSetu OTT — Stage 2 Supabase Preparation Documentation

**Project:** CineSetu OTT (*Stories Without Borders.*)  
**Repository:** `https://github.com/GuwahatiTech/Cinesetu-ott`  
**Supabase Project:** `Cinesetu-ott`  
**Supabase URL:** `https://sovfeeuopwpkeargvqjn.supabase.co`  
**Status:** Prepared for manual review — **no SQL has been executed against production** and **automatic production migrations are disabled**.

---

## 1. Stage 1 Preservation & Safe Fallback

All Stage 1 pages, navigation, visual styling, 30 demo movies, local `My List`, local `Watch History`, pricing preview, and demo profile layouts remain intact.

- `src/lib/supabase.ts` checks `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- While those variables are unset or remain placeholders, `isSupabaseConfigured` is `false` and the Supabase client stays `null`.
- Login, Register, and Forgot Password keep their existing Stage 1 client-side validation notice until you configure `.env.local` and apply the reviewed migrations.
- Once configured, those pages automatically switch to real Supabase Auth calls (`signInWithPassword`, `signUp`, `resetPasswordForEmail`) using PKCE flow.
- `src/services/supabaseRepository.ts` is prepared and typed to replace local `storageService` once database migrations and RLS verification are approved.

---

## 2. Database Schema Overview

Migration file: `supabase/migrations/20261229000100_initial_schema.sql`

### Domain Enums
- `public.app_role`: `'user' | 'editor' | 'admin'`
- `public.language_code`: `'english' | 'hindi' | 'assamese'`
- `public.access_type`: `'FREE' | 'PREMIUM'`
- `public.age_rating`: `'U' | 'U/A 13+' | 'U/A 16+' | 'A'`

### Tables

| Table | Purpose | Key Constraints & Relationships |
| --- | --- | --- |
| `public.profiles` | User profile metadata (`full_name`, `avatar_url`, `preferred_language`). Contains **no** role or admin columns. | `id` PK references `auth.users(id) ON DELETE CASCADE`. HTTPS or root-relative `avatar_url` check. |
| `public.user_roles` | Isolated Role-Based Access Control (RBAC) table. | `user_id` FK `auth.users(id)`, `role` enum, `UNIQUE (user_id, role)`, `granted_by` FK `auth.users(id)`. |
| `public.genres` | Master genre list (12 genres matching `src/data/genres.ts`). | `id` PK, unique `slug`, hex `accent_color` check, `sort_order`. |
| `public.movies` | Multilingual catalogue metadata (30 demo titles matching `src/data/movies.ts`). | `id` PK, unique `slug`, `release_year` 1920–2035, `duration_minutes` 10–480, `rating` 0–10, HTTPS-only `video_url` / `trailer_url` (all `NULL` in demo seed). |
| `public.movie_genres` | Normalized many-to-many join between `movies` and `genres`. | Composite PK `(movie_id, genre_id)` with `ON DELETE CASCADE`. |
| `public.watchlists` | Per-user `My List` entries. | `user_id` FK `auth.users(id)`, `movie_id` FK `movies(id)`, `UNIQUE (user_id, movie_id)`. |
| `public.watch_history` | Per-user playback progress & Continue Watching. | `user_id` FK `auth.users(id)`, `movie_id` FK `movies(id)`, `UNIQUE (user_id, movie_id)`, non-negative progress check (`progress_seconds <= duration_seconds` when duration > 0). |

### Database Triggers
- `public.set_updated_at()`: Maintains UTC `updated_at` timestamps with `SET search_path = ''`.
- `public.handle_new_user()`: Runs `AFTER INSERT ON auth.users` (`SECURITY DEFINER`, `SET search_path = ''`). Creates the user's `profiles` row (allowlisting `preferred_language` and trimming `full_name`) and strictly inserts the default `'user'` role into `public.user_roles`. It **never** reads role or admin flags from client-supplied metadata.

---

## 3. Row Level Security (RLS) & Access Policy Matrix

Migration file: `supabase/migrations/20261229000200_rls_policies.sql`

Every public table revokes default privileges from `PUBLIC`, `anon`, and `authenticated`, enables RLS, and grants only the minimum required privileges.

Role checks use two `STABLE SECURITY DEFINER` functions with `SET search_path = ''` that only inspect the current caller (`auth.uid()`), preventing recursive RLS lookups and cross-user role probing:
- `public.is_admin()`
- `public.is_editor_or_admin()`

| Table | `anon` | Authenticated `user` | `editor` | `admin` |
| --- | --- | --- | --- | --- |
| `profiles` | None | `SELECT` & `UPDATE` own row (`full_name`, `avatar_url`, `preferred_language` only) | Own row | `SELECT` all, `UPDATE` own row |
| `user_roles` | None | `SELECT` own roles only | `SELECT` own roles only | Full `SELECT` / `INSERT` / `UPDATE` / `DELETE` |
| `genres` | `SELECT` all | `SELECT` all | `SELECT` all | Full write access |
| `movies` | `SELECT` published | `SELECT` published | `SELECT` all, `INSERT`, `UPDATE` | Full access incl. `DELETE` |
| `movie_genres` | `SELECT` for published movies | `SELECT` for published movies | `SELECT` / `INSERT` / `UPDATE` / `DELETE` | Full access |
| `watchlists` | None | `SELECT` / `INSERT` / `DELETE` own rows | Own rows | Own rows |
| `watch_history` | None | `SELECT` / `INSERT` / `UPDATE` / `DELETE` own rows | Own rows | Own rows |

---

## 4. Environment Setup (`.env.example` → `.env.local`)

Copy `.env.example` to `.env.local` (which is ignored by `.gitignore`) and fill in values from **Supabase Dashboard → Project Settings → API**:

```bash
VITE_SUPABASE_URL="https://sovfeeuopwpkeargvqjn.supabase.co"
VITE_SUPABASE_ANON_KEY="your-publishable-or-anon-key"
```

### Critical Key Hygiene
- **Browser-safe (`VITE_*` prefix allowed):** `VITE_SUPABASE_URL` and the **publishable / anon** key (`VITE_SUPABASE_ANON_KEY`).
- **Never prefix with `VITE_` or put in browser code:** `SUPABASE_SERVICE_ROLE_KEY`, database passwords (`SUPABASE_DB_PASSWORD`), or private webhook secrets.
- Never commit `.env.local` or real credentials to GitHub.

---

## 5. Manual Migration & Seeding Procedure

> Do **not** enable automatic production migrations in CI/CD. Review each file first.

### Option A: Supabase Dashboard SQL Editor (Recommended for First Review)
1. Open your Supabase project (`Cinesetu-ott`) → **SQL Editor**.
2. Paste and run `supabase/migrations/20261229000100_initial_schema.sql`.
3. Verify all 7 tables and 4 enums exist under **Table Editor** / **Database**.
4. Paste and run `supabase/migrations/20261229000200_rls_policies.sql`.
5. Verify RLS is enabled (**green shield**) on all 7 tables.
6. Paste and run `supabase/seed.sql` to populate the 12 genres, 30 demo movies, and 63 `movie_genres` links. Running it again is safe and idempotent.

### Option B: Supabase CLI (Local or Manual Remote Push)
```bash
# Link to the remote project (asks for DB password interactively; never commit it)
supabase link --project-ref sovfeeuopwpkeargvqjn

# Preview pending schema diff before applying
supabase db push --dry-run

# After explicit review & approval only:
supabase db push
```

Verify seeded row counts after applying:
```sql
SELECT 'genres' AS tbl, count(*) FROM public.genres
UNION ALL SELECT 'movies', count(*) FROM public.movies
UNION ALL SELECT 'movie_genres', count(*) FROM public.movie_genres;
-- Expected: genres = 12, movies = 30, movie_genres = 63
```

---

## 6. First-Admin Bootstrap Procedure

Client-side code and signup forms **never** assign admin privileges. Promote your first admin account manually inside the Supabase SQL Editor after signing up with your real email address:

1. Register an account via the app (or create a user under **Supabase Dashboard → Authentication → Users**) and verify the email.
2. Open **Supabase Dashboard → SQL Editor** and run (replacing the email placeholder):

```sql
INSERT INTO public.user_roles (user_id, role, granted_by)
SELECT u.id, 'admin'::public.app_role, u.id
FROM auth.users u
WHERE lower(u.email) = lower('YOUR_ADMIN_EMAIL@example.com')
ON CONFLICT (user_id, role) DO NOTHING;
```

3. Verify the role assignment:

```sql
SELECT u.email, ur.role, ur.created_at
FROM public.user_roles ur
JOIN auth.users u ON u.id = ur.user_id
ORDER BY ur.created_at DESC;
```

---

## 7. Supabase Auth Redirect URLs

Under **Supabase Dashboard → Authentication → URL Configuration**, add your allowed URLs:
- `http://localhost:3000`
- `http://localhost:3000/#/login`
- `https://ais-dev-ibkfm54yqjezdsdemlcozs-753367293657.asia-east1.run.app`
- `https://ais-pre-ibkfm54yqjezdsdemlcozs-753367293657.asia-east1.run.app`
- Your final production domain once deployed.

Keep **Anonymous Sign-Ins disabled**, **Email Confirmations enabled**, and **Minimum password length >= 8**.

---

## 8. Security Review Notes & Stage 3 Roadmap

- **Stage 1 Admin Preview UI (`/admin`):** The frontend `/admin` screen currently remains browseable with local demo data to preserve Stage 1 features. Before connecting live Supabase data or deploying publicly, gate admin mutations and views behind verified Supabase Auth sessions (`userRoles.includes('admin')` for UI + RLS on every database query).
- **Licensed Media Delivery:** All 30 seeded movies intentionally keep `video_url = NULL` and `trailer_url = NULL` with `is_demo_content = true`. Stage 3 should use private storage/CDN buckets and short-lived signed URLs issued only after server-side subscription verification.
- **Payments & Subscriptions:** Do not add client-side plan upgrades against production data. Stage 3 should add `subscriptions` and `payment_events` tables writable exclusively via verified payment-provider webhooks (e.g., Razorpay) using a server-side secret key.
- **Audit Logging:** Consider adding an append-only `admin_audit_logs` table before onboarding additional editors or admins.
