# Argent: banking workforce development

**Live app:** https://argent-software.vercel.app (try the demo without signing up: https://argent-software.vercel.app/demo)

See [BUILD_LOG.md](BUILD_LOG.md) for the model used and where users see its output.

B2B SaaS for banks: realistic simulations that build the professional judgement
junior employees used to learn from routine work that AI now does.
All banks, people and cases are fictional.

## Who uses it

- **Visitors** try the public demo instantly (anonymous session, fictional demo banks).
- **Platform owner** (`/owner`) adds client banks, edits them, and sets how many manager and employee accounts each bank gets.
- **Managers** (`/app/people`) invite employees within those limits, see team analytics and brand their workspace in Studio.
- **Employees** sign in with an invite link and take the simulations.

Every permission and seat limit is checked in Postgres (RLS and SECURITY DEFINER functions); the browser only holds the anon key.

## Stack

- **Vite + React 19 + TypeScript**, React Router, Tailwind CSS v4 with design tokens in `src/styles/index.css`
- **Supabase** (Postgres + Row Level Security) when configured; otherwise a seeded demo backend in the browser
- **Vercel** for hosting; the AI feedback endpoint lives under `/api` (rule-based today, no model connected)
- **Vitest** for tests

## Run locally

```
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # typecheck + production build
```

No environment variables are required. Copy `.env.example` to `.env.local` only to connect Supabase or an AI provider.

## Project layout

| Path | What it is |
|---|---|
| `src/config/product.ts` | Product name and tagline, in one place |
| `src/i18n/` | English (`en.ts`) and Lithuanian (`lt.ts`) strings; TypeScript enforces matching keys |
| `src/data/types.ts` | Domain types, including data-driven module and challenge definitions |
| `src/data/repository.ts` | The single data-access interface the UI uses |
| `src/data/local/` | Demo backend: seed data + attempts in `localStorage` |
| `src/data/supabase/` | Supabase backend (anon key only, RLS-enforced) |
| `src/ai/` | AI contract, deterministic provider and browser client |
| `api/ai/supervisor.ts` | Serverless endpoint for post-challenge feedback |
| `supabase/migrations/` | Schema and RLS policies |
| `supabase/seed.sql` | Demo banks, departments and employees |
| `supabase/tests/rls_isolation.sql` | Tenant isolation check (rolled back after running) |

## Data source

`src/data/index.ts` uses Supabase when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set, otherwise the demo backend. The UI shows a "Demo data" banner in demo mode.

### Supabase setup

1. Create a project, then run `supabase/migrations/*.sql` and `supabase/seed.sql` in the SQL editor (or `npx supabase db push`).
2. Enable **Anonymous sign-ins** (Authentication → Providers) for the logged-out demo.
3. Run `supabase/tests/rls_isolation.sql`; it raises an error if one bank can see another bank's rows.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` locally and in Vercel. The service-role key goes only into Vercel's server-side environment variables, never into a `VITE_` variable.

### Tenant isolation

Every tenant-scoped table has `bank_id`. RLS policies compare it with `current_bank_id()`, derived from the signed-in user's profile. Bank branding (name, colours) is deliberately public so the demo can list banks. The demo backend applies the same filtering and is covered by `src/data/local/localRepository.test.ts`.

## AI integration

All AI calls go through `/api` so keys never reach the browser. The contract is `AiProvider` in `src/ai/contract.ts`.

No model is connected yet. `/api/ai/supervisor` uses the deterministic provider, which builds feedback only from the rubric scores, and every response carries `source: "deterministic"` so the UI can label it honestly. To connect a model, implement `AiProvider` with a server-side key from `process.env` and return it from `getProvider()` in `api/ai/supervisor.ts`.
