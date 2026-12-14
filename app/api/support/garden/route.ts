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
    { status: 200 }
  );
}
