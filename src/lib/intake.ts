import { MODEL_CATALOG, getModelOrFallback } from "./models";
import {
  IntakeResponseSchema,
  type IntakeResponse,
  type WorkloadLine,
} from "./types";

export const INTAKE_MAX_CHARS = 2000;
export const INTAKE_TIMEOUT_MS = 10_000;

export const INTAKE_SYSTEM_PROMPT = `You are a structured workload extractor for an LLM API cost audit tool (TokenTrim).
Your ONLY job is to parse a user's plain-English description of their AI/LLM workloads into JSON matching the exact schema below. Do NOT compute costs or recommend cheaper models.

Available provider/model IDs (use the closest match if user mentions a model family like "GPT-4" -> "gpt-4o", "Claude Opus" -> "claude-opus-5.5", "Claude Sonnet" -> "claude-sonnet-5.5", "Haiku" -> "claude-haiku-5.5", "Gemini Pro" -> "gemini-4-carbon", "Gemini Flash" -> "gemini-4-hydrogen", "Llama 70B" -> "llama-3.3-70b-turbo", "DeepSeek" -> "deepseek-v4-pro"):
${MODEL_CATALOG.map((m) => `- provider: "${m.provider}", modelId: "${m.id}" (${m.name}, ${m.scaleTier})`).join("\n")}

Task types: "chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multistep"
Quality requirements:
- "must_stay_frontier": user insists on highest capability / mission-critical / cannot degrade
- "good_enough": user wants solid production quality without overpaying (default when unspecified)
- "cheapest_that_works": user focuses on high-volume batch, tagging, extraction, or cost sensitivity

Defaults when a field is NOT explicitly stated (and you MUST list that field name in "inferredFields"):
- provider/modelId: "openai" / "gpt-4o" if "GPT-4-class" or unspecified
- requestsPerMonth: estimate from context (e.g. "40k chats/month" -> 40000; if totally omitted -> 50000)
- avgInputTokens: chat ~1500 (or ~3000 if "long system prompt"), classification/extraction ~600, summarisation ~4000, code_generation ~2500, rag_qa ~3500, agentic_multistep ~5000
- avgOutputTokens: chat ~350, classification_extraction ~80, summarisation ~400, code_generation ~800, rag_qa ~400, agentic_multistep ~900
- repeatedPrefixPct: 60 if "long system prompt" / RAG / agentic, 40 for standard chat/extraction, 0 if explicitly unique
- batchEligiblePct: 90 if "nightly" / "offline" / "async" / "batch", 0 if real-time/interactive chat

Return ONLY valid JSON (no markdown fences) with shape:
{
  "workloads": [
    {
      "name": "Short descriptive name",
      "provider": "openai",
      "modelId": "gpt-4o",
      "requestsPerMonth": 40000,
      "avgInputTokens": 3000,
      "avgOutputTokens": 350,
      "taskType": "chat",
      "qualityRequirement": "good_enough",
      "repeatedPrefixPct": 65,
      "batchEligiblePct": 0,
      "inferredFields": ["avgInputTokens", "avgOutputTokens", "qualityRequirement", "repeatedPrefixPct", "batchEligiblePct"]
    }
  ],
  "assumptionsNote": "One concise sentence summarizing the assumptions you made."
}`;

export interface ParsedIntakeResult {
  workloads: WorkloadLine[];
  assumptionsNote?: string;
}

/**
 * Pure validation & catalog-normalization function for raw LLM JSON output.
 * Extracted so tests can exercise valid, malformed, and schema-violating outputs deterministically.
 */
export function validateAndNormalizeIntakeJson(
  rawText: string
): { ok: true; data: ParsedIntakeResult } | { ok: false; error: string } {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(cleaned);
  } catch {
    return {
      ok: false,
      error: "AI response was not valid JSON. Falling back to manual entry.",
    };
  }

  const result = IntakeResponseSchema.safeParse(parsedUnknown);
  if (!result.success) {
    return {
      ok: false,
      error: `AI response failed schema validation (${result.error.issues[0]?.message ?? "invalid shape"}). Falling back to manual entry.`,
    };
  }

  const normalized: IntakeResponse = result.data;
  const workloads: WorkloadLine[] = normalized.workloads.map((item, idx) => {
    const resolvedModel = getModelOrFallback(item.modelId, item.provider);
    return {
      id: `line-${idx + 1}-${Math.random().toString(36).slice(2, 7)}`,
      name: item.name,
      provider: resolvedModel.provider,
      modelId: resolvedModel.id,
      requestsPerMonth: Math.round(item.requestsPerMonth),
      avgInputTokens: Math.round(item.avgInputTokens),
      avgOutputTokens: Math.round(item.avgOutputTokens),
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      repeatedPrefixPct: Math.min(100, Math.max(0, Math.round(item.repeatedPrefixPct))),
      batchEligiblePct: Math.min(100, Math.max(0, Math.round(item.batchEligiblePct))),
      inferredFields: item.inferredFields,
    };
  });

  return {
    ok: true,
    data: {
      workloads,
      assumptionsNote: normalized.assumptionsNote,
    },
  };
}

/**
 * Calls Google Gemini API server-side with strict JSON output mode and a hard 10s timeout.
 * Estimates token cost conservatively for daily spend-cap accounting.
 */
export async function extractWorkloadsWithGemini(
  description: string
): Promise<
  | { ok: true; data: ParsedIntakeResult; estimatedCostUsd: number }
  | { ok: false; error: string; estimatedCostUsd: number }
> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      error:
        "AI intake is currently unavailable (no Gemini API key configured). Please enter your workload manually below.",
      estimatedCostUsd: 0,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

  // Conservative fixed-ceiling cost estimate per request for Gemini Flash-class intake (<$0.002/call)
  const fallbackEstimateUsd = 0.002;

  try {
    const model = process.env.GEMINI_INTAKE_MODEL?.trim() || "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: INTAKE_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: description }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1500,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: `AI intake provider returned HTTP ${res.status}. Switched to manual mode so you can continue.`,
        estimatedCostUsd: 0.0005,
      };
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
      };
    };

    const promptTokens = payload.usageMetadata?.promptTokenCount ?? 900;
    const outputTokens = payload.usageMetadata?.candidatesTokenCount ?? 500;
    // Priced conservatively at $1.50/1M input & $7.50/1M output ceiling
    const estimatedCostUsd =
      (promptTokens / 1_000_000) * 1.5 + (outputTokens / 1_000_000) * 7.5;

    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) {
      return {
        ok: false,
        error: "AI intake returned an empty response. Please use the manual form.",
        estimatedCostUsd,
      };
    }

    const validated = validateAndNormalizeIntakeJson(text);
    if (!validated.ok) {
      return {
        ok: false,
        error: validated.error,
        estimatedCostUsd,
      };
    }

    return {
      ok: true,
      data: validated.data,
      estimatedCostUsd,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      error: isTimeout
        ? "AI intake timed out after 10 seconds. Switched to manual workload entry."
        : "AI intake encountered a network error. Switched to manual workload entry.",
      estimatedCostUsd: fallbackEstimateUsd,
    };
  } finally {
    clearTimeout(timeout);
  }
}
