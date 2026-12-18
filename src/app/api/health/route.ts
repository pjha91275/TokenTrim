import { NextResponse } from "next/server";
import { canSpendLlmToday } from "@/lib/abuse";

export async function GET() {
  const budget = await canSpendLlmToday();
  return NextResponse.json({
    status: "ok",
    databaseConfigured: Boolean(process.env.DATABASE_URL?.trim()),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    dailyLlmCapUsd: budget.capUsd,
    dailyLlmCapRemaining: Math.max(0, Number((budget.capUsd - budget.spentTodayUsd).toFixed(4))),
  });
}
