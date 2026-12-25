import type { CostAuditSummary } from "./types";

export interface SendReportEmailResult {
  sent: boolean;
  mode: "brevo" | "simulated_no_key" | "error";
  error?: string;
}

function parseSender(rawFrom: string): { name: string; email: string } {
  const trimmed = rawFrom.trim();
  const match = trimmed.match(/^(.*?)<([^>]+)>$/);
  if (match) {
    const name = match[1].trim().replace(/^["']|["']$/g, "") || "TokenTrim";
    const email = match[2].trim();
    return { name, email };
  }
  return { name: "TokenTrim", email: trimmed };
}

export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  summary: CostAuditSummary;
  intent: string;
}): Promise<SendReportEmailResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const rawFrom =
    process.env.BREVO_FROM_EMAIL?.trim() || "TokenTrim <reports@tokentrim.app>";
  const sender = parseSender(rawFrom);

  const monthlySavings = params.summary.totalMonthlySavings.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  const annualSavings = params.summary.totalAnnualSavings.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  const currentMonthly = params.summary.currentMonthlySpend.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  const optimisedMonthly = params.summary.optimisedMonthlySpend.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });

  const subject =
    params.intent === "price_drop_alert"
      ? `Your TokenTrim stack snapshot + price-drop alerts`
      : `Your LLM Cost Audit: Save $${annualSavings}/yr ($${monthlySavings}/mo)`;

  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a; line-height: 1.55;">
      <h2 style="margin-bottom: 8px;">Your TokenTrim LLM Cost Audit</h2>
      <p style="color: #475569; margin-top: 0;">Here is the permanent public link to your cost breakdown (email and company details are stripped from the shared page).</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; margin: 20px 0;">
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em;">Audit Summary</p>
        <p style="margin: 0; font-size: 22px; font-weight: 700; color: #059669;">Save $${annualSavings}/year ($${monthlySavings}/mo)</p>
        <p style="margin: 6px 0 0 0; font-size: 14px; color: #334155;">Current spend: <strong>$${currentMonthly}/mo</strong> &rarr; Optimised: <strong>$${optimisedMonthly}/mo</strong></p>
      </div>
      <p style="margin: 24px 0;">
        <a href="${params.reportUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">View Full Audit Report</a>
      </p>
      ${
        params.summary.tierClassification === "high_savings"
          ? `<p style="font-size: 14px; color: #334155;">Because your estimated savings exceed $1,000/month, our team at <strong>Meterline</strong> can help capture the full routing &amp; 20% committed-capacity discount with zero migration headache.</p>`
          : ""
      }
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
      <p style="font-size: 12px; color: #94a3b8;">Sent by TokenTrim (by Meterline). Link: ${params.reportUrl}</p>
    </div>
  `;

  if (!apiKey) {
    console.info(
      `[TokenTrim Email Simulated] To=${params.to} | Subject="${subject}" | URL=${params.reportUrl}`
    );
    return { sent: false, mode: "simulated_no_key" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        sender,
        to: [{ email: params.to }],
        subject,
        htmlContent,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      return {
        sent: false,
        mode: "error",
        error: `Brevo API error (${res.status}): ${errBody.slice(0, 200)}`,
      };
    }

    return { sent: true, mode: "brevo" };
  } catch (err) {
    return {
      sent: false,
      mode: "error",
      error: err instanceof Error ? err.message : "Failed to send email via Brevo",
    };
  } finally {
    clearTimeout(timeout);
  }
}
