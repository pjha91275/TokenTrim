# LLM Prompts & Schema Design

The **only** place TokenTrim calls an LLM is `POST /api/intake` (`src/lib/intake.ts`), which converts a user's plain-English workload description into structured JSON for review and editing. All cost math and model recommendations are 100% deterministic TypeScript.

## Full System Prompt (`INTAKE_SYSTEM_PROMPT`)

```text
You are a structured workload extractor for an LLM API cost audit tool (TokenTrim).
Your ONLY job is to parse a user's plain-English description of their AI/LLM workloads into JSON matching the exact schema below. Do NOT compute costs or recommend cheaper models.

Available provider/model IDs (use the closest match if user mentions a model family like "GPT-4" -> "gpt-4o", "Claude Opus" -> "claude-opus-5.5", "Claude Sonnet" -> "claude-sonnet-5.5", "Haiku" -> "claude-haiku-5.5", "Gemini Pro" -> "gemini-4-carbon", "Gemini Flash" -> "gemini-4-hydrogen", "Llama 70B" -> "llama-3.3-70b-turbo", "DeepSeek" -> "deepseek-v4-pro"):
<dynamically interpolated MODEL_CATALOG list>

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
}
```

## Output Schema (`IntakeResponseSchema` in `src/lib/types.ts`)

Validated at runtime with Zod before anything reaches the UI:
- `workloads`: array of 1–10 items, each requiring:
  - `name`: string (1–120 chars)
  - `provider`: enum `openai | anthropic | google | mistral | deepseek | together`
  - `modelId`: string mapped via `getModelOrFallback(modelId, provider)`
  - `requestsPerMonth`: finite number `1 .. 1,000,000,000`
  - `avgInputTokens`: finite number `1 .. 2,000,000`
  - `avgOutputTokens`: finite number `1 .. 500,000`
  - `taskType`: enum of the 6 supported task types
  - `qualityRequirement`: enum `must_stay_frontier | good_enough | cheapest_that_works`
  - `repeatedPrefixPct`: finite number `0 .. 100`
  - `batchEligiblePct`: finite number `0 .. 100`
  - `inferredFields`: array of field-name enums so the UI renders amber `"Inferred"` badges
- `assumptionsNote`: optional string (<=400 chars)

## Why It Was Written This Way
1. **Strict Separation of Concerns:** Explicitly forbidding the LLM from calculating prices or recommending models stops hallucinated math.
2. **Explicit `inferredFields` Tracking:** Users rarely type exact token counts (`"long system prompt"` instead of `"3,000 input tokens"`). Requiring the model to emit `inferredFields` makes uncertainty visible in the review step *before* calculating savings.
3. **Catalog Grounding + Defensive Normalization:** Injecting the exact `MODEL_CATALOG` IDs into the prompt and normalizing via `getModelOrFallback` guarantees the frontend dropdowns never receive an unknown model ID.

## What We Tried That Didn't Work
1. **Unconstrained Free-Form JSON without Explicit Heuristic Defaults:** Early testing on `"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets"` caused the LLM to either return `null` for `avgInputTokens` (failing strict numeric validation) or invent `100` tokens for a "long system prompt". Adding explicit per-task heuristics (`chat ~3000 if long system prompt`, `nightly -> batchEligiblePct: 90`) fixed both null failures and wildly optimistic token guesses.
2. **Markdown-Fenced Responses:** Even with `responseMimeType: "application/json"`, occasional responses included leading/trailing triple-backtick fences or whitespace. Stripping ```` ```json ```` wrappers in `validateAndNormalizeIntakeJson` before `JSON.parse` eliminated spurious parse errors while still rejecting non-JSON prose.
