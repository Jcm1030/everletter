# EVERLETTER Foundation Security & RLS Notes

## Environment Variables
- `NEXT_PUBLIC_SITE_URL` — Canonical site origin used for server-side OAuth/email callback redirects (HTTPS required in production).
- `NEXT_PUBLIC_SUPABASE_URL` — Public Supabase project URL (HTTPS required in production; HTTP allowed only for localhost during development).
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public Supabase publishable/anon key (safe for browser bundles).
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only secret. Never prefix with `NEXT_PUBLIC_` or import into client components.

## Database Row Level Security (`public.profiles`)
- RLS is enabled on `public.profiles`.
- `SELECT` and `UPDATE` policies require `auth.uid() = id` under the `authenticated` role.
- `INSERT` and `DELETE` are revoked from `anon` and `authenticated`; `UPDATE` is restricted to `display_name` and `preferred_locale`.
- `display_name` is capped at 100 characters (`CHECK` constraint and `left(..., 100)` during `handle_new_user()` provisioning).
- `set_profile_updated_at()` (`SECURITY INVOKER`) preserves immutable `id` and `created_at` values and updates `updated_at`.
- Anonymous (`anon`) callers have zero access to `public.profiles`.
- Authorization always relies on `auth.uid()`, never on user-editable metadata.

## Protected Routes & Auth Callbacks
- `lib/supabase/middleware.ts` enforces authentication on `/dashboard` and future private prefixes (`/memories`, `/account`, `/settings`) while refreshing session cookies and keeping public routes accessible.
- `app/dashboard/layout.tsx` and `app/dashboard/page.tsx` independently verify the Supabase user session server-side and redirect unauthenticated visitors to `/sign-in`.
- `app/auth/callback/route.ts` strictly validates `next` against an internal route allowlist (blocking protocol-relative URLs, backslashes, control characters, and external URLs) and resolves redirects against a trusted site origin.
