import { NextResponse } from "next/server";
import { checkRateLimit, hashClientIp } from "@/lib/abuse";
import { calculateAuditSummary } from "@/lib/cost-engine";
import { sendReportEmail } from "@/lib/email";
import { markLeadEmailSent, saveReportAndLead } from "@/lib/storage";
import { LeadSubmitSchema } from "@/lib/types";

function resolveBaseUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;

  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request JSON." },
      { status: 400 }
    );
  }

  const parsed = LeadSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Please check your form inputs.",
      },
      { status: 400 }
    );
  }

  // Honeypot check against automated bots
  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ ok: false, error: "Blocked." }, { status: 400 });
  }

  const ipHash = hashClientIp(request.headers);
  const rate = await checkRateLimit({
    endpoint: "reports",
    ipHash,
    limit: 8,
    windowMs: 15 * 60 * 1000, // 8 report saves / 15 min per IP
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many report submissions from this IP. Please try again in a few minutes.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  // Re-compute deterministically on the server (never trust client-submitted totals)
  const summary = calculateAuditSummary(parsed.data.workloads);

  const saved = await saveReportAndLead({
    workloads: parsed.data.workloads,
    summary,
    lead: {
      email: parsed.data.email,
      companyName: parsed.data.companyName,
      role: parsed.data.role,
      monthlySpendBand: parsed.data.monthlySpendBand,
      intent: parsed.data.intent,
    },
  });

  const baseUrl = resolveBaseUrl(request);
  const reportPath = `/r/${saved.reportId}`;
  const reportUrl = `${baseUrl}${reportPath}`;

  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    reportUrl,
    summary,
    intent: parsed.data.intent,
  });

  if (emailResult.sent) {
    await markLeadEmailSent(saved.reportId);
  }

  return NextResponse.json({
    ok: true,
    reportId: saved.reportId,
    reportPath,
    reportUrl,
    storageMode: saved.storageMode,
    emailStatus: emailResult.mode,
  });
}
