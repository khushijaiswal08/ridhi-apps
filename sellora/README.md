# The new Sellora — side by side with today's

Today's Sellora keeps running exactly as it is: the page from `Pricing-App/`, the backend in `Pricing-API/` (Apps Script).
This folder is its replacement, built **next to it**, one route at a time. Nothing here changes the live Sellora.

**Step 1 (this commit): foundation only.** No module code is ported. The new page is a copy of Pricing-App's and calls
Apps Script for every route, exactly as today. The new backend answers `/health`; every Apps Script route answers
`501 {"ok":false,"error":"not ported yet"}`.

```
sellora/
  frontend/     the page: a one-way copy of Pricing-App/src, its own build, a per-route backend switch, nginx
  backend/      Node 24 + TypeScript (strict) + Fastify: the same door as Code.gs, core pieces, six empty modules
  supabase/     database migrations (schema "sellora")
  tools/        parity.ts (Apps Script answer vs new answer), check-ownership.js
  infra/        docker-compose.yml: frontend :8081, backend :3000
  docs/         architecture, migration plan, runbook, work split, ownership (who owns every file, route, store, timer)
  .env.example  every setting by NAME (copy to .env, which git ignores)
```

## Run it

**With Docker Desktop**

```
cd sellora
docker compose -f infra/docker-compose.yml up --build
```

Page: <http://localhost:8081>. Backend: <http://localhost:3000/health>. Ctrl+C stops both.

**Without Docker** (Node 24)

```
cd sellora
npm ci
npm ci --prefix backend
npm run dev:backend        # terminal 1 → http://localhost:3000/health   (Ctrl+C stops it)
npm run dev:frontend       # terminal 2 → http://localhost:8081          (Ctrl+C stops it)
```

Sign in as on the live Sellora: the page uses the same Firebase project and reads the Apps Script address and key
from Firestore `config/api`, as today. Settings for the backend are optional in Step 1: copy `.env.example` to `.env`
and fill in only what you need.

## Check it

```
npm run lint          # ESLint on everything written here (not on the copy of Pricing-App)
npm run typecheck     # TypeScript strict
npm test              # backend tests, the copied Pricing-App suites on the copy, the ownership check
```

## Keep the copy fresh

Pricing-App stays the live source until Step 4. To bring its changes over:

```
node frontend/scripts/sync-from-pricing-app.js     # prints what it copied
node frontend/scripts/assemble.js
```

It never writes into Pricing-App. Read [docs/migration-plan.md](docs/migration-plan.md) before moving a route.
