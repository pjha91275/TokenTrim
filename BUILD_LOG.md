# Build Log

One entry per day across the 6-day assignment window (December 15–21, 2026).

## Day 1 — 2026-12-15
**Hours worked:** 4.5
**Shipped today:**
- Named the product **TokenTrim** (by Meterline) and initialized the Next.js 16 + TypeScript + Tailwind CSS v4 + Prisma + Vitest project foundation.
- Designed the PostgreSQL relational schema (`prisma/schema.prisma`) separating public `Report` snapshots from private `Lead` records, plus `DailyLlmUsage` and `RateLimitBucket` tables for cost and abuse protection.
- Researched official December 2026 token pricing, prompt caching rules, and batch discounts across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, Together AI open-weight models) and documented every source URL in `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
- Implemented strict TypeScript/Zod domain types (`src/lib/types.ts`) and the 19-model catalog (`src/lib/models.ts`) with per-task quality tiers (`frontier`, `strong`, `economy`, `unsuitable`).
**Learned:** Next.js 16 enables `cacheComponents: true` by default and Prisma requires `serverExternalPackages` in `next.config.ts` so Turbopack does not bundle/symlink `@prisma/client`. Also found that DeepSeek consolidated to `deepseek-v4-pro` and `deepseek-flash` with a 50% off-peak window that must be modeled carefully to avoid double-counting batch discounts.
**Stuck on:** `vitest@5` requires `vite` installed explicitly alongside `@types/node@^24`; resolved in `package.json`.
**Tomorrow:** Implement Plain-English AI intake (`POST /api/intake`) with Gemini JSON schema validation, daily spend-cap guard, manual fallback, and `PROMPTS.md`, plus start Customer Conversation #1.

## Day 2 — 2026-12-16
**Hours worked:** 5.0
**Shipped today:**
- Implemented Plain-English workload extraction (`src/lib/intake.ts` & `src/app/api/intake/route.ts`) using server-side Gemini JSON mode (`gemini-2.5-flash`) with a 10-second `AbortController` timeout and strict Zod schema validation (`IntakeResponseSchema`).
- Built `validateAndNormalizeIntakeJson` to strip accidental markdown fences, normalize model IDs against `MODEL_CATALOG`, preserve `inferredFields[]` for user review before calculation, and fall back gracefully to manual entry on parse or upstream failures.
- Added abuse and cost safety guards (`src/lib/abuse.ts` & `src/lib/prisma.ts`): 2,000-char input limit, SHA-256 IP sliding-window rate limiter (`10 req/hr`), and hard `<= $5.00/day` daily LLM spend ceiling (`DAILY_LLM_SPEND_CAP_USD`, defaulted to `$2.00/day`).
- Added workload presets (`src/components/Presets.ts`), `.env.example`, and full prompt documentation (`PROMPTS.md`).
**Learned:** Early intake tests showed LLMs emitting `null` for unstated token counts or guessing tiny token lengths for "long system prompt"; adding explicit per-task heuristics and `inferredFields` tracking fixed schema rejections without hiding assumptions from users.
**Stuck on:** Ensuring rate-limit and spend-cap tracking work seamlessly both against PostgreSQL in production and in-memory when `DATABASE_URL` is omitted locally.
**Tomorrow:** Commit the deterministic cost engine (`src/lib/cost-engine.ts`), interactive workload UI with `localStorage` persistence, results dashboard, savings chart, and `ARCHITECTURE.md`.

## Day 3 — 2026-12-17
**Hours worked:** 0
**Shipped today:** Step-away day; coding resumed right after midnight on December 18.
**Learned:** Taking a short break kept the cost-engine review sharp instead of rushing through lever interaction edge cases late at night.
**Stuck on:** N/A
**Tomorrow:** Ship the deterministic cost engine, interactive workload builder, results dashboard, and system architecture doc.

## Day 4 — 2026-12-18
**Hours worked:** 8.0
**Shipped today:**
- Implemented the deterministic cost engine (`src/lib/cost-engine.ts`) executing optimization levers sequentially (`Model Downgrade -> Prompt Caching on recommended model -> Batch Pricing -> Intelligent Routing -> Meterline 20% Committed Capacity`) so discounts never double-count.
- Added task-specific quality guardrails (`isTierEligible`), model comparison rankings (`topThreeOptions`), and business threshold logic (`>$1,000/mo` Meterline callout vs. `<$50/mo` honest lean-stack notice).
- Built the interactive frontend (`src/components/TokenTrimApp.tsx`, `ResultsDashboard.tsx`, `SavingsChart.tsx`, `LeadCaptureForm.tsx`, `src/app/page.tsx`, `layout.tsx`, `globals.css`) with `useSyncExternalStore` `localStorage` persistence, amber `Inferred` field badges, AI On/Off toggle, and accessible SVG/CSS stacked savings charts.
- Wired PostgreSQL/Prisma persistence with local dev fallback (`src/lib/storage.ts`), Resend transactional report emails (`src/lib/email.ts`), server-recomputed `POST /api/reports`, `GET /api/reports/[id]`, and `GET /api/health`.
- Built public shareable report pages (`src/app/r/[id]/page.tsx`, `PublicReportHeader.tsx`) with strict PII stripping (`Report` vs. `Lead` isolation) and dynamic 1200×630 PNG Open Graph cards (`src/app/r/[id]/opengraph-image.tsx`).
- Wrote `ARCHITECTURE.md`, `GTM.md`, and `UNIT_ECONOMICS.md`.
**Learned:** Satori (`next/og`) requires explicit `display: "flex"` on any `<div>` containing multiple child nodes or mixed text/expression interpolations, and Next.js 16 `cacheComponents` requires wrapping dynamic `params` DB reads inside `<Suspense>` boundaries.
**Stuck on:** Satori initially threw `failed to pipe response` on `/r/[id]/opengraph-image` due to bare text expressions inside `<div>`; caught via live production server testing and fixed with single template-string children + `display: "flex"`.
**Tomorrow:** Push the Vitest automated test suite (`tests/`), GitHub Actions CI (`.github/workflows/ci.yml`), `TESTS.md`, `METRICS.md`, `LANDING_COPY.md`, and conduct remaining customer conversations.

## Day 5 — 2026-12-19
**Hours worked:** 3.5
**Shipped today:**
- Added 12 automated Vitest tests across `tests/cost-engine.test.ts` (8 tests verifying pricing math, task-specific quality guardrails, prompt caching thresholds, DeepSeek off-peak batch handling, routing splits, zero double-counting invariant, high/lean thresholds, and PII sanitization) and `tests/intake-validation.test.ts` (4 tests verifying valid LLM JSON normalization, malformed output fallback, Zod schema rejection, and the hard `<= $5.00/day` spend cap).
- Configured GitHub Actions CI (`.github/workflows/ci.yml`) to run `npm ci`, `prisma generate`, `npm run lint`, `npm run typecheck`, and `npm test` on every push to `main`.
- Completed `TESTS.md`, `METRICS.md` (North Star `QSR/week` and instrumentation triggers), and `LANDING_COPY.md` (hero, subheadline, labeled mocked social proof, and 5 FAQs).
**Learned:** Testing the cost engine with 100% caching + 100% batching + routing simultaneously proved the invariant that sequential lever application always keeps `optimisedWithMeterlineCost > 0` and exact lever sums equal total reduction.
**Stuck on:** None on CI; keeping final customer interview notes (`CUSTOMER_CONVERSATIONS.md`), `RETRO.md`, and production Vercel URL + Lighthouse screenshots for Day 6 wrap-up.
**Tomorrow:** Finalize real customer interviews in `CUSTOMER_CONVERSATIONS.md`, verify Vercel production deployment + mobile Lighthouse scores, add 3+ screenshots + demo video link to `README.md`, and complete `RETRO.md`.
