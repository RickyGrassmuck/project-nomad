# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Project N.O.M.A.D. (Node for Offline Media, Archives, and Data) is an offline-first knowledge and education server. It orchestrates 8+ containerized services (Ollama, Qdrant, Kiwix, Kolibri, ProtoMaps, CyberChef, MySQL, Redis) and provides a web UI to manage them. The application is intentionally designed without authentication — it's meant for local network / air-gapped deployments.

## Development Commands

All commands run from the `admin/` directory:

```bash
npm run dev          # Dev server with HMR (Vite + AdonisJS)
npm run build        # Production build (TypeScript + Vite assets)
npm run lint         # ESLint
npm run format       # Prettier
npm run typecheck    # TypeScript type-check (no emit)
npm run test         # Run test suite (minimal — mostly placeholder)
```

Queue workers (run separately from the dev server):
```bash
npm run work:downloads        # Process download jobs
npm run work:model-downloads  # Process model download jobs
npm run work:benchmarks       # Process benchmark jobs
npm run work:all              # All queues
```

Database migrations:
```bash
node ace migration:run        # Apply pending migrations
node ace migration:rollback   # Roll back last batch
```

## Architecture

**Stack:** AdonisJS 6 (TypeScript/Node.js) backend + React 19 + Inertia.js frontend. MySQL via Lucid ORM. BullMQ + Redis for async job queues. TailwindCSS 4 for styling. Vite for asset bundling.

**Key directories inside `admin/`:**

- `app/controllers/` — HTTP controllers; thin layer that delegates to services
- `app/services/` — Business logic. The heaviest files are `docker_service.ts` (Docker orchestration), `rag_service.ts` (vector embeddings + semantic search), `benchmark_service.ts`, and `system_service.ts`
- `app/jobs/` — BullMQ job classes (downloads, embeddings, benchmarks)
- `app/models/` — Lucid ORM models (chat sessions, benchmarks, KV store, installed resources)
- `inertia/pages/` — React page components (one per route, rendered server-side via Inertia)
- `inertia/components/` — Shared React components
- `start/routes.ts` — All HTTP routes defined here
- `database/migrations/` — Schema migration files

**Request flow:** HTTP → Controller → Service → DB/Queue → Inertia response (props passed to React page component)

**Real-time updates** use AdonisJS Transmit (WebSockets/SSE) for live UI feedback during long-running operations.

**Content collections** (`collections/` at repo root) are JSON files that define available Kiwix packages, maps, and Wikipedia content — referenced by the services layer.

## Commits & Releases

Use conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, etc.) — semantic-release reads these to determine version bumps and generate release notes. Release notes are maintained in `admin/docs/release-notes.md` and finalized before publishing via the `release.yml` GitHub Actions workflow.

## Environment

Copy `admin/.env.example` to `admin/.env`. Key variables:
- `DB_HOST` / `DB_PORT` — MySQL connection
- `REDIS_HOST` / `REDIS_PORT` — Redis for queues
- `NOMAD_STORAGE_PATH` — Where downloaded content is stored (default: `/opt/project-nomad/storage`)
- `NODE_ENV` — `development` uses SQLite; `production` requires MySQL
