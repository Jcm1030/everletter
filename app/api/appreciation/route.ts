import { NextResponse } from "next/server";
import { getPublicAppreciationPortraits } from "@/lib/support/appreciation-server";

export async function GET() {
  const portraits = await getPublicAppreciationPortraits();

  return NextResponse.json(
    {
      portraits,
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
