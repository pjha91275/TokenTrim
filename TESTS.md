# Automated Tests

TokenTrim uses **Vitest** to verify deterministic cost math, lever non-double-counting, business threshold logic, LLM JSON schema validation, and daily spend-cap enforcement.

## How to Run

```bash
npm test
```

For watch mode during development:

```bash
npm run test:watch
```

---

## Test Inventory (12 Automated Tests)

### 1. `tests/cost-engine.test.ts` (8 tests)
1. **Current monthly cost calculation** — Verifies `computeRawTokenCost` and `calculateLineBreakdown` against published GPT-4o rates (`$2.50` in / `$10.00` out per 1M tokens) for 40k requests × 3,000 input / 350 output tokens (`$440.00/mo`).
2. **Model downgrade & per-task quality guardrails** — Verifies `cheapest_that_works` recommends lower-cost eligible models while excluding `unsuitable` 3B edge models (`ministral-3-3b`, `llama-3.2-3b`) from `code_generation`, and verifies `must_stay_frontier` restricts options strictly to `frontier`-tier models.
3. **Prompt caching pricing & minimum prefix threshold** — Verifies `computePromptCachingSavings` returns `$0` when repeated prefix tokens/request fall below a model's `minCacheTokens` (e.g. `< 1,024` on Claude Opus 5.5) and accurately applies `cachedInputPer1M` + `cacheWriteMultiplier` (`1.25x` on Anthropic) when above threshold.
4. **Batch pricing & DeepSeek off-peak guard** — Verifies 50% batch discount applies strictly to `afterCachingCost` (not raw baseline cost) and verifies `deepseek-flash-offpeak` (`batchDiscount: 0`) does not double-count off-peak discounts.
5. **Intelligent routing split** — Verifies frontier/strong chat workloads apply a 35% routine-turn split toward an economy model, while workloads already on an economy model yield `$0` routing savings.
6. **Zero double-counting invariant** — Exercises a maxed-out workload (`100%` repeated prefix + `100%` batch eligible + `good_enough` routing on `gpt-6.3-astra`) and proves:
   - `downgrade + caching + batch + routing + committedCapacity === currentMonthlyCost - optimisedWithMeterlineCost`
   - Total savings stay strictly `< 100%` of baseline cost
   - Each sequential stage (`afterDowngradeCost`, `afterCachingCost`, `afterBatchCost`, `afterRoutingCost`, `optimisedWithMeterlineCost`) is monotonically non-increasing.
7. **Business threshold classification** — Verifies `>$1,000/mo` savings sets `tierClassification: "high_savings"` (surfacing Meterline) and `<$50/mo` sets `tierClassification: "already_lean"` (honest limited-savings path).
8. **Public storage sanitization** — Verifies `sanitizeWorkloadsForPublicStorage` strips client-only metadata (`inferredFields`) before persistence.

### 2. `tests/intake-validation.test.ts` (4 tests)
9. **Valid LLM JSON output & fence stripping** — Verifies `validateAndNormalizeIntakeJson` parses valid JSON (including markdown-fenced JSON), validates against `IntakeResponseSchema`, normalizes `modelId`, and preserves `inferredFields`.
10. **Malformed non-JSON LLM output fallback** — Verifies prose/non-JSON responses fail gracefully with `{ ok: false }` and a manual-fallback message.
11. **Schema-violating JSON rejection** — Verifies negative `requestsPerMonth` and invalid `taskType` enums are rejected by Zod validation.
12. **Daily LLM spend ceiling enforcement** — Verifies `getDailyLlmSpendCapUsd()` hard-clamps `DAILY_LLM_SPEND_CAP_USD` at `<= $5.00/day` even if overridden higher in environment variables.
