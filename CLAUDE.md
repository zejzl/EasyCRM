# CLAUDE.md

B2B CRM, Turborepo + npm workspaces. Express API (:4000), Next.js 14 web (:3000), Prisma 5 + PostgreSQL.

## Rules

- No emojis in source code (`.ts`, `.tsx`, `.js`, `.py`, ...); use `[OK]`, `[ERROR]`, `[INFO]`. Emojis are fine in `.md`.
- TypeScript strict.
- Registration is invite-only (`REGISTRATION_MODE=closed` is the default). Do not open it.

## Layout

- `apps/api` - `src/app.ts` (middleware, route registration), `index.ts` (listen), `routes/`, `middleware/`, `config/`, `scripts/admin.ts`, `integration/`
- `apps/web` - Next.js App Router; API client and state in `lib/`
- `packages/database` - `schema.prisma`, `seed.ts`, exports `prisma` (`@crm/database`)
- `packages/types` - Zod schemas and shared types (`@crm/types`)
- `packages/ui` - shared components (`@crm/ui`)

## Setup

```bash
npm install
npm run docker:up                     # Postgres, Redis, Mailhog
cp .env.example .env
set -a; . ./.env; set +a              # the API and Prisma do not read the root .env by themselves
cd packages/database
npx prisma generate
npx prisma db push                    # no migrations are committed
npm run db:seed                       # local logins are in seed.ts
cd ../.. && npm run dev               # API + web
```

First admin and invite links: see the header of `apps/api/src/scripts/admin.ts`.

## Checks (what CI runs)

```bash
npm run type-check -w apps/web && npm run lint -w apps/web && npm test -w apps/web
npm run type-check -w apps/api && npm run lint -w apps/api && npm test -w apps/api -- --run
npm run lint -w packages/ui && npm run test:ui && npm run build -w apps/web
```

API integration tests are skipped unless `TEST_DATABASE_URL` is set. **They empty every table**: throwaway database only.
CI also runs a gitleaks secret scan.

## API conventions

- `authenticate` and `writeGuard` are applied in `app.ts` when a router is mounted; `/api/auth` is public. Admin-only routes add `authorize('ADMIN')`.
- Roles: ADMIN, SALES_MANAGER, SALES_REP, VIEWER.
- Validate bodies with schemas from `@crm/types`; throw `AppError` and pass it to `next`.
- Lists return `{ data, pagination }` with bounded page size and a sort allowlist (`routes/listQuery.ts`); errors return `{ error }`.
- Money is Prisma `Decimal`; convert with `toMoneyNumber`.
- Access tokens last 15 min, refresh tokens 7 days.

## Change order across packages

`schema.prisma` -> `prisma generate` -> `packages/types` -> API route (register in `app.ts`) -> web. Update `seed.ts` if needed.
