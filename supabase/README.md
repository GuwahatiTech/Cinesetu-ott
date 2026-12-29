# CineSetu OTT — Supabase Directory (Stage 2)

This folder contains **reviewed, version-controlled** SQL migrations and an idempotent demo seed script prepared for the `Cinesetu-ott` Supabase project (`https://sovfeeuopwpkeargvqjn.supabase.co`).

> **Manual Approval Required:** Do **not** run these files against production automatically. No CI/CD auto-migration workflow is enabled. Review every file first, test locally if desired, and apply manually after approval.

## Contents

- `config.toml` — Local Supabase CLI configuration (anonymous sign-ins disabled, email confirmation enabled, min password length 8).
- `migrations/20261229000100_initial_schema.sql` — Enums, core tables (`profiles`, `user_roles`, `genres`, `movies`, `movie_genres`, `watchlists`, `watch_history`), constraints, indexes, `set_updated_at()`, and `handle_new_user()` trigger.
- `migrations/20261229000200_rls_policies.sql` — Least-privilege grants, non-recursive `SECURITY DEFINER` role helper functions, and Row Level Security (RLS) policies on every table.
- `seed.sql` — Idempotent seed script for the 12 genres, 30 existing DEMO movies (`is_demo_content = true`, `video_url = NULL`, `trailer_url = NULL`), and `movie_genres` relations.

See [`docs/SUPABASE_STAGE2.md`](../docs/SUPABASE_STAGE2.md) for full documentation, RLS matrix, setup instructions, and the manual first-admin bootstrap SQL.
