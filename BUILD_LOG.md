# Build log

## Model

- **Course model used to build Argent:** Claude Opus 5.5 (`claude-opus-5-5`), through Claude Code in the Claude desktop app.
  It wrote the code, the database migrations and the tests, set up Supabase and deployed to Vercel, with a human directing and reviewing each step.
- **AI inside the product:** no AI model is connected to the live app. Post-challenge feedback comes from a rule-based
  "supervisor" (`src/ai/deterministic.ts`) behind the same contract a model would use (`src/ai/contract.ts`, `api/ai/supervisor.ts`).
  Setting `ANTHROPIC_API_KEY` on the server is the place to connect one later; the key would never reach the browser.

## Where the user sees it

- **Feedback after each challenge:** open the demo at https://argent-software.vercel.app/demo, pick a module, submit a challenge.
  The result screen (`/app/challenge/<id>`) shows the score, the rubric breakdown and the supervisor's feedback. That feedback is
  the rule-based output described above, not a model.
- **Course structure:** the course model (specialisations → modules → challenges → rubric criteria, in `src/content/`) is what
  employees see on *My training* (`/app`) and each module page (`/app/module/<id>`). Managers see the same structure as the
  competency grid on *Team* (`/app/team`) and switch modules on or off in *Studio* (`/app/studio`).

## Milestones

1. Scaffold: Vite, React 19, TypeScript, Tailwind v4, Supabase with Row Level Security, Vercel.
2. Training modules (investment, risk, retail, corporate) with data-driven challenges and rubric scoring; 61 unit tests.
3. Employee dashboard (XP, levels, leaderboard), manager team analytics, Configuration Studio (branding and modules per bank).
4. Accounts: platform owner, client banks, invite links, separate manager and employee seat limits, all enforced in Postgres.
5. Landing page, instant public demo, sign-in for clients, owner board to add and edit banks, privacy policy.
6. End-to-end check of the account rules against the live database with throwaway accounts (47 checks), then cleanup.
