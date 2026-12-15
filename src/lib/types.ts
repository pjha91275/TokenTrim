import { z } from "zod";

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export type ModelScaleTier = "flagship" | "mid" | "smallest";
export type TaskQualityTier = "frontier" | "strong" | "economy" | "unsuitable";

export interface ModelSpec {
  id: string;
  name: string;
  provider: ProviderId;
  providerLabel: string;
  scaleTier: ModelScaleTier;
  /** USD per 1M uncached input tokens */
  inputPer1M: number;
  /** USD per 1M output tokens */
  outputPer1M: number;
  /** USD per 1M cached input read tokens, or null if unsupported */
  cachedInputPer1M: number | null;
  /** Multiplier on inputPer1M for cache writes (e.g. 1.25 for Anthropic 5-min TTL, 1.0 otherwise) */
  cacheWriteMultiplier: number;
  /** Minimum prefix tokens generally required for automatic/explicit prompt caching */
  minCacheTokens: number;
  /** Fractional discount for async 24h batch / off-peak API (e.g. 0.50 = 50% off) */
  batchDiscount: number;
  contextWindow: number;
  /** Task-specific quality classification */
  taskTiers: Record<TaskType, TaskQualityTier>;
  /** Short benchmark/capability note backed by MODEL_TIERS.md */
  benchmarkNote: string;
  pricingUrl: string;
  checkedDate: string;
  isLegacy?: boolean;
}

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  provider: z.enum(PROVIDER_IDS),
  modelId: z.string().min(1).max(80),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchEligiblePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadsPayloadSchema = z
  .array(WorkloadLineSchema)
  .min(1, "Add at least one workload line")
  .max(15, "Maximum 15 workload lines per audit");

export interface ModelOptionComparison {
  modelId: string;
  modelName: string;
  provider: ProviderId;
  providerLabel: string;
  qualityTier: TaskQualityTier;
  monthlyCostUncached: number;
  monthlySavingsVsCurrent: number;
  tradeoffNote: string;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface LineCostBreakdown {
  lineId: string;
  lineName: string;
  currentModelId: string;
  currentModelName: string;
  currentProviderLabel: string;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProviderLabel: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  currentMonthlyCost: number;
  afterDowngradeCost: number;
  afterCachingCost: number;
  afterBatchCost: number;
  afterRoutingCost: number;
  optimisedSelfServeCost: number;
  optimisedWithMeterlineCost: number;
  levers: {
    downgradeSavings: number;
    cachingSavings: number;
    batchSavings: number;
    routingSavings: number;
    committedCapacitySavings: number;
  };
  routingAssumedSplitPct: number;
  routingTargetModelName: string | null;
  routingRationale: string;
  cachingRationale: string;
  recommendationReason: string;
  topThreeOptions: ModelOptionComparison[];
}

export interface CostAuditSummary {
  currentMonthlySpend: number;
  optimisedSelfServeSpend: number;
  optimisedMonthlySpend: number;
  monthlySelfServeSavings: number;
  monthlyCommittedSavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsPct: number;
  totalLevers: {
    downgradeSavings: number;
    cachingSavings: number;
    batchSavings: number;
    routingSavings: number;
    committedCapacitySavings: number;
  };
  tierClassification: "high_savings" | "moderate_savings" | "already_lean";
  lines: LineCostBreakdown[];
}

export const IntakeWorkloadItemSchema = z.object({
  name: z.string().min(1).max(120),
  provider: z.enum(PROVIDER_IDS),
  modelId: z.string().min(1).max(80),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchEligiblePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(
    z.enum([
      "provider",
      "modelId",
      "requestsPerMonth",
      "avgInputTokens",
      "avgOutputTokens",
      "taskType",
      "qualityRequirement",
      "repeatedPrefixPct",
      "batchEligiblePct",
    ])
  ),
});

export const IntakeResponseSchema = z.object({
  workloads: z.array(IntakeWorkloadItemSchema).min(1).max(10),
  assumptionsNote: z.string().max(400).optional(),
});

export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

export const LeadSubmitSchema = z.object({
  email: z.string().trim().email("Enter a valid work email").max(160),
  companyName: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(100).optional().default(""),
  monthlySpendBand: z
    .enum(["under_500", "500_2000", "2000_10000", "10000_plus", ""])
    .optional()
    .default(""),
  intent: z
    .enum(["save_report", "book_meterline_call", "price_drop_alert"])
    .default("save_report"),
  workloads: WorkloadsPayloadSchema,
  website: z.string().max(0).optional().default(""), // honeypot
});

export type LeadSubmitInput = z.infer<typeof LeadSubmitSchema>;
