# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Polittalk-Watcher** — A tool that automatically crawls, analyzes, and visualizes German political talk shows (Lanz, Illner, Miosga, Maischberger, Hart aber Fair, Pinar Atalay, Phoenix Runde, etc.). It tracks guest appearances, party representation, and discussed topics.

## Commands

### Development
```bash
# Run frontend dev server (port 3000)
npm run frontend
# or from frontend/ directory:
cd frontend && npm run dev

# Run linting + TypeScript check
npm run test-frontend
# or individually:
cd frontend && npm run lint
cd frontend && npm run ts-check

# Run jest tests
cd frontend && npm run test

# Production build
cd frontend && npm run build
```

### Package Manager
Yarn 4.9.2 is used. Use `yarn` commands inside `frontend/` or `backend/` directories.

## Architecture

### Active vs. Deprecated
- **`frontend/`** — The active UI application (Next.js 16 App Router). All new UI development happens here. It contains **no crawling code** — do not add crawlers here.
- **`backend/`** — The active crawler backend, deployed to Google Cloud Run. All crawling logic lives here.

### Data Flow
```
ZDF/ARD/RTL Mediathek websites
  → Puppeteer crawlers (backend/src/crawler/*.ts) — hosted on Cloud Run
  → Guest extraction + abgeordnetenwatch.de API validation
  → AI topic classification (Gemini / local LM Studio)
  → Supabase PostgreSQL
  → Next.js API routes (/api/politics, etc.)
  → React dashboard UI
```

### Frontend Structure (`frontend/`)

**API Routes** (`frontend/app/api/`):
- `/api/politics` — Main data query endpoint (GET). Protected by `POLITICS_API_KEY`.
- `/api/threads-bot/`, `/api/embed-documents/` — Automation endpoints.

**Middleware** (`frontend/proxy.ts`): API key auth and HTTP method validation. Applied to `/api/politics`, `/api/threads-bot/*`, `/api/embed-documents/*` routes.

**UI Pages** (`frontend/app/`): German-language routes — `uebersicht/` (overview dashboard), `politiker/` (politicians table), `parteien/` (party stats), `sendungen/` (episodes), `politische-themen/` (topics), `politiker-rankings/` (rankings).

**Key libs**:
- `lib/supabase.ts` / `lib/supabase-server-utils.ts` — Database client
- `lib/ai-utils.ts` — Gemini / LM Studio integration for topic classification
- `types.ts` — Central TypeScript type definitions

### Database (Supabase PostgreSQL)
Main tables: `tv_show_politicians` (guest appearances), `show_links` (episode URLs).

Topics use two taxonomies, chosen by `episode_date`:
- **Until 2026-12-31** (read-only archive): `tv_show_episode_political_areas` → `political_area` (T1–T7).
- **From 2027-01-01**: `tv_show_episode_topics` → `political_topic` (31 fixed subtopics) → `political_topic_group` (9 groups). The source of truth is `backend/src/lib/topics.ts`; `frontend/lib/topics.ts` must stay an identical copy (enforced by a test), and changes also need a migration in `supabase/migrations/`.

Crawlers store topics only via `classifyAndStoreTopics` (`backend/src/lib/topic-classifier.ts`), which picks the right taxonomy.

### Automation (GitHub Actions)
- **`crawl-weekly.yml`** — Calls the backend `GET /api/crawl/all` (Cloud Run, `BACKEND_URL`) every Monday at 2 AM UTC
- **`threads-weekly.yml` / `threads-monthly.yml`** — Posts stats to Threads social media
- **`nightly-embed.yml`** — Nightly document embedding for AI search
- **`deploy-cloud-run.yml`** — Deploys backend Docker image to Google Cloud Run (triggered on backend changes to main)

## Environment Variables

Frontend (`.env.local`):
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_POLITICS_API_KEY
CRAWL_API_KEY
GEMINI_API_KEY
BLUESKY_USERNAME
BLUESKY_PASSWORD
```

## Key Conventions

- All crawler files (`backend/src/crawler/*.ts`) follow the same pattern: fetch episode list → for each episode, extract guests → validate against abgeordnetenwatch → classify topics via AI → upsert to Supabase.
- The frontend uses Next.js App Router with server components where possible; client components are marked `"use client"`.
- TailwindCSS v4 with shadcn/ui components (in `components/ui/`).
- German is used for route names, UI labels, and most comments/variable names related to show names or political topics.
