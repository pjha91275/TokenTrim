"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Mail, Send } from "lucide-react";
import type { CostAuditSummary, WorkloadLine } from "@/lib/types";

interface LeadCaptureFormProps {
  workloads: WorkloadLine[];
  summary: CostAuditSummary;
  preferredIntent?: "save_report" | "book_meterline_call" | "price_drop_alert";
}

export function LeadCaptureForm({
  workloads,
  summary,
  preferredIntent,
}: LeadCaptureFormProps) {
  const defaultIntent =
    preferredIntent ??
    (summary.tierClassification === "high_savings"
      ? "book_meterline_call"
      : summary.tierClassification === "already_lean"
      ? "price_drop_alert"
      : "save_report");

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [intent, setIntent] = useState(defaultIntent);
  const [website, setWebsite] = useState(""); // honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    reportId: string;
    reportPath: string;
    reportUrl: string;
    emailStatus: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName,
          role,
          monthlySpendBand,
          intent,
          workloads,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to save report. Please verify your email.");
      } else {
        setSavedResult({
          reportId: data.reportId,
          reportPath: data.reportPath,
          reportUrl: data.reportUrl,
          emailStatus: data.emailStatus,
        });
      }
    } catch {
      setError("Network error while saving report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!savedResult) return;
    const shareUrl = `${window.location.origin}${savedResult.reportPath}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (savedResult) {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${savedResult.reportPath}`
        : savedResult.reportUrl;
    const tweetText = encodeURIComponent(
      `Just audited our LLM API stack with TokenTrim: we can cut monthly spend from $${Math.round(
        summary.currentMonthlySpend
      ).toLocaleString()} to $${Math.round(
        summary.optimisedMonthlySpend
      ).toLocaleString()} ($${Math.round(
        summary.totalAnnualSavings
      ).toLocaleString()}/yr saved).`
    );
    const tweetUrl = `https://twitter.com/intent/tweet?text=${tweetText}&url=${encodeURIComponent(
      shareUrl
    )}`;

    return (
      <section
        id="save-report"
        className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Check className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-slate-900">
              Report saved &amp; share link ready
            </h3>
            <p className="mt-1 text-sm text-slate-700">
              {savedResult.emailStatus === "resend"
                ? `We emailed your report link to ${email}. `
                : `Your shareable audit is saved. `}
              Email and company details are stripped from the public URL.
            </p>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                readOnly
                aria-label="Public shareable report URL"
                value={shareUrl}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy link
                    </>
                  )}
                </button>
                <a
                  href={savedResult.reportPath}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 transition"
                >
                  <ExternalLink className="h-4 w-4" /> View public page
                </a>
                <a
                  href={tweetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 transition"
                >
                  Share on X
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="save-report"
      aria-labelledby="save-report-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Mail className="h-5 w-5" />
        </div>
        <div>
          <h3
            id="save-report-heading"
            className="text-lg font-semibold text-slate-900"
          >
            {summary.tierClassification === "already_lean"
              ? "Get notified when model prices drop for your stack"
              : summary.tierClassification === "high_savings"
              ? "Save this report & lock in Meterline capacity savings"
              : "Email & share this cost audit"}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Get a permanent public link (with rich OG preview card) to share with
            your team. Your email and company name are never shown on the public
            report.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* Honeypot */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website-hp">Website</label>
          <input
            id="website-hp"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="lead-email"
            className="block text-sm font-medium text-slate-800"
          >
            Work email <span className="text-rose-600">*</span>
          </label>
          <input
            id="lead-email"
            type="email"
            required
            placeholder="alex@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>

        <div>
          <label
            htmlFor="lead-company"
            className="block text-sm font-medium text-slate-700"
          >
            Company name <span className="text-xs text-slate-400">(optional)</span>
          </label>
          <input
            id="lead-company"
            type="text"
            placeholder="Acme AI"
            maxLength={120}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-role"
            className="block text-sm font-medium text-slate-700"
          >
            Role <span className="text-xs text-slate-400">(optional)</span>
          </label>
          <input
            id="lead-role"
            type="text"
            placeholder="VP Engineering / CTO"
            maxLength={100}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="lead-spend-band"
            className="block text-sm font-medium text-slate-700"
          >
            Monthly LLM spend band{" "}
            <span className="text-xs text-slate-400">(optional)</span>
          </label>
          <select
            id="lead-spend-band"
            value={monthlySpendBand}
            onChange={(e) => setMonthlySpendBand(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            <option value="">Select spend band</option>
            <option value="under_500">Under $500 / mo</option>
            <option value="500_2000">$500 – $2,000 / mo</option>
            <option value="2000_10000">$2,000 – $10,000 / mo</option>
            <option value="10000_plus">$10,000+ / mo</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="lead-intent"
            className="block text-sm font-medium text-slate-700"
          >
            What would you like?
          </label>
          <select
            id="lead-intent"
            value={intent}
            onChange={(e) =>
              setIntent(
                e.target.value as
                  | "save_report"
                  | "book_meterline_call"
                  | "price_drop_alert"
              )
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            <option value="save_report">Save &amp; email shareable report</option>
            <option value="book_meterline_call">
              Save report + book 15-min Meterline capacity call
            </option>
            <option value="price_drop_alert">
              Save report + notify me when model prices drop
            </option>
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            Zero spam. Shareable report strips all personal &amp; company info.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 transition cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Generating Report..." : "Save & Get Shareable Link"}
          </button>
        </div>
      </form>
    </section>
  );
}
