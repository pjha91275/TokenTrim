import { createHash } from "node:crypto";
import { getPrismaClient } from "./prisma";

/**
 * Hard ceiling: never allow a visitor-facing key to exceed $5.00/day.
 * Default cap is $2.00/day, configurable downward via DAILY_LLM_SPEND_CAP_USD.
 */
export function getDailyLlmSpendCapUsd(): number {
  const raw = Number(process.env.DAILY_LLM_SPEND_CAP_USD ?? "2.00");
  if (!Number.isFinite(raw) || raw <= 0) return 2.0;
  return Math.min(5.0, raw);
}

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function hashClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const realIp = headers.get("x-real-ip");
  const rawIp = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "127.0.0.1";
  return createHash("sha256").update(rawIp).digest("hex").slice(0, 24);
}

// In-memory fallback stores when DATABASE_URL is absent (local dev / CI)
const memoryRateBuckets = new Map<string, { count: number; resetAt: number }>();
const memoryDailyUsage = new Map<string, { costUsd: number; count: number }>();

export async function checkRateLimit(params: {
  endpoint: "intake" | "reports";
  ipHash: string;
  limit: number;
  windowMs: number;
}): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const key = `${params.endpoint}:${params.ipHash}`;
  const now = Date.now();
  const prisma = getPrismaClient();

  if (prisma) {
    try {
      const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });
      if (!existing || existing.resetAt.getTime() <= now) {
        const nextReset = new Date(now + params.windowMs);
        await prisma.rateLimitBucket.upsert({
          where: { key },
          update: { count: 1, resetAt: nextReset },
          create: { key, count: 1, resetAt: nextReset },
        });
        return {
          allowed: true,
          remaining: Math.max(0, params.limit - 1),
          retryAfterSeconds: Math.ceil(params.windowMs / 1000),
        };
      }

      if (existing.count >= params.limit) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((existing.resetAt.getTime() - now) / 1000)
        );
        return { allowed: false, remaining: 0, retryAfterSeconds };
      }

      const updated = await prisma.rateLimitBucket.update({
        where: { key },
        data: { count: { increment: 1 } },
      });

      return {
        allowed: true,
        remaining: Math.max(0, params.limit - updated.count),
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((updated.resetAt.getTime() - now) / 1000)
        ),
      };
    } catch {
      // Fall through to in-memory limiter if DB hiccups
    }
  }

  const bucket = memoryRateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    memoryRateBuckets.set(key, { count: 1, resetAt: now + params.windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, params.limit - 1),
      retryAfterSeconds: Math.ceil(params.windowMs / 1000),
    };
  }

  if (bucket.count >= params.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, params.limit - bucket.count),
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

export async function canSpendLlmToday(): Promise<{
  allowed: boolean;
  spentTodayUsd: number;
  capUsd: number;
}> {
  const dateKey = getUtcDateKey();
  const capUsd = getDailyLlmSpendCapUsd();
  const prisma = getPrismaClient();

  if (prisma) {
    try {
      const row = await prisma.dailyLlmUsage.findUnique({ where: { dateKey } });
      const spent = row?.estimatedCostUsd ?? 0;
      return { allowed: spent < capUsd, spentTodayUsd: spent, capUsd };
    } catch {
      // Fallback below
    }
  }

  const mem = memoryDailyUsage.get(dateKey);
  const spent = mem?.costUsd ?? 0;
  return { allowed: spent < capUsd, spentTodayUsd: spent, capUsd };
}

export async function recordLlmSpendToday(costUsd: number): Promise<void> {
  if (costUsd <= 0) return;
  const dateKey = getUtcDateKey();
  const prisma = getPrismaClient();

  if (prisma) {
    try {
      await prisma.dailyLlmUsage.upsert({
        where: { dateKey },
        update: {
          estimatedCostUsd: { increment: costUsd },
          requestCount: { increment: 1 },
        },
        create: {
          dateKey,
          estimatedCostUsd: costUsd,
          requestCount: 1,
        },
      });
      return;
    } catch {
      // Fallback below
    }
  }

  const prev = memoryDailyUsage.get(dateKey) ?? { costUsd: 0, count: 0 };
  memoryDailyUsage.set(dateKey, {
    costUsd: prev.costUsd + costUsd,
    count: prev.count + 1,
  });
}
