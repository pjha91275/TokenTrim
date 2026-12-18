import { MODEL_CATALOG, getModelOrFallback } from "./models";
import type {
  CostAuditSummary,
  LineCostBreakdown,
  ModelOptionComparison,
  ModelSpec,
  QualityRequirement,
  TaskQualityTier,
  TaskType,
  WorkloadLine,
} from "./types";

/**
 * Meterline committed-use capacity flat discount on top of self-serve list pricing.
 * Explicit assignment constant: 20% off remaining spend.
 */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/**
 * Thresholds from specification:
 * - > $1,000/month: surface Meterline prominently
 * - < $50/month: honest "already lean" message
 */
export const HIGH_SAVINGS_MONTHLY_THRESHOLD = 1000;
export const LOW_SAVINGS_MONTHLY_THRESHOLD = 50;

/**
 * Assumed cache hit rate on the repeated prefix when prompt caching is enabled.
 * 95% cache read + 5% cache write (to account for TTL expiry / cold worker warmups).
 */
const ASSUMED_CACHE_HIT_RATE = 0.95;

/**
 * Assumed routing split for workloads running on frontier/strong models:
 * - 20% easy/boilerplate turns for coding & multi-step agents
 * - 35% easy/routine turns for chat, RAG, summarisation, extraction
 */
export function getAssumedRoutingSplit(taskType: TaskType): number {
  if (taskType === "code_generation" || taskType === "agentic_multistep") {
    return 0.2;
  }
  return 0.35;
}

const QUALITY_TIER_RANK: Record<TaskQualityTier, number> = {
  frontier: 3,
  strong: 2,
  economy: 1,
  unsuitable: 0,
};

export function isTierEligible(
  modelTier: TaskQualityTier,
  requirement: QualityRequirement
): boolean {
  if (modelTier === "unsuitable") return false;
  if (requirement === "must_stay_frontier") {
    return modelTier === "frontier";
  }
  if (requirement === "good_enough") {
    return modelTier === "frontier" || modelTier === "strong";
  }
  // cheapest_that_works: any non-unsuitable tier (frontier, strong, economy)
  return true;
}

export function computeRawTokenCost(
  model: ModelSpec,
  monthlyInputTokens: number,
  monthlyOutputTokens: number
): number {
  return (
    (monthlyInputTokens / 1_000_000) * model.inputPer1M +
    (monthlyOutputTokens / 1_000_000) * model.outputPer1M
  );
}

/**
 * Computes prompt caching savings on the GIVEN model (never on a replaced model).
 * Uses each provider's real cachedInputPer1M + cacheWriteMultiplier, assuming 95% hit rate
 * on the repeated prefix portion.
 */
export function computePromptCachingSavings(
  model: ModelSpec,
  monthlyInputTokens: number,
  avgInputTokens: number,
  repeatedPrefixPct: number
): { savings: number; rationale: string } {
  if (repeatedPrefixPct <= 0 || model.cachedInputPer1M === null) {
    return {
      savings: 0,
      rationale:
        model.cachedInputPer1M === null
          ? `${model.name} does not offer discounted prompt prefix caching on this endpoint.`
          : "No repeated prefix percentage specified (0%), so caching savings are $0.",
    };
  }

  const repeatedPrefixTokensPerReq = avgInputTokens * (repeatedPrefixPct / 100);
  if (model.minCacheTokens > 0 && repeatedPrefixTokensPerReq < model.minCacheTokens) {
    return {
      savings: 0,
      rationale: `Repeated prefix is ~${Math.round(repeatedPrefixTokensPerReq)} tokens/req, below ${model.name}'s ${model.minCacheTokens}-token minimum cache threshold.`,
    };
  }

  const cachedTokensTotal = monthlyInputTokens * (repeatedPrefixPct / 100);
  const uncachedCost = (cachedTokensTotal / 1_000_000) * model.inputPer1M;
  const readCost =
    ((cachedTokensTotal * ASSUMED_CACHE_HIT_RATE) / 1_000_000) *
    model.cachedInputPer1M;
  const writeCost =
    ((cachedTokensTotal * (1 - ASSUMED_CACHE_HIT_RATE)) / 1_000_000) *
    model.inputPer1M *
    model.cacheWriteMultiplier;

  const effectiveCachedCost = readCost + writeCost;
  const savings = Math.max(0, uncachedCost - effectiveCachedCost);

  const discountPct = Math.round((1 - effectiveCachedCost / Math.max(uncachedCost, 1e-9)) * 100);
  return {
    savings,
    rationale: `Caching ${repeatedPrefixPct}% repeated prefix at $${model.cachedInputPer1M}/1M read (95% hit, 5% write @ ${model.cacheWriteMultiplier}x) cuts prefix cost by ~${discountPct}%.`,
  };
}

/**
 * Finds the cheapest economy (or strong if no economy exists) model eligible for routing
 * easy requests away from a frontier/strong primary model.
 */
function findRoutingTargetModel(
  primaryModel: ModelSpec,
  taskType: TaskType,
  monthlyInputTokens: number,
  monthlyOutputTokens: number
): ModelSpec | null {
  const primaryTier = primaryModel.taskTiers[taskType];
  // Only route when the primary model is frontier or strong; if already economy, routing yields $0.
  if (primaryTier !== "frontier" && primaryTier !== "strong") {
    return null;
  }

  const candidates = MODEL_CATALOG.filter((m) => {
    if (m.id === primaryModel.id) return false;
    const tier = m.taskTiers[taskType];
    if (tier === "unsuitable") return false;
    return QUALITY_TIER_RANK[tier] < QUALITY_TIER_RANK[primaryTier];
  });

  if (candidates.length === 0) return null;

  candidates.sort(
    (a, b) =>
      computeRawTokenCost(a, monthlyInputTokens, monthlyOutputTokens) -
      computeRawTokenCost(b, monthlyInputTokens, monthlyOutputTokens)
  );

  const cheapest = candidates[0];
  const primaryRaw = computeRawTokenCost(
    primaryModel,
    monthlyInputTokens,
    monthlyOutputTokens
  );
  const targetRaw = computeRawTokenCost(
    cheapest,
    monthlyInputTokens,
    monthlyOutputTokens
  );
  return targetRaw < primaryRaw ? cheapest : null;
}

function formatTierLabel(tier: TaskQualityTier): string {
  switch (tier) {
    case "frontier":
      return "Frontier";
    case "strong":
      return "Strong";
    case "economy":
      return "Economy";
    case "unsuitable":
      return "Unsuitable";
  }
}

function buildTradeoffNote(
  candidate: ModelSpec,
  current: ModelSpec,
  taskType: TaskType
): string {
  if (candidate.id === current.id) {
    return "Your current baseline model for this workload.";
  }
  const candTier = candidate.taskTiers[taskType];
  const currTier = current.taskTiers[taskType];
  const sameProvider = candidate.provider === current.provider;
  const providerNote = sameProvider
    ? "Same-provider switch (minimal SDK friction)."
    : `Cross-provider switch to ${candidate.providerLabel}.`;

  if (QUALITY_TIER_RANK[candTier] >= QUALITY_TIER_RANK[currTier]) {
    return `${formatTierLabel(candTier)} tier parity at lower token rates. ${providerNote}`;
  }
  return `Steps down from ${formatTierLabel(currTier)} to ${formatTierLabel(candTier)} tier for this task. ${providerNote}`;
}

/**
 * Deterministic cost audit for a single workload line.
 *
 * Strict sequential lever ordering prevents double-counting:
 *   1. Model Downgrade (baseline -> cheapest eligible model for task & quality req)
 *   2. Prompt Caching (applied ONLY to the recommended model's repeated input prefix)
 *   3. Batch Pricing (applied ONLY to the remaining post-cache cost * batchEligiblePct)
 *   4. Intelligent Routing (applied ONLY to remaining post-batch cost * easySplitPct)
 *   5. Meterline Committed Capacity (flat 20% off remaining post-routing spend)
 */
export function calculateLineBreakdown(line: WorkloadLine): LineCostBreakdown {
  const currentModel = getModelOrFallback(line.modelId, line.provider);
  const monthlyInputTokens = line.requestsPerMonth * line.avgInputTokens;
  const monthlyOutputTokens = line.requestsPerMonth * line.avgOutputTokens;

  // Step 0: Current baseline monthly cost (uncached, non-batched, single-model)
  const currentMonthlyCost = computeRawTokenCost(
    currentModel,
    monthlyInputTokens,
    monthlyOutputTokens
  );

  // Step 1: Model Downgrade
  const eligibleModels = MODEL_CATALOG.filter((m) =>
    isTierEligible(m.taskTiers[line.taskType], line.qualityRequirement)
  ).sort((a, b) => {
    const diff =
      computeRawTokenCost(a, monthlyInputTokens, monthlyOutputTokens) -
      computeRawTokenCost(b, monthlyInputTokens, monthlyOutputTokens);
    if (Math.abs(diff) > 1e-9) return diff;
    // Tie-breaker: prefer same provider
    return (a.provider === currentModel.provider ? 0 : 1) -
      (b.provider === currentModel.provider ? 0 : 1);
  });

  const cheapestEligible = eligibleModels[0] ?? currentModel;
  const cheapestEligibleCost = computeRawTokenCost(
    cheapestEligible,
    monthlyInputTokens,
    monthlyOutputTokens
  );

  // Never "recommend" switching to a more expensive model than current
  const recommendedModel =
    cheapestEligibleCost < currentMonthlyCost - 1e-6
      ? cheapestEligible
      : currentModel;

  const afterDowngradeCost =
    recommendedModel.id === currentModel.id
      ? currentMonthlyCost
      : cheapestEligibleCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // Step 2: Prompt Caching (strictly on recommendedModel, NOT currentModel!)
  const { savings: rawCachingSavings, rationale: cachingRationale } =
    computePromptCachingSavings(
      recommendedModel,
      monthlyInputTokens,
      line.avgInputTokens,
      line.repeatedPrefixPct
    );
  const cachingSavings = Math.min(afterDowngradeCost, rawCachingSavings);
  const afterCachingCost = Math.max(0, afterDowngradeCost - cachingSavings);

  // Step 3: Batch Pricing (applied ONLY to remaining post-caching cost)
  const batchFrac = Math.min(1, Math.max(0, line.batchEligiblePct / 100));
  const batchSavings =
    afterCachingCost * batchFrac * recommendedModel.batchDiscount;
  const afterBatchCost = Math.max(0, afterCachingCost - batchSavings);

  // Step 4: Intelligent Routing (applied ONLY to remaining post-batch cost, if not already economy)
  const routingTarget = findRoutingTargetModel(
    recommendedModel,
    line.taskType,
    monthlyInputTokens,
    monthlyOutputTokens
  );
  const splitFrac = routingTarget ? getAssumedRoutingSplit(line.taskType) : 0;
  let routingSavings = 0;
  let routingRationale =
    "Workload is already routed to an economy-tier model; no further routing split applied.";

  if (routingTarget && splitFrac > 0) {
    const primaryRaw = computeRawTokenCost(
      recommendedModel,
      monthlyInputTokens,
      monthlyOutputTokens
    );
    const targetRaw = computeRawTokenCost(
      routingTarget,
      monthlyInputTokens,
      monthlyOutputTokens
    );
    const relativeModelSavings = Math.max(0, 1 - targetRaw / Math.max(primaryRaw, 1e-9));
    // Applied strictly on the remaining non-batched, post-cache cost (`afterBatchCost`)
    routingSavings = afterBatchCost * splitFrac * relativeModelSavings;
    routingRationale = `Routes ${Math.round(splitFrac * 100)}% of routine turns to ${routingTarget.name} ($${routingTarget.inputPer1M}/$${routingTarget.outputPer1M} per 1M) while keeping ${Math.round((1 - splitFrac) * 100)}% on ${recommendedModel.name}.`;
  }
  const afterRoutingCost = Math.max(0, afterBatchCost - routingSavings);

  // Step 5: Meterline Committed Capacity (flat 20% off remaining spend)
  const committedCapacitySavings = afterRoutingCost * METERLINE_COMMITTED_DISCOUNT;
  const optimisedWithMeterlineCost = Math.max(
    0,
    afterRoutingCost - committedCapacitySavings
  );

  // Top 3 model options comparison
  const topPool = eligibleModels.slice(0, 3);
  if (!topPool.some((m) => m.id === currentModel.id) && topPool.length > 0) {
    // Include top 3 eligible alternatives; current is flagged in UI
  }
  const topThreeOptions: ModelOptionComparison[] = topPool.map((m) => {
    const cost = computeRawTokenCost(m, monthlyInputTokens, monthlyOutputTokens);
    return {
      modelId: m.id,
      modelName: m.name,
      provider: m.provider,
      providerLabel: m.providerLabel,
      qualityTier: m.taskTiers[line.taskType],
      monthlyCostUncached: roundUsd(cost),
      monthlySavingsVsCurrent: roundUsd(Math.max(0, currentMonthlyCost - cost)),
      tradeoffNote: buildTradeoffNote(m, currentModel, line.taskType),
      isCurrent: m.id === currentModel.id,
      isRecommended: m.id === recommendedModel.id,
    };
  });

  // One-sentence reason
  let recommendationReason = "";
  if (recommendedModel.id !== currentModel.id) {
    recommendationReason = `Switching from ${currentModel.name} to ${recommendedModel.name} keeps ${formatTierLabel(recommendedModel.taskTiers[line.taskType])} quality for ${line.taskType.replace(/_/g, " ")} while cutting base token spend by $${roundUsd(downgradeSavings).toLocaleString("en-US")}/mo.`;
  } else if (cachingSavings + batchSavings + routingSavings > 1) {
    recommendationReason = `${currentModel.name} is already optimal for your quality bar; savings come from ${cachingSavings >= batchSavings && cachingSavings >= routingSavings ? "prompt caching" : batchSavings >= routingSavings ? "batch pricing" : "intelligent routing"} and Meterline capacity.`;
  } else {
    recommendationReason = `${currentModel.name} is already cost-aligned for this workload—only Meterline's 20% committed capacity discount adds material savings.`;
  }

  return {
    lineId: line.id,
    lineName: line.name,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    currentProviderLabel: currentModel.providerLabel,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.name,
    recommendedProviderLabel: recommendedModel.providerLabel,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    monthlyInputTokens,
    monthlyOutputTokens,
    currentMonthlyCost: roundUsd(currentMonthlyCost),
    afterDowngradeCost: roundUsd(afterDowngradeCost),
    afterCachingCost: roundUsd(afterCachingCost),
    afterBatchCost: roundUsd(afterBatchCost),
    afterRoutingCost: roundUsd(afterRoutingCost),
    optimisedSelfServeCost: roundUsd(afterRoutingCost),
    optimisedWithMeterlineCost: roundUsd(optimisedWithMeterlineCost),
    levers: {
      downgradeSavings: roundUsd(downgradeSavings),
      cachingSavings: roundUsd(cachingSavings),
      batchSavings: roundUsd(batchSavings),
      routingSavings: roundUsd(routingSavings),
      committedCapacitySavings: roundUsd(committedCapacitySavings),
    },
    routingAssumedSplitPct: Math.round(splitFrac * 100),
    routingTargetModelName: routingTarget?.name ?? null,
    routingRationale,
    cachingRationale,
    recommendationReason,
    topThreeOptions,
  };
}

export function calculateAuditSummary(lines: WorkloadLine[]): CostAuditSummary {
  const breakdowns = lines.map(calculateLineBreakdown);

  const currentMonthlySpend = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.currentMonthlyCost, 0)
  );
  const optimisedSelfServeSpend = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.optimisedSelfServeCost, 0)
  );
  const optimisedMonthlySpend = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.optimisedWithMeterlineCost, 0)
  );

  const downgradeSavings = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.levers.downgradeSavings, 0)
  );
  const cachingSavings = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.levers.cachingSavings, 0)
  );
  const batchSavings = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.levers.batchSavings, 0)
  );
  const routingSavings = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.levers.routingSavings, 0)
  );
  const committedCapacitySavings = roundUsd(
    breakdowns.reduce((sum, b) => sum + b.levers.committedCapacitySavings, 0)
  );

  const monthlySelfServeSavings = roundUsd(
    Math.max(0, currentMonthlySpend - optimisedSelfServeSpend)
  );
  const monthlyCommittedSavings = committedCapacitySavings;
  const totalMonthlySavings = roundUsd(
    Math.max(0, currentMonthlySpend - optimisedMonthlySpend)
  );
  const totalAnnualSavings = roundUsd(totalMonthlySavings * 12);
  const savingsPct =
    currentMonthlySpend > 0
      ? Math.round((totalMonthlySavings / currentMonthlySpend) * 100)
      : 0;

  let tierClassification: CostAuditSummary["tierClassification"] =
    "moderate_savings";
  if (totalMonthlySavings >= HIGH_SAVINGS_MONTHLY_THRESHOLD) {
    tierClassification = "high_savings";
  } else if (totalMonthlySavings < LOW_SAVINGS_MONTHLY_THRESHOLD) {
    tierClassification = "already_lean";
  }

  return {
    currentMonthlySpend,
    optimisedSelfServeSpend,
    optimisedMonthlySpend,
    monthlySelfServeSavings,
    monthlyCommittedSavings,
    totalMonthlySavings,
    totalAnnualSavings,
    savingsPct,
    totalLevers: {
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      committedCapacitySavings,
    },
    tierClassification,
    lines: breakdowns,
  };
}

export function roundUsd(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
