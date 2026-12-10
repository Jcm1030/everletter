# EVERLETTER Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the first secure, responsive EVERLETTER web foundation: brand-led public landing page, navigation, and Supabase-backed account entry points with an initial private user profile model.

**Architecture:** Use the Next.js App Router with TypeScript and server components by default. Keep the public landing experience independent of Supabase so it works before backend credentials are configured. Use the Supabase SSR package for cookie-aware authentication and PostgreSQL migrations with explicit RLS; never put privileged keys in browser code.

**Tech Stack:** Next.js App Router, TypeScript, React, CSS Modules or global CSS, Supabase Auth/Postgres, Vitest + Testing Library, Playwright for essential browser flows.

**Spec:** `docs/product-design.md`

## Global Constraints
- Mobile-first responsive UI; support narrow phone widths without horizontal overflow.
- Brand palette: warm ivory, blush pink, rose, and restrained champagne gold.
- Display typography uses an elegant serif; body typography remains highly readable.
- The signature envelope interaction must honor `prefers-reduced-motion`.
- Email and Google authentication are free account options; recipients must not need accounts to read shared letters in later milestones.
- Supabase service-role/secret keys must never use a `NEXT_PUBLIC_` prefix or enter client bundles.
- Enable RLS on every table in the exposed `public` schema.
- Every private-data policy must check ownership, not merely the `authenticated` role.
- No purchased domain and no paid service requirement; hosting may use a provider's free subdomain.
- Pin installed dependencies and commit the package lockfile.
- Do not publicly deploy until security checks pass.

## Review Focus
- Unauthenticated visitor requests private dashboard routes — redirect to sign-in without leaking private data.
- Authenticated user attempts to read or modify another user's profile — RLS denies access.
- User-editable metadata is changed to impersonate another user — authorization remains based on `auth.uid()`, not user metadata.
- Missing or malformed public Supabase environment variables — show a safe configuration state; never crash the public landing page or expose secrets.
- Small-screen viewport and reduced-motion preference — layout remains usable and motion is suppressed.

---

### Task 1: Scaffold the Next.js application

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `eslint.config.mjs`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `app/layout.tsx`
- Create: `app/globals.css`
- Create: `tests/smoke/app-shell.test.tsx`

**Interfaces:**
- Produces the App Router shell, global typography/color tokens, and test commands used by later tasks.
- Environment names: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or current Supabase publishable key name after documentation verification), and server-only `SUPABASE_SERVICE_ROLE_KEY` only if a later server operation truly requires it. Never include real values.

- [ ] Step 1: Add a smoke test asserting the root layout renders the EVERLETTER brand and document title.
- [ ] Step 2: Run the smoke test and confirm it fails because the app shell is absent.
- [ ] Step 3: Scaffold the smallest working Next.js App Router project with strict TypeScript, scripts for `dev`, `build`, `lint`, and `test`, and a committed lockfile.
- [ ] Step 4: Implement root metadata and global CSS tokens for ivory, blush, rose, champagne, serif headings, and readable body text.
- [ ] Step 5: Run `npm test -- --run`, `npm run lint`, and `npm run build`; all must pass.
- [ ] Step 6: Commit as `chore: scaffold EVERLETTER Next.js app`.

### Task 2: Build the public landing page and responsive navigation

**Files:**
- Create: `app/(public)/layout.tsx`
- Create: `app/(public)/page.tsx`
- Create: `components/branding/wordmark.tsx`
- Create: `components/navigation/site-header.tsx`
- Create: `components/navigation/mobile-menu.tsx`
- Create: `components/landing/hero.tsx`
- Create: `components/landing/occasion-links.tsx`
- Create: `components/landing/how-it-works.tsx`
- Create: `components/landing/site-footer.tsx`
- Create: `tests/landing/homepage.test.tsx`
- Create: `tests/e2e/landing.spec.ts`

**Interfaces:**
- `Wordmark`: accessible brand link to `/`.
- `SiteHeader`: public navigation with links to Home, Templates, Sign in, and Create a letter; Templates may point to a clearly marked coming-soon route until Task 3 of the product roadmap.
- Landing page sections are server components unless local interaction is necessary.

- [ ] Step 1: Write tests for the tagline, primary create-letter CTA, occasion entry points, and accessible navigation labels.
- [ ] Step 2: Run the tests and confirm the expected missing-content failures.
- [ ] Step 3: Implement the responsive header, mobile navigation, hero, occasion links, short how-it-works section, and footer using the approved romantic-luxury visual direction.
- [ ] Step 4: Add a Playwright viewport check for 360px-wide mobile and desktop; assert no horizontal overflow and that primary navigation remains usable.
- [ ] Step 5: Verify reduced-motion styling disables nonessential transitions.
- [ ] Step 6: Run unit and browser tests plus lint/build; all must pass.
- [ ] Step 7: Commit as `feat: add responsive EVERLETTER landing page`.

### Task 3: Add Supabase SSR client and authentication entry points

**Files:**
- Create: `lib/supabase/env.ts`
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/middleware.ts` (or the current Next.js-supported request interception file after checking current framework docs)
- Create: `middleware.ts` (only if supported by the selected Next.js version)
- Create: `app/(auth)/sign-in/page.tsx`
- Create: `app/(auth)/sign-up/page.tsx`
- Create: `app/auth/callback/route.ts`
- Create: `components/auth/auth-form.tsx`
- Create: `tests/auth/auth-pages.test.tsx`
- Create: `tests/auth/env.test.ts`

**Interfaces:**
- `getSupabaseServerClient()`: cookie-aware server client; no service-role key.
- `createSupabaseBrowserClient()`: browser client using only the public URL and publishable/anon key.
- `getPublicSupabaseConfig()`: validated public configuration or a typed missing-config result.
- Auth forms support email/password and Google OAuth; OAuth callback exchanges the authorization code server-side.

- [ ] Step 1: Read the current Supabase changelog and current Next.js/Supabase SSR documentation before selecting package versions or request-interception conventions.
- [ ] Step 2: Write tests for valid/missing/malformed public environment configuration and accessible sign-in/sign-up forms.
- [ ] Step 3: Run tests and confirm they fail for missing modules/behavior.
- [ ] Step 4: Add pinned `@supabase/ssr` and `@supabase/supabase-js` dependencies and implement server/browser clients with strict environment separation.
- [ ] Step 5: Implement sign-in/sign-up forms and OAuth callback; show a safe setup notice when backend configuration is absent.
- [ ] Step 6: Test that no secret key is referenced by client components or emitted as a public environment variable.
- [ ] Step 7: Run unit tests, lint, and production build; all must pass.
- [ ] Step 8: Commit as `feat: add Supabase authentication foundation`.

### Task 4: Create the initial profile schema and enforce RLS

**Files:**
- Create: `supabase/config.toml` (generated by the installed Supabase CLI)
- Create: `supabase/migrations/<CLI-generated-timestamp>_create_profiles.sql`
- Create: `supabase/tests/database/profiles_rls.test.sql`
- Create: `docs/security/foundation-rls.md`

**Interfaces:**
- Table `public.profiles`: `id uuid primary key references auth.users(id) on delete cascade`, `display_name text null`, `preferred_locale text not null default 'en'`, `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`.
- A new auth user receives a profile through a database trigger with a fixed, schema-qualified function and minimal privileges; do not trust editable user metadata for authorization.
- Authenticated users may select/update only their own profile; no anonymous profile access.

- [ ] Step 1: Initialize Supabase config using the installed CLI and its `--help` output; generate the migration with `supabase migration new create_profiles` rather than inventing the timestamp.
- [ ] Step 2: Write database tests for own-row read/update, cross-user read/update denial, anonymous denial, and user-id reassignment denial.
- [ ] Step 3: Implement the profile table, RLS, ownership policies, and profile-creation trigger.
- [ ] Step 4: Run the database tests against a local Supabase database; verify policies deny cross-account access.
- [ ] Step 5: Run Supabase security advisors where supported and resolve all high-severity findings.
- [ ] Step 6: Document required Supabase dashboard setup and secret handling without recording credentials.
- [ ] Step 7: Commit as `feat: add private user profiles with RLS`.

### Task 5: Protect the dashboard shell and verify the foundation

**Files:**
- Create: `app/dashboard/layout.tsx`
- Create: `app/dashboard/page.tsx`
- Create: `components/dashboard/dashboard-shell.tsx`
- Create: `tests/e2e/auth-guard.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Dashboard routes require a valid authenticated server session.
- The initial dashboard is a private, clearly labeled placeholder for future My Memories features; it must not display mock private letters.

- [ ] Step 1: Write an end-to-end test that an unauthenticated visitor is redirected from `/dashboard` to `/sign-in`.
- [ ] Step 2: Write an authenticated test confirming the dashboard shell renders for a valid session.
- [ ] Step 3: Implement server-side session verification and the dashboard placeholder.
- [ ] Step 4: Update README with local setup, environment variable names, test commands, and current milestone status.
- [ ] Step 5: Run all unit tests, database RLS tests, Playwright tests, lint, and production build; record actual results.
- [ ] Step 6: Commit as `feat: add protected dashboard foundation`.

---

## Milestone 1 acceptance criteria
- A polished, responsive public landing page communicates the EVERLETTER promise and links to the main entry points.
- The app runs locally with documented setup and no real secrets committed.
- Sign-up/sign-in supports email/password and Google OAuth once the owner connects/configures a Supabase project.
- The first profile table is protected by tested RLS policies.
- Unauthenticated visitors cannot access dashboard pages.
- Unit tests, database policy tests, browser tests, lint, and production build pass.
- No public deployment occurs before the security review.

## Later milestones (separate plans required)
- **Milestone 2 — Letter creation:** editor, templates, drafts, preview, envelope reveal, media attachments.
- **Milestone 3 — Sharing and delivery:** secure share tokens, recipient access, password verification, email invitations, anonymous display, scheduling, expiration, idempotent delivery.
- **Milestone 4 — My Memories:** received/sent/claimed letters, replies, read tracking, notification preferences.
- **Milestone 5 — Launch readiness:** Filipino localization, accessibility, mobile/security testing, and free-tier deployment.
