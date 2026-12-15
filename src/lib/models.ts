import type { ModelSpec, ProviderId, TaskType } from "./types";

export const CHECKED_DATE = "2026-12-15";

export const PROVIDER_META: Record<
  ProviderId,
  { label: string; pricingUrl: string }
> = {
  openai: {
    label: "OpenAI",
    pricingUrl: "https://openai.com/api/pricing/",
  },
  anthropic: {
    label: "Anthropic",
    pricingUrl: "https://www.anthropic.com/pricing",
  },
  google: {
    label: "Google Gemini",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  mistral: {
    label: "Mistral AI",
    pricingUrl: "https://docs.mistral.ai/platform/pricing",
  },
  deepseek: {
    label: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  together: {
    label: "Together AI (Open-Weight)",
    pricingUrl: "https://www.together.ai/pricing",
  },
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Support Bot",
  classification_extraction: "Classification / Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic_multistep: "Agentic / Multi-step",
};

export const MODEL_CATALOG: ModelSpec[] = [
  // ========================
  // 1. OPENAI
  // ========================
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
    providerLabel: "OpenAI",
    scaleTier: "flagship",
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cachedInputPer1M: 0.4,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 400_000,
    taskTiers: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    benchmarkNote:
      "Top-tier OpenAI reasoning & coding flagship (~95%+ SWE-bench Verified, Artificial Analysis top cluster).",
    pricingUrl: "https://openai.com/api/pricing/",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    providerLabel: "OpenAI",
    scaleTier: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.1,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 400_000,
    taskTiers: {
      chat: "strong",
      classification_extraction: "frontier",
      summarisation: "strong",
      code_generation: "strong",
      rag_qa: "strong",
      agentic_multistep: "strong",
    },
    benchmarkNote:
      "Workhorse OpenAI mid-tier model with 4x lower token cost than Astra and strong tool-use.",
    pricingUrl: "https://openai.com/api/pricing/",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    providerLabel: "OpenAI",
    scaleTier: "smallest",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 200_000,
    taskTiers: {
      chat: "economy",
      classification_extraction: "strong",
      summarisation: "economy",
      code_generation: "economy",
      rag_qa: "economy",
      agentic_multistep: "unsuitable",
    },
    benchmarkNote:
      "Ultra-low-cost OpenAI nano-class model built for high-volume extraction, routing, and simple chat.",
    pricingUrl: "https://openai.com/api/pricing/",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "gpt-4o",
    name: "GPT-4o (Legacy)",
    provider: "openai",
    providerLabel: "OpenAI",
    scaleTier: "mid",
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cachedInputPer1M: 1.25,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 128_000,
    taskTiers: {
      chat: "strong",
      classification_extraction: "strong",
      summarisation: "strong",
      code_generation: "strong",
      rag_qa: "strong",
      agentic_multistep: "economy",
    },
    benchmarkNote:
      "Legacy GPT-4-class multimodal model; superseded on cost/quality by GPT-6.2 Sol and Gemini 4 Hydrogen.",
    pricingUrl: "https://openai.com/api/pricing/",
    checkedDate: CHECKED_DATE,
    isLegacy: true,
  },

  // ========================
  // 2. ANTHROPIC
  // ========================
  {
    id: "claude-opus-5.5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    scaleTier: "flagship",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cachedInputPer1M: 0.2,
    cacheWriteMultiplier: 1.25,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 200_000,
    taskTiers: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    benchmarkNote:
      "Anthropic's flagship for complex software engineering (~97% SWE-bench Verified w/ scaffold) and deep agents.",
    pricingUrl: "https://www.anthropic.com/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "claude-sonnet-5.5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    scaleTier: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.1,
    cacheWriteMultiplier: 1.25,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 200_000,
    taskTiers: {
      chat: "strong",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "strong",
      rag_qa: "strong",
      agentic_multistep: "strong",
    },
    benchmarkNote:
      "Balanced Claude tier with 50% lower cost than Opus 5.5 and top-ranked instruction following.",
    pricingUrl: "https://www.anthropic.com/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "claude-haiku-5.5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    scaleTier: "smallest",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    cacheWriteMultiplier: 1.25,
    minCacheTokens: 2048,
    batchDiscount: 0.5,
    contextWindow: 200_000,
    taskTiers: {
      chat: "economy",
      classification_extraction: "strong",
      summarisation: "economy",
      code_generation: "economy",
      rag_qa: "economy",
      agentic_multistep: "unsuitable",
    },
    benchmarkNote:
      "Fastest Claude model ($0.10/$0.50 per 1M <=100k context); ideal for sub-second classification and RAG.",
    pricingUrl: "https://www.anthropic.com/pricing",
    checkedDate: CHECKED_DATE,
  },

  // ========================
  // 3. GOOGLE GEMINI
  // ========================
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "google",
    providerLabel: "Google Gemini",
    scaleTier: "flagship",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cachedInputPer1M: 0.4,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 1_000_000,
    taskTiers: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    benchmarkNote:
      "Google's frontier reasoning flagship with 1M+ native context and top Artificial Analysis intelligence index.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "google",
    providerLabel: "Google Gemini",
    scaleTier: "mid",
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cachedInputPer1M: 0.15,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 1_000_000,
    taskTiers: {
      chat: "strong",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "strong",
      rag_qa: "frontier",
      agentic_multistep: "strong",
    },
    benchmarkNote:
      "High-value mid-tier Gemini with 1M context, 90% cache discount, and strong RAG/summarisation quality.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash-Lite",
    provider: "google",
    providerLabel: "Google Gemini",
    scaleTier: "smallest",
    inputPer1M: 0.25,
    outputPer1M: 1.5,
    cachedInputPer1M: 0.025,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 1_000_000,
    taskTiers: {
      chat: "economy",
      classification_extraction: "strong",
      summarisation: "economy",
      code_generation: "economy",
      rag_qa: "economy",
      agentic_multistep: "unsuitable",
    },
    benchmarkNote:
      "Cost-optimized Gemini Flash-Lite for high-throughput extraction, tagging, and fast chat.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedDate: CHECKED_DATE,
  },

  // ========================
  // 4. MISTRAL
  // ========================
  {
    id: "mistral-large-4",
    name: "Mistral Large 4",
    provider: "mistral",
    providerLabel: "Mistral AI",
    scaleTier: "flagship",
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cachedInputPer1M: 0.07,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 256_000,
    taskTiers: {
      chat: "strong",
      classification_extraction: "frontier",
      summarisation: "strong",
      code_generation: "strong",
      rag_qa: "strong",
      agentic_multistep: "strong",
    },
    benchmarkNote:
      "Mistral's flagship multimodal/reasoning model with aggressive $0.70/$2.10 pricing.",
    pricingUrl: "https://docs.mistral.ai/platform/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "mistral-small-4",
    name: "Mistral Small 4",
    provider: "mistral",
    providerLabel: "Mistral AI",
    scaleTier: "mid",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: 0.015,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    contextWindow: 128_000,
    taskTiers: {
      chat: "economy",
      classification_extraction: "strong",
      summarisation: "economy",
      code_generation: "economy",
      rag_qa: "economy",
      agentic_multistep: "unsuitable",
    },
    benchmarkNote:
      "Fast generalist Mistral model suited for structured JSON extraction, translation, and support RAG.",
    pricingUrl: "https://docs.mistral.ai/platform/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "ministral-3-3b",
    name: "Ministral 3 3B",
    provider: "mistral",
    providerLabel: "Mistral AI",
    scaleTier: "smallest",
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cachedInputPer1M: null,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    contextWindow: 128_000,
    taskTiers: {
      chat: "unsuitable",
      classification_extraction: "economy",
      summarisation: "economy",
      code_generation: "unsuitable",
      rag_qa: "unsuitable",
      agentic_multistep: "unsuitable",
    },
    benchmarkNote:
      "Edge-class 3B model ($0.10/$0.10 per 1M); strictly suited for simple classification and short summaries.",
    pricingUrl: "https://docs.mistral.ai/platform/pricing",
    checkedDate: CHECKED_DATE,
  },

  // ========================
  // 5. DEEPSEEK
  // ========================
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    scaleTier: "flagship",
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cachedInputPer1M: 0.044,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 64,
    batchDiscount: 0.5, // via off-peak async scheduling
    contextWindow: 1_000_000,
    taskTiers: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    benchmarkNote:
      "Frontier-class reasoning & coding model on LMArena/SWE-bench at 3-6x lower cost than Western flagships.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    scaleTier: "mid",
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cachedInputPer1M: 0.006,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 64,
    batchDiscount: 0.5, // via off-peak async scheduling
    contextWindow: 1_000_000,
    taskTiers: {
      chat: "strong",
      classification_extraction: "frontier",
      summarisation: "strong",
      code_generation: "strong",
      rag_qa: "strong",
      agentic_multistep: "economy",
    },
    benchmarkNote:
      "Peak-rate DeepSeek V4.1 Flash with 98% cache-hit discount ($0.006/1M) and strong code/RAG throughput.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "deepseek-flash-offpeak",
    name: "DeepSeek V4.1 Flash (Off-Peak)",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    scaleTier: "smallest",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: 0.003,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 64,
    batchDiscount: 0, // already priced at 50% off-peak window
    contextWindow: 1_000_000,
    taskTiers: {
      chat: "economy",
      classification_extraction: "strong",
      summarisation: "economy",
      code_generation: "economy",
      rag_qa: "economy",
      agentic_multistep: "unsuitable",
    },
    benchmarkNote:
      "Same V4.1 Flash endpoint scheduled during DeepSeek off-peak hours (50% discount baked in; no double batch discount).",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedDate: CHECKED_DATE,
  },

  // ========================
  // 6. TOGETHER AI (OPEN-WEIGHT)
  // ========================
  {
    id: "llama-3.3-70b-turbo",
    name: "Llama 3.3 70B Instruct Turbo",
    provider: "together",
    providerLabel: "Together AI (Open-Weight)",
    scaleTier: "flagship",
    inputPer1M: 1.04,
    outputPer1M: 1.04,
    cachedInputPer1M: null,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    contextWindow: 131_072,
    taskTiers: {
      chat: "strong",
      classification_extraction: "frontier",
      summarisation: "strong",
      code_generation: "strong",
      rag_qa: "strong",
      agentic_multistep: "economy",
    },
    benchmarkNote:
      "Hosted open-weight 70B workhorse; strong output-heavy workloads where $1.04/1M output beats proprietary tiers.",
    pricingUrl: "https://www.together.ai/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "llama-4-maverick",
    name: "Llama 4 Maverick 17B-128E",
    provider: "together",
    providerLabel: "Together AI (Open-Weight)",
    scaleTier: "mid",
    inputPer1M: 0.27,
    outputPer1M: 0.85,
    cachedInputPer1M: null,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    contextWindow: 128_000,
    taskTiers: {
      chat: "strong",
      classification_extraction: "strong",
      summarisation: "strong",
      code_generation: "economy",
      rag_qa: "strong",
      agentic_multistep: "economy",
    },
    benchmarkNote:
      "MoE open-weight model (17B active / 128 experts) delivering strong chat & RAG performance at $0.27/$0.85.",
    pricingUrl: "https://www.together.ai/pricing",
    checkedDate: CHECKED_DATE,
  },
  {
    id: "llama-3.2-3b",
    name: "Llama 3.2 3B Instruct",
    provider: "together",
    providerLabel: "Together AI (Open-Weight)",
    scaleTier: "smallest",
    inputPer1M: 0.06,
    outputPer1M: 0.06,
    cachedInputPer1M: null,
    cacheWriteMultiplier: 1.0,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    contextWindow: 128_000,
    taskTiers: {
      chat: "unsuitable",
      classification_extraction: "economy",
      summarisation: "economy",
      code_generation: "unsuitable",
      rag_qa: "unsuitable",
      agentic_multistep: "unsuitable",
    },
    benchmarkNote:
      "Lowest-cost open-weight tier ($0.06/$0.06 per 1M); strictly scoped to simple tagging, extraction, and short summaries.",
    pricingUrl: "https://www.together.ai/pricing",
    checkedDate: CHECKED_DATE,
  },
];

export const MODEL_BY_ID: Record<string, ModelSpec> = Object.fromEntries(
  MODEL_CATALOG.map((m) => [m.id, m])
);

export function getModelsByProvider(provider: ProviderId): ModelSpec[] {
  return MODEL_CATALOG.filter((m) => m.provider === provider);
}

export function getModelOrFallback(modelId: string, provider?: ProviderId): ModelSpec {
  if (MODEL_BY_ID[modelId]) return MODEL_BY_ID[modelId];
  if (provider) {
    const byProvider = getModelsByProvider(provider);
    if (byProvider.length > 0) return byProvider[0];
  }
  return MODEL_CATALOG[0];
}
