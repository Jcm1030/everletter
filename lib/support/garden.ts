import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { GardenSupporterEntry } from "@/lib/support/validation";

export async function getPublicGardenSupporters(): Promise<GardenSupporterEntry[]> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  try {
    // Strictly select display names only from public.garden_entries.
    // The table is populated solely when a support submission is manually CONFIRMED
    // and show_in_garden = true.
    const { data, error } = await supabase
      .from("garden_entries")
      .select("id, display_name, verified_at")
      .order("verified_at", { ascending: false })
      .limit(60);

    if (error || !Array.isArray(data)) {
      return [];
    }

    return data
      .filter(
        (row): row is { id: string; display_name: string; verified_at: string } =>
          typeof row?.id === "string" &&
          typeof row?.display_name === "string" &&
          row.display_name.trim().length >= 2
      )
      .map((row) => ({
        id: row.id,
        displayName: row.display_name.trim(),
        verifiedAt:
          typeof row.verified_at === "string"
            ? row.verified_at
            : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}
