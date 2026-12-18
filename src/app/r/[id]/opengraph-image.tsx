import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/storage";

export const alt = "TokenTrim LLM Cost Audit Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  const annualSavings = report
    ? `$${Math.round(report.summary.totalAnnualSavings).toLocaleString("en-US")}`
    : "$0";
  const monthlySavings = report
    ? `$${Math.round(report.summary.totalMonthlySavings).toLocaleString("en-US")}`
    : "$0";
  const currentMonthly = report
    ? `$${Math.round(report.summary.currentMonthlySpend).toLocaleString("en-US")}`
    : "$0";
  const optimisedMonthly = report
    ? `$${Math.round(report.summary.optimisedMonthlySpend).toLocaleString("en-US")}`
    : "$0";
  const savingsPct = report ? `${report.summary.savingsPct}%` : "0%";
  const lineCount = report ? report.workloads.length : 0;
  const workloadLabel = lineCount === 1 ? "workload" : "workloads";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#10b981",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "20px",
              }}
            >
              TT
            </div>
            <div style={{ display: "flex", fontSize: "28px", fontWeight: 700 }}>
              TokenTrim by Meterline
            </div>
          </div>
          <div
            style={{
              display: "flex",
              background: "rgba(16, 185, 129, 0.18)",
              border: "1px solid rgba(16, 185, 129, 0.45)",
              color: "#6ee7b7",
              padding: "8px 18px",
              borderRadius: "999px",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            {`${savingsPct} Spend Reduction`}
          </div>
        </div>

        {/* Center savings callout */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              color: "#94a3b8",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              fontWeight: 600,
            }}
          >
            Estimated Annual LLM Savings
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "88px",
              fontWeight: 800,
              color: "#34d399",
              lineHeight: 1,
            }}
          >
            {`${annualSavings} / year`}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              color: "#cbd5e1",
              marginTop: "6px",
            }}
          >
            {`${monthlySavings}/mo saved across ${lineCount} ${workloadLabel}`}
          </div>
        </div>

        {/* Bottom before -> after */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(148, 163, 184, 0.25)",
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", gap: "48px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div style={{ display: "flex", fontSize: "18px", color: "#94a3b8" }}>
                Current Monthly
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "34px",
                  fontWeight: 700,
                  color: "#f8fafc",
                }}
              >
                {`${currentMonthly}/mo`}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div style={{ display: "flex", fontSize: "18px", color: "#94a3b8" }}>
                Optimised Monthly
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "34px",
                  fontWeight: 700,
                  color: "#6ee7b7",
                }}
              >
                {`${optimisedMonthly}/mo`}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", fontSize: "20px", color: "#94a3b8" }}>
            Public Audit • PII Stripped
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
