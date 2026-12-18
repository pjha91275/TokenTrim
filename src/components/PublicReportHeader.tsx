"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy } from "lucide-react";

interface PublicReportHeaderProps {
  reportId: string;
  currentMonthlySpend: number;
  optimisedMonthlySpend: number;
  totalAnnualSavings: number;
}

export function PublicReportHeader({
  reportId,
  currentMonthlySpend,
  optimisedMonthlySpend,
  totalAnnualSavings,
}: PublicReportHeaderProps) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    const url = `${window.location.origin}/r/${reportId}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tweetText = encodeURIComponent(
    `LLM Cost Audit via TokenTrim: cutting monthly spend from $${Math.round(
      currentMonthlySpend
    ).toLocaleString()} to $${Math.round(
      optimisedMonthlySpend
    ).toLocaleString()} ($${Math.round(
      totalAnnualSavings
    ).toLocaleString()}/yr saved).`
  );

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
            Public Shareable Audit
          </span>
          <span className="font-mono text-xs text-slate-500">ID: {reportId}</span>
        </div>
        <p className="mt-1.5 text-sm text-slate-600">
          Email and company details are automatically stripped from this public
          link.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" /> Copy Link
            </>
          )}
        </button>
        <a
          href={`https://twitter.com/intent/tweet?text=${tweetText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
        >
          Share on X
        </a>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Run Your Own Audit
        </Link>
      </div>
    </div>
  );
}
