import { describe, expect, it } from "vitest";
import {
  calculateAuditSummary,
  calculateLineBreakdown,
  computePromptCachingSavings,
  computeRawTokenCost,
} from "../src/lib/cost-engine";
import { MODEL_BY_ID } from "../src/lib/models";
import { sanitizeWorkloadsForPublicStorage } from "../src/lib/storage";
import type { WorkloadLine } from "../src/lib/types";

describe("Deterministic Cost Engine", () => {
  it("1. calculates current monthly cost accurately from published per-token prices", () => {
    const gpt4o = MODEL_BY_ID["gpt-4o"];
    // 40,000 reqs * 3,000 in = 120M input tokens ($2.50/1M = $300)
    // 40,000 reqs * 350 out = 14M output tokens ($10.00/1M = $140)
    const raw = computeRawTokenCost(gpt4o, 120_000_000, 14_000_000);
    expect(raw).toBeCloseTo(440.0, 2);

    const line: WorkloadLine = {
      id: "t1",
      name: "Support Bot",
      provider: "openai",
      modelId: "gpt-4o",
      requestsPerMonth: 40_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 350,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    };

    const breakdown = calculateLineBreakdown(line);
    expect(breakdown.currentMonthlyCost).toBe(440);
  });

  it("2. respects per-task quality tiers and excludes unsuitable 3B models from coding", () => {
    const codingLine: WorkloadLine = {
      id: "t2",
      name: "Coding Assistant",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 20_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "code_generation",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    };

    const breakdown = calculateLineBreakdown(codingLine);
    expect(["ministral-3-3b", "llama-3.2-3b"]).not.toContain(
      breakdown.recommendedModelId
    );
    expect(breakdown.levers.downgradeSavings).toBeGreaterThan(0);

    // Must stay frontier keeps frontier tier only
    const frontierOnly = calculateLineBreakdown({
      ...codingLine,
      qualityRequirement: "must_stay_frontier",
    });
    expect(
      MODEL_BY_ID[frontierOnly.recommendedModelId].taskTiers.code_generation
    ).toBe("frontier");
  });

  it("3. computes prompt caching using provider cache rates and enforces min prefix threshold", () => {
    const opus = MODEL_BY_ID["claude-opus-5.5"];
    // Prefix 500 tokens/req < 1024 minCacheTokens => $0 caching savings
    const belowMin = computePromptCachingSavings(opus, 50_000_000, 1_000, 50);
    expect(belowMin.savings).toBe(0);

    // Prefix 2,000 tokens/req >= 1024 minCacheTokens => real savings with 1.25x write multiplier
    const aboveMin = computePromptCachingSavings(opus, 100_000_000, 4_000, 50);
    // 50M cached tokens: uncached = 50 * $4 = $200
    // cached = 50 * 0.95 * $0.20 ($9.50) + 50 * 0.05 * $4 * 1.25 ($12.50) = $22
    expect(aboveMin.savings).toBeCloseTo(178.0, 2);
  });

  it("4. applies batch pricing on post-cache spend and avoids double-counting deepseek off-peak", () => {
    const line: WorkloadLine = {
      id: "t4",
      name: "Nightly Summaries",
      provider: "openai",
      modelId: "gpt-6-luna",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 200,
      taskType: "summarisation",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 50,
      batchEligiblePct: 100,
    };

    const breakdown = calculateLineBreakdown(line);
    // Batch savings must be 50% of afterCachingCost, NOT 50% of currentMonthlyCost
    expect(breakdown.levers.batchSavings).toBeCloseTo(
      breakdown.afterCachingCost * 0.5,
      1
    );

    // DeepSeek off-peak model already has 50% off-peak rate, so batchDiscount === 0
    const offPeak = calculateLineBreakdown({
      ...line,
      provider: "deepseek",
      modelId: "deepseek-flash-offpeak",
      qualityRequirement: "cheapest_that_works",
    });
    if (offPeak.recommendedModelId === "deepseek-flash-offpeak") {
      expect(offPeak.levers.batchSavings).toBe(0);
    }
  });

  it("5. applies intelligent routing when staying on frontier/strong and $0 when already economy", () => {
    const frontierChat: WorkloadLine = {
      id: "t5-frontier",
      name: "Frontier Chat",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 50_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    };

    const frontierBreakdown = calculateLineBreakdown(frontierChat);
    expect(frontierBreakdown.routingAssumedSplitPct).toBe(35);
    expect(frontierBreakdown.levers.routingSavings).toBeGreaterThan(0);

    const economyExtraction: WorkloadLine = {
      ...frontierChat,
      id: "t5-econ",
      provider: "together",
      modelId: "llama-3.2-3b",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
    };

    const econBreakdown = calculateLineBreakdown(economyExtraction);
    expect(econBreakdown.levers.routingSavings).toBe(0);
  });

  it("6. NEVER double-counts levers even when caching and batch are both 100%", () => {
    const extremeLine: WorkloadLine = {
      id: "t6",
      name: "Maxed Levers Frontier Workload",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 10_000,
      avgOutputTokens: 1_000,
      taskType: "rag_qa",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 100,
      batchEligiblePct: 100,
    };

    const b = calculateLineBreakdown(extremeLine);

    const sumOfLevers =
      b.levers.downgradeSavings +
      b.levers.cachingSavings +
      b.levers.batchSavings +
      b.levers.routingSavings +
      b.levers.committedCapacitySavings;

    // Invariant 1: Sum of individual lever savings equals total reduction
    expect(sumOfLevers).toBeCloseTo(
      b.currentMonthlyCost - b.optimisedWithMeterlineCost,
      1
    );

    // Invariant 2: Total savings can never reach or exceed 100% of current cost
    expect(sumOfLevers).toBeLessThan(b.currentMonthlyCost);
    expect(b.optimisedWithMeterlineCost).toBeGreaterThan(0);

    // Invariant 3: Each sequential step is monotonically non-increasing
    expect(b.afterDowngradeCost).toBeLessThanOrEqual(b.currentMonthlyCost);
    expect(b.afterCachingCost).toBeLessThanOrEqual(b.afterDowngradeCost);
    expect(b.afterBatchCost).toBeLessThanOrEqual(b.afterCachingCost);
    expect(b.afterRoutingCost).toBeLessThanOrEqual(b.afterBatchCost);
    expect(b.optimisedWithMeterlineCost).toBeLessThanOrEqual(b.afterRoutingCost);
  });

  it("7. classifies >$1,000/mo savings as high_savings and <$50/mo as already_lean", () => {
    const highSummary = calculateAuditSummary([
      {
        id: "h1",
        name: "Enterprise Copilot",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 100_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 600,
        taskType: "code_generation",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 60,
        batchEligiblePct: 20,
      },
    ]);
    expect(highSummary.totalMonthlySavings).toBeGreaterThan(1000);
    expect(highSummary.tierClassification).toBe("high_savings");

    const leanSummary = calculateAuditSummary([
      {
        id: "l1",
        name: "Tiny Tagger",
        provider: "mistral",
        modelId: "mistral-small-4",
        requestsPerMonth: 10_000,
        avgInputTokens: 300,
        avgOutputTokens: 30,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 0,
        batchEligiblePct: 90,
      },
    ]);
    expect(leanSummary.totalMonthlySavings).toBeLessThan(50);
    expect(leanSummary.tierClassification).toBe("already_lean");
  });

  it("8. sanitizes workloads before public storage so only safe fields remain", () => {
    const dirty = [
      {
        id: "w1",
        name: "Bot",
        provider: "openai" as const,
        modelId: "gpt-4o",
        requestsPerMonth: 1000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        taskType: "chat" as const,
        qualityRequirement: "good_enough" as const,
        repeatedPrefixPct: 20,
        batchEligiblePct: 0,
        inferredFields: ["avgInputTokens"],
      },
    ];
    const clean = sanitizeWorkloadsForPublicStorage(dirty);
    expect(clean[0]).not.toHaveProperty("inferredFields");
    expect(clean[0].modelId).toBe("gpt-4o");
  });
});
