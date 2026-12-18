import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicReportHeader } from "@/components/PublicReportHeader";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { getPublicReportById } from "@/lib/storage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    return {
      title: "Report Not Found — TokenTrim",
      description: "This LLM cost audit report could not be found.",
    };
  }

  const annual = Math.round(report.summary.totalAnnualSavings).toLocaleString(
    "en-US"
  );
  const current = Math.round(report.summary.currentMonthlySpend).toLocaleString(
    "en-US"
  );
  const optimised = Math.round(
    report.summary.optimisedMonthlySpend
  ).toLocaleString("en-US");

  const title = `LLM Cost Audit: Save $${annual}/yr (${report.summary.savingsPct}% cut) — TokenTrim`;
  const description = `Monthly LLM spend reduced from $${current}/mo to $${optimised}/mo across ${report.workloads.length} workload(s).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function ReportBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PublicReportHeader
        reportId={report.id}
        currentMonthlySpend={report.summary.currentMonthlySpend}
        optimisedMonthlySpend={report.summary.optimisedMonthlySpend}
        totalAnnualSavings={report.summary.totalAnnualSavings}
      />
      <ResultsDashboard
        summary={report.summary}
        workloads={report.workloads}
        isPublicReport
      />
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    </div>
  );
}

export default function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white font-mono text-sm font-bold">
              TT
            </div>
            <span className="font-bold tracking-tight text-slate-900">
              TokenTrim
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-200">
              by Meterline
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
          >
            Audit Your Stack
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Suspense fallback={<ReportSkeleton />}>
          <ReportBody params={params} />
        </Suspense>
      </main>
    </div>
  );
}
