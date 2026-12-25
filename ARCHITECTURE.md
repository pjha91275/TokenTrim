# Architecture — TokenTrim by Meterline

## System Diagram

```mermaid
flowchart LR
  U["Visitor (Browser / Mobile)"] -->|"Plain-English text"| IntakeAPI["POST /api/intake"]
  U -->|"Edit & persist workloads (localStorage)"| ClientEngine["Deterministic Cost Engine (src/lib/cost-engine.ts)"]
  IntakeAPI -->|"IP Rate Limit + Daily <=$2 Spend Cap"| Abuse["Abuse Guard (src/lib/abuse.ts)"]
  Abuse -->|"Allowed"| Gemini["Google Gemini API (10s Timeout, JSON mode)"]
  Gemini -->|"Raw JSON"| Zod["Zod Schema + Catalog Normalizer"]
  Zod -->|"Editable lines + inferredFields"| U
  Abuse -->|"Cap hit / timeout / error"| Fallback["Manual Form Fallback"]
  Fallback --> U

  U -->|"Submit email + workloads"| ReportsAPI["POST /api/reports"]
  ReportsAPI -->|"Honeypot + IP Rate Limit"| ServerEngine["Server Re-calculation (cost-engine.ts)"]
  ServerEngine -->|"Strip PII -> Report table + Lead table"| Postgres["PostgreSQL + Prisma"]
  ReportsAPI -->|"Transactional link email"| Brevo["Brevo Transactional Email API"]
  ReportsAPI -->|"Return /r/[id]"| U

  Share["Public Visitor / Social Crawler"] -->|"GET /r/[id]"| PublicPage["Public Report Page (PII stripped)"]
  Share -->|"og:image / twitter:image"| OG["Dynamic OG PNG (next/og ImageResponse)"]
  PublicPage -->|"Select Report only (no Lead join)"| Postgres
  OG -->|"Select Report only"| Postgres
```

## Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI Assist):** The visitor enters a plain-English description (max 2,000 chars) or skips straight to the manual workload editor. Clicking "Extract Fields with AI" posts to `POST /api/intake`.
2. **Validation & Review Gate:** `POST /api/intake` enforces IP rate limits and the daily spend cap, calls Gemini with a 10-second `AbortController` timeout, validates output against `IntakeResponseSchema` (Zod), and returns structured `WorkloadLine[]` with `inferredFields[]`. The UI renders every extracted field in editable form inputs with amber `"Inferred"` badges **before** calculating costs. If AI fails, times out, hits the cap, or is toggled off, the user lands smoothly in the manual form.
3. **Client-Side Persistence & Deterministic Calculation:** Form state syncs to `localStorage` (`tokentrim:audit-state:v1`) across reloads. Clicking **Calculate Cost Breakdown** runs `calculateAuditSummary(workloads)` purely deterministically in TypeScript:
   - **Step 1 — Model Downgrade:** Selects the lowest-cost model whose per-task quality tier meets `qualityRequirement`.
   - **Step 2 — Prompt Caching:** Applies the *recommended* model's real cache-read/write rates to `repeatedPrefixPct` (respecting `minCacheTokens` and assuming 95% cache hit / 5% cold write).
   - **Step 3 — Batch Pricing:** Applies the active model's `batchDiscount` (50%, or 0% if already an off-peak model) strictly to `afterCachingCost * (batchEligiblePct / 100)`.
   - **Step 4 — Intelligent Routing:** If the active model is `frontier` or `strong`, routes 35% of routine turns (20% for coding/agentic) to the cheapest verified `economy` model on `afterBatchCost`.
   - **Step 5 — Meterline Committed Capacity:** Applies Meterline's flat 20% committed discount on remaining spend (`afterRoutingCost * 0.20`).
4. **Lead Capture & Public Share Link:** After viewing results, the user enters an email (plus optional company, role, spend band) via `POST /api/reports`. The server **recomputes** the audit deterministically from `workloads`, stores the anonymized audit in `Report` and PII separately in `Lead`, emails the `/r/[id]` link via Brevo, and returns the URL.
5. **Public Report & OG Card:** `/r/[id]` queries only the `Report` table (`select` without `Lead`), rendering the audit and a dynamic 1200×630 PNG OG image via `next/og` (`ImageResponse`).

## Stack Choices & Justification
- **Next.js 16 App Router + TypeScript:** Single full-stack deployable on Vercel with Server Components, Route Handlers, built-in `next/og` `ImageResponse` for dynamic Open Graph images, and end-to-end strict TypeScript types shared between the deterministic cost engine, API validators, and UI.
- **Tailwind CSS v4 (No Prebuilt Templates):** Keeps CSS bundle tiny for mobile Lighthouse Performance (>=85) while enforcing custom typography, tabular numerals, and accessible contrast (>=90).
- **PostgreSQL + Prisma:** Clean relational separation between public `Report` snapshots and private `Lead` records (`@relation`), ensuring public routes cannot accidentally serialize PII. Includes a graceful local fallback store when `DATABASE_URL` is absent in local/CI environments.
- **Google Gemini (`gemini-2.5-flash`) via Server-Side Fetch:** Fast structured JSON extraction (`responseMimeType: "application/json"`) with zero client bundle SDK overhead or leaked keys.
- **Vitest:** Sub-second test execution for the deterministic cost engine and Zod intake validators.

## Bounding LLM Cost and Latency
- **Input Cap:** `description` is strictly capped at **2,000 characters** in both UI and Zod route validation.
- **Timeout:** Every Gemini call uses an `AbortController` set to **10,000 ms**; timeouts trigger immediate fallback to the manual form.
- **Per-IP Rate Limit:** `10` AI intake calls per hour per hashed IP (`RateLimitBucket` table / sliding window) and `8` report saves per 15 minutes per hashed IP.
- **Hard Daily Spend Cap:** `DAILY_LLM_SPEND_CAP_USD` defaults to **$2.00/day** and is hard-clamped in code (`Math.min(5.0, ...)`) so a visitor can **never** exceed the $5/day limit. Every call logs conservative token cost to `DailyLlmUsage`; once hit, `/api/intake` returns HTTP `429` with `fallbackToManual: true`.

## Scaling to 10,000 Reports per Day
At 10,000 reports/day (~7 reports/min average, ~40–60 req/min peak):
1. **Distributed Rate Limiting & Caching:** Move `RateLimitBucket` and `DailyLlmUsage` from Postgres row updates to **Upstash Redis** (atomic `INCR` + `EXPIRE`) to avoid database write contention, and cache identical plain-English intake hashes for 24h in Redis to cut LLM spend by ~30–40%.
2. **Async Email & Queueing:** Offload `sendReportEmail` to a background queue (e.g., Upstash QStash or Vercel Queue) so `POST /api/reports` responds in <50ms without waiting on Brevo API latency.
3. **Read Replicas & CDN Caching for `/r/[id]`:** Because saved public reports are immutable snapshots, serve `/r/[id]` and `/r/[id]/opengraph-image` with aggressive `Cache-Control: public, s-maxage=86400, stale-while-revalidate` at the CDN edge, reducing Postgres read load by >95%.
4. **Database Connection Pooling:** Enable PgBouncer / Prisma Accelerate or Neon's pooled connection string so serverless function concurrency spikes never exhaust Postgres `max_connections`.
