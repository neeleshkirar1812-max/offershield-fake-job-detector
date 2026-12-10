interface BucketEntry {
  timestamps: number[];
}

const BUCKETS = new Map<string, BucketEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

export function checkRateLimit(
  key: string,
  limit: number = 30,
  windowMs: number = 60_000
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  const entry = BUCKETS.get(key) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0] || now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    BUCKETS.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  entry.timestamps.push(now);
  BUCKETS.set(key, entry);

  // Periodic cleanup to avoid unbounded map growth
  if (BUCKETS.size > 2000) {
    for (const [k, v] of BUCKETS.entries()) {
      if (v.timestamps.every((t) => t <= cutoff)) {
        BUCKETS.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Database-persisted fixed-window rate limiter for abuse-sensitive write routes.
 * Falls back transparently to in-memory sliding-window limiting if DB is unavailable.
 */
export async function checkPersistentRateLimit(
  key: string,
  limit: number = 30,
  windowMs: number = 60_000
): Promise<RateLimitResult> {
  try {
    const { prisma } = await import("./prisma");
    const now = new Date();
    const existing = await prisma.rateLimitBucket.findUnique({
      where: { bucketKey: key },
    });

    if (!existing || existing.windowEnd <= now) {
      await prisma.rateLimitBucket.upsert({
        where: { bucketKey: key },
        create: {
          bucketKey: key,
          hits: 1,
          windowEnd: new Date(now.getTime() + windowMs),
        },
        update: {
          hits: 1,
          windowEnd: new Date(now.getTime() + windowMs),
        },
      });
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: 0,
      };
    }

    if (existing.hits >= limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.windowEnd.getTime() - now.getTime()) / 1000)
      );
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    const updated = await prisma.rateLimitBucket.update({
      where: { bucketKey: key },
      data: { hits: { increment: 1 } },
    });

    return {
      allowed: true,
      remaining: Math.max(0, limit - updated.hits),
      retryAfterSeconds: 0,
    };
  } catch {
    return checkRateLimit(key, limit, windowMs);
  }
}
