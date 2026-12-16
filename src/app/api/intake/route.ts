import { NextResponse } from "next/server";
import { z } from "zod";
import {
  canSpendLlmToday,
  checkRateLimit,
  hashClientIp,
  recordLlmSpendToday,
} from "@/lib/abuse";
import {
  INTAKE_MAX_CHARS,
  extractWorkloadsWithGemini,
} from "@/lib/intake";

const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Describe your workload in at least 10 characters.")
    .max(
      INTAKE_MAX_CHARS,
      `Description must be ${INTAKE_MAX_CHARS} characters or fewer.`
    ),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: "Invalid request JSON.",
      },
      { status: 400 }
    );
  }

  const parsed = IntakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: false,
        error: parsed.error.issues[0]?.message ?? "Invalid description.",
      },
      { status: 400 }
    );
  }

  const ipHash = hashClientIp(request.headers);
  const rate = await checkRateLimit({
    endpoint: "intake",
    ipHash,
    limit: 10,
    windowMs: 60 * 60 * 1000, // 10 requests / hour per IP
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: `Rate limit reached (10 AI parses/hour). Please enter your workload manually or retry in ${Math.ceil(
          rate.retryAfterSeconds / 60
        )} min.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const budget = await canSpendLlmToday();
  if (!budget.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: `Daily AI intake safety cap ($${budget.capUsd.toFixed(
          2
        )}/day) reached. Switched to manual workload entry—all cost math works offline.`,
      },
      { status: 429 }
    );
  }

  const result = await extractWorkloadsWithGemini(parsed.data.description);
  await recordLlmSpendToday(result.estimatedCostUsd);

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: result.error,
      },
      { status: 422 }
    );
  }

  return NextResponse.json({
    ok: true,
    workloads: result.data.workloads,
    assumptionsNote: result.data.assumptionsNote,
  });
}
