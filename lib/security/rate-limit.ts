import crypto from "node:crypto";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export interface RateLimitPolicy {
  namespace: string;
  keyParts: Array<string | null | undefined>;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  limit: number;
  unavailable?: boolean;
}

interface MemoryBucket {
  count: number;
  expiresAtMs: number;
}

const memoryRateLimitBuckets = new Map<string, MemoryBucket>();

export function clearInMemoryRateLimitsForTest(): void {
  memoryRateLimitBuckets.clear();
}

export function getClientIpFromRequest(request: Request): string {
  // Only accept headers set by the hosting edge. Generic forwarding headers
  // are client-spoofable unless a trusted proxy is guaranteed to overwrite them.
  const candidates = [
    request.headers.get("x-vercel-forwarded-for"),
    request.headers.get("cf-connecting-ip"),
  ];

  for (const raw of candidates) {
    if (!raw || typeof raw !== "string") continue;
    const candidate = raw.split(",")[0]?.trim();
    if (candidate && candidate.length <= 128 && isIP(candidate) !== 0) {
      return candidate;
    }
  }

  return "unknown";
}

function buildRateLimitBucketKey(
  namespace: string,
  keyParts: Array<string | null | undefined>
): string {
  const salt =
    process.env.EVERLETTER_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "everletter-rate-limit";

  const serialized = [namespace, ...keyParts.map((part) => (part ?? "").trim())]
    .join("|");

  const digest = crypto
    .createHmac("sha256", salt)
    .update(serialized)
    .digest("hex")
    .slice(0, 40);

  return `${namespace}:${digest}`;
}

function consumeMemoryFallback(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): RateLimitDecision {
  const now = Date.now();

  if (memoryRateLimitBuckets.size > 2000) {
    for (const [key, entry] of memoryRateLimitBuckets.entries()) {
      if (entry.expiresAtMs <= now) {
        memoryRateLimitBuckets.delete(key);
      }
    }
  }

  const existing = memoryRateLimitBuckets.get(bucketKey);
  if (!existing || existing.expiresAtMs <= now) {
    const expiresAtMs = now + windowSeconds * 1000;
    memoryRateLimitBuckets.set(bucketKey, { count: 1, expiresAtMs });
    return {
      allowed: 1 <= limit,
      remaining: Math.max(limit - 1, 0),
      retryAfterSeconds: windowSeconds,
      limit,
    };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(
    Math.ceil((existing.expiresAtMs - now) / 1000),
    1
  );
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(limit - existing.count, 0),
    retryAfterSeconds,
    limit,
  };
}

export async function consumeRateLimit(
  policy: RateLimitPolicy
): Promise<RateLimitDecision> {
  const bucketKey = buildRateLimitBucketKey(policy.namespace, policy.keyParts);
  const admin = getSupabaseAdminClient();

  if (admin && typeof admin.rpc === "function") {
    try {
      const { data, error } = await admin.rpc("consume_rate_limit", {
        p_bucket_key: bucketKey,
        p_limit: policy.limit,
        p_window_seconds: policy.windowSeconds,
      });

      const row = Array.isArray(data)
        ? (data[0] as Record<string, unknown> | undefined)
        : data && typeof data === "object"
          ? (data as Record<string, unknown>)
          : undefined;

      if (!error && row && typeof row.allowed === "boolean") {
        return {
          allowed: row.allowed,
          remaining:
            typeof row.remaining === "number"
              ? Math.max(row.remaining, 0)
              : 0,
          retryAfterSeconds:
            typeof row.retry_after_seconds === "number"
              ? Math.max(row.retry_after_seconds, 1)
              : policy.windowSeconds,
          limit: policy.limit,
        };
      }

      if (error && process.env.NODE_ENV === "production") {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: 60,
          limit: policy.limit,
          unavailable: true,
        };
      }
    } catch {
      if (process.env.NODE_ENV === "production") {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: 60,
          limit: policy.limit,
          unavailable: true,
        };
      }
    }
  } else if (process.env.NODE_ENV === "production") {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 60,
      limit: policy.limit,
      unavailable: true,
    };
  }

  return consumeMemoryFallback(
    bucketKey,
    policy.limit,
    policy.windowSeconds
  );
}

export async function enforceRateLimitPolicies(
  policies: RateLimitPolicy[]
): Promise<RateLimitDecision> {
  let mostRestrictive: RateLimitDecision = {
    allowed: true,
    remaining: Number.MAX_SAFE_INTEGER,
    retryAfterSeconds: 0,
    limit: 0,
  };

  for (const policy of policies) {
    const decision = await consumeRateLimit(policy);
    if (decision.unavailable) {
      return decision;
    }
    if (!decision.allowed) {
      return decision;
    }
    if (decision.remaining < mostRestrictive.remaining) {
      mostRestrictive = decision;
    }
  }

  return mostRestrictive;
}

export function rateLimitExceededResponse(
  decision: RateLimitDecision,
  body: Record<string, unknown>
): NextResponse {
  if (decision.unavailable) {
    return NextResponse.json(
      { error: "Rate limiting service is temporarily unavailable." },
      {
        status: 503,
        headers: {
          "Retry-After": String(Math.max(decision.retryAfterSeconds, 1)),
        },
      }
    );
  }

  const retryAfter = String(Math.max(decision.retryAfterSeconds, 1));
  return NextResponse.json(body, {
    status: 429,
    headers: {
      "Retry-After": retryAfter,
      "X-RateLimit-Limit": String(decision.limit),
      "X-RateLimit-Remaining": "0",
    },
  });
}
