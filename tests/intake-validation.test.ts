import { afterEach, describe, expect, it } from "vitest";
import { getDailyLlmSpendCapUsd } from "../src/lib/abuse";
import { validateAndNormalizeIntakeJson } from "../src/lib/intake";

describe("LLM Intake Validation & Cost Safety", () => {
  const originalCap = process.env.DAILY_LLM_SPEND_CAP_USD;

  afterEach(() => {
    if (originalCap === undefined) {
      delete process.env.DAILY_LLM_SPEND_CAP_USD;
    } else {
      process.env.DAILY_LLM_SPEND_CAP_USD = originalCap;
    }
  });

  it("9. parses valid LLM JSON output (even with markdown fences) and normalizes model catalog IDs", () => {
    const validRaw = `\`\`\`json
    {
      "workloads": [
        {
          "name": "Support Bot",
          "provider": "openai",
          "modelId": "gpt-4o",
          "requestsPerMonth": 40000,
          "avgInputTokens": 3000,
          "avgOutputTokens": 350,
          "taskType": "chat",
          "qualityRequirement": "good_enough",
          "repeatedPrefixPct": 65,
          "batchEligiblePct": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens"]
        }
      ],
      "assumptionsNote": "Estimated 3k input tokens due to long system prompt."
    }
    \`\`\``;

    const result = validateAndNormalizeIntakeJson(validRaw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.workloads).toHaveLength(1);
      expect(result.data.workloads[0].modelId).toBe("gpt-4o");
      expect(result.data.workloads[0].inferredFields).toEqual([
        "avgInputTokens",
        "avgOutputTokens",
      ]);
    }
  });

  it("10. rejects malformed non-JSON LLM output and triggers manual fallback", () => {
    const malformed = "Sure! Here is your breakdown: you run 40k chats on GPT-4.";
    const result = validateAndNormalizeIntakeJson(malformed);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("Falling back to manual entry");
    }
  });

  it("11. rejects schema-violating JSON (negative tokens, unknown taskType) safely", () => {
    const invalidSchema = JSON.stringify({
      workloads: [
        {
          name: "Bad Workload",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: -500,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "magic_task",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 50,
          batchEligiblePct: 0,
          inferredFields: [],
        },
      ],
    });

    const result = validateAndNormalizeIntakeJson(invalidSchema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("schema validation");
    }
  });

  it("12. hard-caps daily LLM spend at <= $5.00/day regardless of environment overrides", () => {
    process.env.DAILY_LLM_SPEND_CAP_USD = "25.00";
    expect(getDailyLlmSpendCapUsd()).toBe(5.0);

    process.env.DAILY_LLM_SPEND_CAP_USD = "1.50";
    expect(getDailyLlmSpendCapUsd()).toBe(1.5);
  });
});
