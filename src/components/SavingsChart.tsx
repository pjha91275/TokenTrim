"use client";

import type { CostAuditSummary } from "@/lib/types";

interface SavingsChartProps {
  summary: CostAuditSummary;
}

function formatMoney(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 10 ? 2 : 0,
  });
}

export function SavingsChart({ summary }: SavingsChartProps) {
  const { totalLevers, currentMonthlySpend, totalMonthlySavings } = summary;

  const levers = [
    {
      key: "downgrade",
      label: "1. Model Downgrade",
      desc: "Right-sizing to the cheapest model that meets your task quality bar",
      value: totalLevers.downgradeSavings,
      color: "bg-emerald-600",
      dotColor: "bg-emerald-600",
    },
    {
      key: "caching",
      label: "2. Prompt Caching",
      desc: "Applied to the recommended model's repeated prefix only",
      value: totalLevers.cachingSavings,
      color: "bg-teal-600",
      dotColor: "bg-teal-600",
    },
    {
      key: "batch",
      label: "3. Batch Pricing",
      desc: "Applied to post-cache spend for async 24h traffic",
      value: totalLevers.batchSavings,
      color: "bg-sky-600",
      dotColor: "bg-sky-600",
    },
    {
      key: "routing",
      label: "4. Intelligent Routing",
      desc: "Routes 20–35% of routine turns to an economy model",
      value: totalLevers.routingSavings,
      color: "bg-violet-600",
      dotColor: "bg-violet-600",
    },
    {
      key: "committed",
      label: "5. Meterline Committed (20%)",
      desc: "Flat 20% committed-use discount on remaining spend",
      value: totalLevers.committedCapacitySavings,
      color: "bg-indigo-600",
      dotColor: "bg-indigo-600",
    },
  ];

  const maxBaseline = Math.max(currentMonthlySpend, 1);

  return (
    <section
      aria-labelledby="savings-chart-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="savings-chart-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Savings Breakdown by Lever
          </h3>
          <p className="text-sm text-slate-600">
            Applied sequentially so savings are never double-counted.
          </p>
        </div>
        <div className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 tabular-nums">
          Total Monthly Reduction: {formatMoney(totalMonthlySavings)} (
          {summary.savingsPct}%)
        </div>
      </div>

      {/* Stacked proportion bar */}
      <div className="mt-5">
        <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-600">
          <span>Spend Distribution vs. Current Baseline ({formatMoney(currentMonthlySpend)}/mo)</span>
          <span className="tabular-nums">
            Optimised: {formatMoney(summary.optimisedMonthlySpend)}/mo
          </span>
        </div>
        <div
          className="flex h-6 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200"
          role="img"
          aria-label={`Stacked monthly savings distribution totaling ${formatMoney(
            totalMonthlySavings
          )} out of ${formatMoney(currentMonthlySpend)} baseline spend`}
        >
          {levers.map((lever) => {
            const pct = (lever.value / maxBaseline) * 100;
            if (pct <= 0.3) return null;
            return (
              <div
                key={lever.key}
                style={{ width: `${pct}%` }}
                className={`${lever.color} transition-all duration-300`}
                title={`${lever.label}: ${formatMoney(lever.value)}/mo`}
              />
            );
          })}
          <div
            style={{
              width: `${Math.max(
                0,
                (summary.optimisedMonthlySpend / maxBaseline) * 100
              )}%`,
            }}
            className="bg-slate-800 transition-all duration-300"
            title={`Remaining optimised spend: ${formatMoney(
              summary.optimisedMonthlySpend
            )}/mo`}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-800" />
            Remaining Optimised Spend ({formatMoney(summary.optimisedMonthlySpend)}/mo)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Captured Savings ({formatMoney(totalMonthlySavings)}/mo)
          </span>
        </div>
      </div>

      {/* Per-lever bars */}
      <div className="mt-6 space-y-4">
        {levers.map((lever) => {
          const shareOfSavings =
            totalMonthlySavings > 0
              ? Math.round((lever.value / totalMonthlySavings) * 100)
              : 0;
          const barWidth = Math.min(
            100,
            Math.max(lever.value > 0 ? 2 : 0, (lever.value / maxBaseline) * 100)
          );
          return (
            <div key={lever.key} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${lever.dotColor}`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-slate-900">
                    {lever.label}
                  </span>
                  <span className="hidden text-xs text-slate-500 sm:inline">
                    — {lever.desc}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900 tabular-nums">
                  {formatMoney(lever.value)}/mo{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({shareOfSavings}% of savings)
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${lever.color} transition-all duration-300`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 leading-relaxed border border-slate-200/80">
        <strong className="font-semibold text-slate-800">
          Zero double-counting guarantee:
        </strong>{" "}
        Prompt caching is priced using the <em>recommended</em> model&apos;s cache
        rates—not the replaced frontier model. Batch discounts apply only to the
        remaining post-cache cost, routing applies only to the remaining
        post-batch share (when not already on an economy model), and Meterline&apos;s
        flat 20% committed capacity discount applies only to the final remaining
        spend.
      </div>
    </section>
  );
}
