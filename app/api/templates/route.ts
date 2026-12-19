import { NextResponse } from "next/server";
import type { PersonalTemplateRecord } from "@/lib/experiences/types";
import {
  sanitizeInteractiveElements,
  sanitizeMediaItems,
  sanitizePersonalTemplateInput,
  sanitizePlainText,
  sanitizeThemeConfig,
} from "@/lib/experiences/validation";
import {
  extractReferencedManagedMediaIds,
  verifyOwnedMediaIds,
} from "@/lib/letters/media";
import { parseMusicLink } from "@/lib/music/links";
import {
  csrfForbiddenResponse,
  verifySameOriginAndJsonRequest,
} from "@/lib/security/csrf";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mapRowToTemplate(row: Record<string, unknown>): PersonalTemplateRecord {
  const content =
    row.letter_content && typeof row.letter_content === "object"
      ? (row.letter_content as Record<string, unknown>)
      : {};

  let musicProvider: PersonalTemplateRecord["musicProvider"] = null;
  let musicUrl: string | null = null;
  if (typeof row.music_url === "string" && row.music_url.trim()) {
    const parsed = parseMusicLink(row.music_url);
    if (parsed.valid) {
      musicProvider = parsed.link.provider;
      musicUrl = parsed.link.originalUrl;
    }
  }

  return {
    id: String(row.id),
    name: sanitizePlainText(row.name, 100, { fallback: "Saved Template" }),
    occasion: sanitizePlainText(row.occasion, 80, {
      fallback: "Romantic & Love",
    }),
    creationMode: row.creation_mode === "preset" ? "preset" : "custom",
    presetSlug: sanitizePlainText(row.preset_slug, 80) || null,
    theme: sanitizeThemeConfig(row.theme_config),
    recipient: sanitizePlainText(content.recipient, 120, {
      fallback: "Dearest,",
    }),
    body: sanitizePlainText(content.body, 20000, { allowNewlines: true }),
    closing: sanitizePlainText(content.closing, 120, { fallback: "Warmly," }),
    sender: sanitizePlainText(content.sender, 120, {
      fallback: "Someone who cares",
    }),
    interactiveElements: sanitizeInteractiveElements(row.interactive_elements),
    mediaItems: sanitizeMediaItems(row.media_items, { allowBlob: false }),
    musicProvider,
    musicUrl,
    trackInteractions: Boolean(row.track_interactions),
    updatedAt:
      typeof row.updated_at === "string"
        ? row.updated_at
        : new Date().toISOString(),
  };
}

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { templates: [], configured: false },
      { status: 503 }
    );
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { data, error } = await supabase
      .from("personal_templates")
      .select(
        "id, name, occasion, creation_mode, preset_slug, theme_config, letter_content, interactive_elements, media_items, music_provider, music_url, track_interactions, updated_at"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { error: "Unable to load saved templates." },
        { status: 500 }
      );
    }

    const templates = (data ?? []).map((row) =>
      mapRowToTemplate(row as Record<string, unknown>)
    );

    return NextResponse.json({ templates }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved templates." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request);
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = sanitizePersonalTemplateInput(rawBody);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud template storage is not configured.", configured: false },
      { status: 503 }
    );
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Sign in to save private cloud templates." },
        { status: 401 }
      );
    }

    const input = parsed.data;
    const referencedIds = extractReferencedManagedMediaIds(input.mediaItems);
    if (referencedIds.length > 0) {
      const mediaClient = getSupabaseAdminClient() ?? supabase;
      const ownership = await verifyOwnedMediaIds(
        mediaClient,
        user.id,
        referencedIds
      );
      if (!ownership.valid) {
        return NextResponse.json({ error: ownership.error }, { status: 403 });
      }
    }

    const { data, error } = await supabase
      .from("personal_templates")
      .insert({
        name: input.name,
        occasion: input.occasion,
        creation_mode: input.creationMode,
        preset_slug: input.presetSlug,
        theme_config: input.theme,
        letter_content: {
          recipient: input.recipient,
          body: input.body,
          closing: input.closing,
          sender: input.sender,
        },
        interactive_elements: input.interactiveElements,
        media_items: input.mediaItems,
        music_provider: input.musicProvider,
        music_url: input.musicUrl,
        track_interactions: input.trackInteractions,
      })
      .select(
        "id, name, occasion, creation_mode, preset_slug, theme_config, letter_content, interactive_elements, media_items, music_provider, music_url, track_interactions, updated_at"
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Could not save personal template." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { template: mapRowToTemplate(data as Record<string, unknown>) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save personal template." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request, {
    allowEmptyBodyWithoutContentType: true,
  });
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id || !UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Valid template id is required." },
      { status: 400 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud template storage is not configured.", configured: false },
      { status: 503 }
    );
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { error } = await supabase
      .from("personal_templates")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: "Unable to delete template." },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete template." },
      { status: 500 }
    );
  }
}
