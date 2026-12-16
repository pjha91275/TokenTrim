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
