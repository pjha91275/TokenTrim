"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { TASK_TYPE_LABELS } from "@/lib/models";
import type { CostAuditSummary, WorkloadLine } from "@/lib/types";
import { LeadCaptureForm } from "./LeadCaptureForm";
import { SavingsChart } from "./SavingsChart";

interface ResultsDashboardProps {
  summary: CostAuditSummary;
  workloads: WorkloadLine[];
  isPublicReport?: boolean;
}

function usd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount > 0 && amount < 10 ? 2 : 0,
  });
}

function tierBadgeClass(tier: string): string {
  switch (tier) {
    case "frontier":
      return "bg-indigo-50 text-indigo-800 border-indigo-200";
    case "strong":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "economy":
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function ResultsDashboard({
  summary,
  workloads,
  isPublicReport = false,
}: ResultsDashboardProps) {
  const [expandedLines, setExpandedLines] = useState<Record<string, boolean>>(
    {}
  );
  const [preferredIntent, setPreferredIntent] = useState<
    "save_report" | "book_meterline_call" | "price_drop_alert" | undefined
  >(undefined);

  function toggleLineDetails(id: string) {
    setExpandedLines((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function jumpToLeadForm(
    intent: "save_report" | "book_meterline_call" | "price_drop_alert"
  ) {
    setPreferredIntent(intent);
    const el = document.getElementById("save-report");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="space-y-6">
      {/* Headline Numbers */}
      <section
        aria-label="Audit headline summary"
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
            {usd(summary.currentMonthlySpend)}
            <span className="text-base font-medium text-slate-500">/mo</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Uncached, single-model baseline across {summary.lines.length}{" "}
            {summary.lines.length === 1 ? "workload" : "workloads"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Optimised Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
            {usd(summary.optimisedMonthlySpend)}
            <span className="text-base font-medium text-slate-500">/mo</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            Self-serve: <strong>{usd(summary.optimisedSelfServeSpend)}/mo</strong>{" "}
            &rarr; with Meterline 20%:{" "}
            <strong>{usd(summary.optimisedMonthlySpend)}/mo</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Total Annual Savings
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
              <TrendingDown className="h-3.5 w-3.5" />
              {summary.savingsPct}% cut
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-700 tabular-nums sm:text-4xl">
            {usd(summary.totalAnnualSavings)}
            <span className="text-base font-medium text-emerald-700/80">/yr</span>
          </p>
          <p className="mt-1.5 text-xs text-emerald-900/80 tabular-nums">
            <strong>{usd(summary.totalMonthlySavings)}/mo</strong> saved (
            {usd(summary.monthlySelfServeSavings)} self-serve +{" "}
            {usd(summary.monthlyCommittedSavings)} Meterline)
          </p>
        </div>
      </section>

      {/* Conditional Business Logic Callouts */}
      {summary.tierClassification === "high_savings" && (
        <section
          aria-label="Meterline high-savings recommendation"
          className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 p-6 text-white shadow-md"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 px-3 py-1 text-xs font-semibold text-indigo-200 border border-indigo-400/30">
                <Building2 className="h-3.5 w-3.5" />
                High-Savings Opportunity (&gt;$1,000/mo)
              </div>
              <h3 className="text-xl font-bold">
                Capture {usd(summary.totalMonthlySavings)}/month faster with
                Meterline
              </h3>
              <p className="max-w-2xl text-sm text-slate-300">
                Manual model migrations and custom routers take engineering weeks.
                Meterline&apos;s drop-in routing gateway handles difficulty-based
                model switching plus an instant flat 20% committed-use discount (
                {usd(summary.monthlyCommittedSavings)}/mo extra savings shown
                above).
              </p>
            </div>
            {!isPublicReport && (
              <button
                type="button"
                onClick={() => jumpToLeadForm("book_meterline_call")}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 shadow hover:bg-indigo-50 transition cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Claim 20% Meterline Discount
              </button>
            )}
          </div>
        </section>
      )}

      {summary.tierClassification === "already_lean" && (
        <section
          aria-label="Already lean stack notice"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Honest Check: Already Cost-Efficient
              </div>
              <h3 className="text-lg font-semibold text-slate-900">
                Your savings are under $50/month—we won&apos;t invent fake savings.
              </h3>
              <p className="text-sm text-slate-600">
                Your current model choices and volume are already lean. The best
                move is getting notified automatically when providers cut token
                prices for your exact stack.
              </p>
            </div>
            {!isPublicReport && (
              <button
                type="button"
                onClick={() => jumpToLeadForm("price_drop_alert")}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              >
                <Bell className="h-4 w-4 text-slate-700" />
                Tell me when prices drop
              </button>
            )}
          </div>
        </section>
      )}

      {/* Savings Breakdown Chart */}
      <SavingsChart summary={summary} />

      {/* Per-Line Breakdown & Top 3 Model Comparison */}
      <section aria-labelledby="per-line-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3
            id="per-line-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Per-Workload Recommendations &amp; Top 3 Model Options
          </h3>
          <span className="text-xs text-slate-500">
            Every recommendation backed by published pricing &amp; benchmarks
          </span>
        </div>

        {summary.lines.map((line) => {
          const isExpanded = Boolean(expandedLines[line.lineId]);
          const lineMonthlySaved = roundDisplay(
            line.currentMonthlyCost - line.optimisedWithMeterlineCost
          );
          return (
            <article
              key={line.lineId}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
            >
              {/* Header row */}
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-semibold text-slate-900">
                      {line.lineName}
                    </h4>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {TASK_TYPE_LABELS[line.taskType]}
                    </span>
                  </div>
                  <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-700">
                    <span className="font-medium text-slate-900">
                      {line.currentModelName} ({usd(line.currentMonthlyCost)}/mo)
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                    <span className="font-semibold text-emerald-700">
                      {line.recommendedModelName} (
                      {usd(line.optimisedWithMeterlineCost)}/mo optimised)
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-3 self-start sm:self-center">
                  <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-right border border-emerald-200/70">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                      Line Savings
                    </p>
                    <p className="text-lg font-bold text-emerald-700 tabular-nums">
                      {usd(lineMonthlySaved)}/mo
                    </p>
                  </div>
                </div>
              </div>

              {/* 1-sentence reason */}
              <p className="text-sm text-slate-700 leading-relaxed">
                {line.recommendationReason}
              </p>

              {/* Step-by-step lever chain toggle */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleLineDetails(line.lineId)}
                  aria-expanded={isExpanded}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 cursor-pointer"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="h-4 w-4" /> Hide step-by-step lever
                      math
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" /> Inspect step-by-step
                      lever math &amp; assumptions
                    </>
                  )}
                </button>

                {isExpanded && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2.5">
                    <div className="grid gap-2 sm:grid-cols-5">
                      <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                        <p className="text-slate-500">Baseline</p>
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {usd(line.currentMonthlyCost)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                        <p className="text-slate-500">1. Downgrade</p>
                        <p className="font-semibold text-emerald-700 tabular-nums">
                          -{usd(line.levers.downgradeSavings)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                        <p className="text-slate-500">2. Caching</p>
                        <p className="font-semibold text-teal-700 tabular-nums">
                          -{usd(line.levers.cachingSavings)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                        <p className="text-slate-500">3. Batch</p>
                        <p className="font-semibold text-sky-700 tabular-nums">
                          -{usd(line.levers.batchSavings)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                        <p className="text-slate-500">4. Routing + 5. 20%</p>
                        <p className="font-semibold text-indigo-700 tabular-nums">
                          -
                          {usd(
                            line.levers.routingSavings +
                              line.levers.committedCapacitySavings
                          )}
                        </p>
                      </div>
                    </div>
                    <p>
                      <strong>Caching:</strong> {line.cachingRationale}
                    </p>
                    <p>
                      <strong>Routing:</strong> {line.routingRationale}
                    </p>
                    <p>
                      <strong>Volume:</strong>{" "}
                      {(line.monthlyInputTokens / 1_000_000).toFixed(2)}M input
                      tokens + {(line.monthlyOutputTokens / 1_000_000).toFixed(2)}
                      M output tokens / month.
                    </p>
                  </div>
                )}
              </div>

              {/* Top 3 Model Options Comparison Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Top Eligible Options</th>
                      <th className="px-4 py-2.5">Quality Tier</th>
                      <th className="px-4 py-2.5">Uncached Cost</th>
                      <th className="px-4 py-2.5">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {line.topThreeOptions.map((opt) => (
                      <tr
                        key={opt.modelId}
                        className={opt.isRecommended ? "bg-emerald-50/40" : ""}
                      >
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{opt.modelName}</span>
                            {opt.isRecommended && (
                              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                                Best Fit
                              </span>
                            )}
                            {opt.isCurrent && (
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                                Current
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {opt.providerLabel}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${tierBadgeClass(
                              opt.qualityTier
                            )}`}
                          >
                            {opt.qualityTier}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <div className="font-semibold text-slate-900">
                            {usd(opt.monthlyCostUncached)}/mo
                          </div>
                          {opt.monthlySavingsVsCurrent > 0 && (
                            <div className="text-xs text-emerald-700">
                              Save {usd(opt.monthlySavingsVsCurrent)}/mo
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 max-w-xs">
                          {opt.tradeoffNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
      </section>

      {/* Lead Capture Form (only shown on interactive calculator, never on public shared URL) */}
      {!isPublicReport && (
        <LeadCaptureForm
          workloads={workloads}
          summary={summary}
          preferredIntent={preferredIntent}
        />
      )}
    </div>
  );
}

function roundDisplay(n: number): number {
  return Math.max(0, Math.round((n + Number.EPSILON) * 100) / 100);
}
