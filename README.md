# EVERLETTER

**Every feeling deserves a letter.**

A mobile-first home for creating and sharing thoughtful digital letters.

## Current status

Milestone 1 — Foundation is in progress. The approved product specification is in [docs/product-design.md](docs/product-design.md), and the implementation checklist is in [docs/superpowers/plans/2026-12-10-everletter-foundation.md](docs/superpowers/plans/2026-12-10-everletter-foundation.md).

## Tech direction

- Next.js App Router + TypeScript
- Supabase Auth, PostgreSQL, and Storage
- Vercel hosting on a free `.vercel.app` subdomain
- No purchased domain or paid subscription required for the initial build

## Local development

Requirements: Node.js 22 or newer and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Checks

```bash
npm test -- --run
npm run lint
npm run build
```

Supabase credentials are intentionally not included. Configure the public project URL and publishable/anon key only after the project is created. Never expose a Supabase service-role or secret key to browser code.

## Privacy baseline

Private user data must be protected with PostgreSQL Row Level Security. Public letter links will use high-entropy random tokens rather than sequential record IDs. Scheduled letters must remain inaccessible to recipients until their delivery time.
