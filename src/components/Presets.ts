import type { WorkloadLine } from "@/lib/types";

export const SAMPLE_PLAIN_ENGLISH_PROMPTS = [
  {
    label: "Support Bot + Nightly Tagger",
    text: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  },
  {
    label: "SaaS Coding & RAG Stack",
    text: "Our AI coding assistant handles 80k requests/mo on Claude Opus 5.5 with 6k input tokens (mostly shared repo rules) and 900 output tokens. Plus a RAG search endpoint doing 150k queries/mo on GPT-6.3 Astra.",
  },
  {
    label: "Lean Startup Stack (<$50/mo)",
    text: "We process 12k short customer feedback classifications a month on Mistral Small 4 with 400 input tokens and 40 output tokens, mostly nightly.",
  },
];

export const DEFAULT_WORKLOADS: WorkloadLine[] = [
  {
    id: "line-1",
    name: "Customer Support Bot",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 40_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 65,
    batchEligiblePct: 0,
  },
  {
    id: "line-2",
    name: "Nightly Ticket Tagger",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 200_000,
    avgInputTokens: 600,
    avgOutputTokens: 60,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 40,
    batchEligiblePct: 95,
  },
];

export const HIGH_SAVINGS_PRESET: WorkloadLine[] = [
  {
    id: "hs-1",
    name: "AI Code Review Agent",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 90_000,
    avgInputTokens: 4_500,
    avgOutputTokens: 700,
    taskType: "code_generation",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 60,
    batchEligiblePct: 15,
  },
  {
    id: "hs-2",
    name: "Enterprise RAG Search",
    provider: "anthropic",
    modelId: "claude-opus-5.5",
    requestsPerMonth: 160_000,
    avgInputTokens: 3_500,
    avgOutputTokens: 400,
    taskType: "rag_qa",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 70,
    batchEligiblePct: 0,
  },
];

export const LEAN_STACK_PRESET: WorkloadLine[] = [
  {
    id: "lean-1",
    name: "Nightly Feedback Tagger",
    provider: "mistral",
    modelId: "mistral-small-4",
    requestsPerMonth: 12_000,
    avgInputTokens: 400,
    avgOutputTokens: 40,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 0,
    batchEligiblePct: 90,
  },
];
