import { NextResponse } from "next/server";
import { getPublicGardenSupporters } from "@/lib/support/garden";

export async function GET() {
  const entries = await getPublicGardenSupporters();
  return NextResponse.json(
    {
      entries: entries.map((entry) => ({
        id: entry.id,
        displayName: entry.displayName,
        verifiedAt: entry.verifiedAt,
      })),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}
