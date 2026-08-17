# Northline Roofing Estimator

[![Quality checks](https://github.com/Parthu-M/northline-roof-estimator/actions/workflows/ci.yml/badge.svg)](https://github.com/Parthu-M/northline-roof-estimator/actions/workflows/ci.yml)

A production-shaped, configuration-driven estimator and owner panel for Northline Roofing & Exteriors. Homeowners complete a mobile-first wizard and receive a server-calculated planning range; the owner can change public copy, questions, options, rates, and global modifiers without touching code or redeploying.

## Live application

- Public estimator: [northline-roof-estimator.vercel.app](https://northline-roof-estimator.vercel.app/)
- Owner panel: [northline-roof-estimator.vercel.app/admin](https://northline-roof-estimator.vercel.app/admin)
- Test login: `admin` / `roofing2026!`
- Source: [github.com/Parthu-M/northline-roof-estimator](https://github.com/Parthu-M/northline-roof-estimator)

## What is included

- Runtime database configuration: no roofing question, option, label, or rate is hardcoded in the customer UI.
- Server-only validation and pricing. The public configuration response deliberately strips pricing fields.
- Signed two-hour estimator sessions tied to immutable configuration versions.
- Atomic active-version pointer, so an owner save cannot leave the estimator without a valid configuration.
- Secure HTTP-only owner session, route guard, same-origin mutation checks, and login throttling.
- Lead storage with the exact question labels and option labels seen at submission time.
- Nontechnical owner editor for rates, multipliers, global modifiers, copy, visibility, contact labels, and new questions.
- Configuration history, searchable expandable leads, CSV export, and an optional outbound lead webhook.
- Idempotent migration of the supplied version 3 configuration and all three historical leads.
- Responsive, accessible loading, error, validation, empty, and success states.

## Architecture

This is a single Next.js 16 application using React 19, TypeScript, MongoDB, and Mongoose. The App Router serves both user interfaces and the REST API, which keeps deployment and cookie behavior simple while maintaining a strict server/client boundary.

```text
Browser
  ├─ Public wizard ── GET /api/config ───────────────┐
  │                 POST /api/estimate              │
  └─ Owner panel ─── authenticated /api/admin/* ────┤
                                                     ▼
                                  Next.js server routes + pricing engine
                                                     │
                                  immutable configs, active pointer, leads
                                                     ▼
                                                  MongoDB
```

The public config endpoint returns active questions in display order plus public business copy and a signed flow token. It does **not** return rates, modifiers, webhooks, locked flags, or pricing roles. When a homeowner submits, the API verifies the token, reloads that exact config version, validates every answer against it, calculates the range, snapshots human-readable answers, and stores the lead.

## Run locally from a clean clone

Prerequisites: Git, Node.js 20.9+, pnpm 11, and MongoDB. Docker Desktop is optional but provides the shortest MongoDB setup.

```bash
git clone https://github.com/Parthu-M/northline-roof-estimator.git
cd northline-roof-estimator
pnpm install
cp .env.example .env.local
docker compose up -d
pnpm seed
pnpm dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`. If MongoDB already runs locally, skip `docker compose up -d` and keep the example `MONGODB_URI`.

Open:

- Estimator: [http://localhost:3000](http://localhost:3000)
- Owner panel: [http://localhost:3000/admin](http://localhost:3000/admin)
- Health check: [http://localhost:3000/api/health](http://localhost:3000/api/health)

The API also performs the seed idempotently on first use, but running `pnpm seed` makes setup failures visible before the browser is opened.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection URI. Use a dedicated database in production. |
| `JWT_SECRET` | Yes | At least 32 random characters used to sign owner and estimator tokens. |
| `ADMIN_USERNAME` | Yes | Owner-panel test username. |
| `ADMIN_PASSWORD` | Yes | Owner-panel password; minimum eight characters. |
| `NEXT_PUBLIC_APP_URL` | No | Canonical application URL for operational tooling. |

Never commit `.env.local`. Production values belong in the hosting provider's encrypted environment settings.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server. |
| `pnpm build` | Create a production build and run Next.js type validation. |
| `pnpm start` | Serve the production build. |
| `pnpm lint` | Run ESLint with Next.js and TypeScript rules. |
| `pnpm typecheck` | Run strict TypeScript checking without output. |
| `pnpm test` | Run the calculation, configuration-boundary, and answer-snapshot tests. |
| `pnpm seed` | Idempotently import config v3 and the historical leads. |
| `pnpm smoke` | Test auth, persistence, config updates, mid-flow stability, pricing, and CSV against a running server. |

## API summary

| Method and route | Access | Behavior |
| --- | --- | --- |
| `GET /api/config` | Public | Active customer fields, public copy, and signed flow token; no rates. |
| `POST /api/estimate` | Public | Validates, calculates, stores lead, and attempts the configured webhook. |
| `POST /api/auth/login` | Public | Verifies credentials and sets a secure HTTP-only cookie. |
| `POST /api/auth/logout` | Owner | Clears the owner session. |
| `GET /api/admin/config` | Owner | Full active configuration for editing. |
| `PUT /api/admin/config` | Owner | Validates and atomically activates a new immutable version. |
| `GET /api/admin/config/history` | Owner | Version audit trail. |
| `GET /api/admin/leads` | Owner | Leads newest first, including answer snapshots. |
| `GET /api/admin/leads/export` | Owner | UTF-8 CSV export. |
| `GET /api/health` | Public | Application/database readiness check. |

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
# in another terminal
pnpm smoke
```

The smoke script temporarily changes the architectural-shingle rate from `$5.90` to `$7.00`, confirms a fresh public flow produces a higher result, confirms a previously opened flow still uses its original configuration, then restores `$5.90` as another version. Detailed results are in [`docs/VERIFICATION.md`](docs/VERIFICATION.md).

## Deployment

The application is designed for Vercel's Node.js runtime with a MongoDB Atlas connection. Set all required environment variables for Production and Preview, deploy, then verify `/api/health`, the public flow, owner auth, a rate edit, and lead visibility. Mongoose connections are cached across warm serverless invocations.

See [`DECISIONS.md`](DECISIONS.md) for assumptions, the formula, tradeoffs, seed handling, production questions, and next steps. See [`AI_LOG.md`](AI_LOG.md) for the required AI-use record.
