import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getPrismaClient } from "./prisma";
import type { CostAuditSummary, WorkloadLine } from "./types";

export interface PublicReportRecord {
  id: string;
  workloads: WorkloadLine[];
  summary: CostAuditSummary;
  createdAt: string;
}

interface LocalFallbackStore {
  reports: Record<string, PublicReportRecord>;
  leads: Array<{
    reportId: string;
    email: string;
    companyName?: string;
    role?: string;
    monthlySpendBand?: string;
    intent: string;
    emailSent: boolean;
    createdAt: string;
  }>;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const FALLBACK_FILE = path.join(DATA_DIR, "dev-store.json");

const globalStore = globalThis as unknown as {
  __tokentrimFallbackStore?: LocalFallbackStore;
};

function readLocalStore(): LocalFallbackStore {
  if (globalStore.__tokentrimFallbackStore) {
    return globalStore.__tokentrimFallbackStore;
  }
  try {
    if (existsSync(FALLBACK_FILE)) {
      const parsed = JSON.parse(
        readFileSync(FALLBACK_FILE, "utf8")
      ) as LocalFallbackStore;
      globalStore.__tokentrimFallbackStore = parsed;
      return parsed;
    }
  } catch {
    // Ignore read error in serverless/read-only environments
  }
  const empty: LocalFallbackStore = { reports: {}, leads: [] };
  globalStore.__tokentrimFallbackStore = empty;
  return empty;
}

function writeLocalStore(store: LocalFallbackStore): void {
  globalStore.__tokentrimFallbackStore = store;
  try {
    if (!existsSync(DATA_DIR)) {
      mkdirSync(DATA_DIR, { recursive: true });
    }
    writeFileSync(FALLBACK_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // Serverless environments without writable fs retain globalThis in-memory store
  }
}

export function generateReportId(): string {
  return randomBytes(6).toString("base64url");
}

/**
 * Strips any accidental PII or client-only properties from workloads before storing.
 */
export function sanitizeWorkloadsForPublicStorage(
  workloads: WorkloadLine[]
): WorkloadLine[] {
  return workloads.map((w) => ({
    id: w.id,
    name: w.name,
    provider: w.provider,
    modelId: w.modelId,
    requestsPerMonth: w.requestsPerMonth,
    avgInputTokens: w.avgInputTokens,
    avgOutputTokens: w.avgOutputTokens,
    taskType: w.taskType,
    qualityRequirement: w.qualityRequirement,
    repeatedPrefixPct: w.repeatedPrefixPct,
    batchEligiblePct: w.batchEligiblePct,
  }));
}

export async function saveReportAndLead(params: {
  workloads: WorkloadLine[];
  summary: CostAuditSummary;
  lead: {
    email: string;
    companyName?: string;
    role?: string;
    monthlySpendBand?: string;
    intent: string;
  };
}): Promise<{ reportId: string; storageMode: "postgres" | "local_fallback" }> {
  const reportId = generateReportId();
  const cleanWorkloads = sanitizeWorkloadsForPublicStorage(params.workloads);
  const prisma = getPrismaClient();

  if (prisma) {
    await prisma.report.create({
      data: {
        id: reportId,
        workloadsJson: JSON.parse(JSON.stringify(cleanWorkloads)),
        summaryJson: JSON.parse(JSON.stringify(params.summary)),
        currentMonthlySpend: params.summary.currentMonthlySpend,
        optimisedMonthlySpend: params.summary.optimisedMonthlySpend,
        annualSavings: params.summary.totalAnnualSavings,
        lead: {
          create: {
            email: params.lead.email,
            companyName: params.lead.companyName || null,
            role: params.lead.role || null,
            monthlySpendBand: params.lead.monthlySpendBand || null,
            intent: params.lead.intent,
          },
        },
      },
    });
    return { reportId, storageMode: "postgres" };
  }

  const store = readLocalStore();
  const now = new Date().toISOString();
  store.reports[reportId] = {
    id: reportId,
    workloads: cleanWorkloads,
    summary: params.summary,
    createdAt: now,
  };
  store.leads.push({
    reportId,
    email: params.lead.email,
    companyName: params.lead.companyName || undefined,
    role: params.lead.role || undefined,
    monthlySpendBand: params.lead.monthlySpendBand || undefined,
    intent: params.lead.intent,
    emailSent: false,
    createdAt: now,
  });
  writeLocalStore(store);
  return { reportId, storageMode: "local_fallback" };
}

export async function markLeadEmailSent(reportId: string): Promise<void> {
  const prisma = getPrismaClient();
  if (prisma) {
    try {
      await prisma.lead.update({
        where: { reportId },
        data: { emailSent: true },
      });
    } catch {
      // Non-fatal
    }
    return;
  }

  const store = readLocalStore();
  const lead = store.leads.find((l) => l.reportId === reportId);
  if (lead) {
    lead.emailSent = true;
    writeLocalStore(store);
  }
}

/**
 * Fetches ONLY public report data (models, volumes, computed savings).
 * Deliberately never selects or joins the Lead table so email & company name
 * can never leak to public `/r/[id]` routes or OG image generators.
 */
export async function getPublicReportById(
  id: string
): Promise<PublicReportRecord | null> {
  if (!id || id.length > 32) return null;

  const prisma = getPrismaClient();
  if (prisma) {
    try {
      const row = await prisma.report.findUnique({
        where: { id },
        select: {
          id: true,
          workloadsJson: true,
          summaryJson: true,
          createdAt: true,
        },
      });
      if (!row) return null;
      return {
        id: row.id,
        workloads: row.workloadsJson as unknown as WorkloadLine[],
        summary: row.summaryJson as unknown as CostAuditSummary,
        createdAt: row.createdAt.toISOString(),
      };
    } catch {
      return null;
    }
  }

  const store = readLocalStore();
  return store.reports[id] ?? null;
}
