import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { processDueScheduledLetters } from "@/lib/letters/delivery";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function jsonNoStore(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Pragma: "no-cache",
    },
  });
}

function verifyCronAuthorization(request: Request): {
  authorized: boolean;
  configured: boolean;
} {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) {
    return { authorized: false, configured: false };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return { authorized: false, configured: true };
  }

  const providedSecret = authHeader.slice("Bearer ".length).trim();
  const expectedDigest = crypto
    .createHash("sha256")
    .update(configuredSecret, "utf8")
    .digest();
  const providedDigest = crypto
    .createHash("sha256")
    .update(providedSecret, "utf8")
    .digest();

  const matches = crypto.timingSafeEqual(expectedDigest, providedDigest);
  return {
    authorized: matches && providedSecret.length > 0,
    configured: true,
  };
}

async function handleCronRequest(request: Request) {
  const auth = verifyCronAuthorization(request);
  if (!auth.configured) {
    return jsonNoStore(
      { error: "Scheduled delivery worker secret is not configured." },
      503
    );
  }

  if (!auth.authorized) {
    return jsonNoStore(
      { error: "Unauthorized scheduled delivery invocation." },
      401
    );
  }

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    return jsonNoStore(
      { error: "Supabase service role client is not configured." },
      503
    );
  }

  try {
    const summary = await processDueScheduledLetters(adminClient);
    return jsonNoStore({ ok: true, ...summary }, 200);
  } catch {
    return jsonNoStore(
      { ok: false, error: "Scheduled delivery worker encountered an error." },
      500
    );
  }
}

export async function GET(request: Request) {
  return handleCronRequest(request);
}

export async function POST(request: Request) {
  return handleCronRequest(request);
}
