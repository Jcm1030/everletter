import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  mapLetterRowToDraftPayload,
  mapLetterRowToSummary,
  sanitizeGuidedLetterPayload,
} from "@/lib/letters/drafts";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const LETTER_SELECT_COLUMNS =
  "id, share_token, status, wizard_step, client_draft_key, occasion_slug, occasion, creation_mode, preset_slug, recipient_name, recipient_salutation, body, closing_line, sender_display_name, is_anonymous, paper_tone, theme_config, interactive_elements, media_items, music_provider, music_url, track_interactions, notify_on_open, scheduled_at, expires_at, password_hash, sent_at, updated_at";

function hashLetterPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

function generateShareToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

export async function GET(request: Request) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { authenticated: false, configured: false, letters: [] },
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

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const draftKey = url.searchParams.get("draftKey");

    if (id) {
      if (!UUID_PATTERN.test(id)) {
        return NextResponse.json(
          { error: "Invalid letter identifier." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("letters")
        .select(LETTER_SELECT_COLUMNS)
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error || !data) {
        return NextResponse.json(
          { error: "Letter draft not found." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { letter: mapLetterRowToDraftPayload(data as Record<string, unknown>) },
        { status: 200 }
      );
    }

    if (draftKey) {
      if (!UUID_PATTERN.test(draftKey)) {
        return NextResponse.json(
          { error: "Invalid draft key." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("letters")
        .select(LETTER_SELECT_COLUMNS)
        .eq("client_draft_key", draftKey.toLowerCase())
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: "Unable to load draft." },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          letter: data
            ? mapLetterRowToDraftPayload(data as Record<string, unknown>)
            : null,
        },
        { status: 200 }
      );
    }

    const { data, error } = await supabase
      .from("letters")
      .select(LETTER_SELECT_COLUMNS)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { error: "Unable to load saved letters." },
        { status: 500 }
      );
    }

    const letters = (data ?? []).map((row) =>
      mapLetterRowToSummary(row as Record<string, unknown>)
    );

    return NextResponse.json({ letters }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved letters." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = sanitizeGuidedLetterPayload(rawBody);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud letter storage is not configured.", configured: false },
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
        { error: "Sign in to save cloud drafts and send private letters." },
        { status: 401 }
      );
    }

    const input = parsed.data;

    // Look up existing draft by id or client_draft_key (strictly scoped to user.id)
    // to prevent duplicate draft creation on rapid autosaves or refreshes.
    let existingRow: {
      id: string;
      share_token: string;
      status: string;
      sent_at: string | null;
      password_hash: string | null;
    } | null = null;

    if (input.letterId) {
      const { data } = await supabase
        .from("letters")
        .select("id, share_token, status, sent_at, password_hash")
        .eq("id", input.letterId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        existingRow = data;
      }
    }

    if (!existingRow) {
      const { data } = await supabase
        .from("letters")
        .select("id, share_token, status, sent_at, password_hash")
        .eq("client_draft_key", input.clientDraftKey)
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        existingRow = data;
      }
    }

    const nextStatus =
      input.action === "send" || existingRow?.status === "sent"
        ? "sent"
        : "draft";
    const shareToken = existingRow?.share_token || generateShareToken();
    const sentAt =
      nextStatus === "sent"
        ? existingRow?.sent_at || new Date().toISOString()
        : null;

    let nextPasswordHash: string | null | undefined;
    if (input.letterPassword) {
      nextPasswordHash = hashLetterPassword(input.letterPassword);
    } else if (input.clearPassword) {
      nextPasswordHash = null;
    }

    const writeRecord: Record<string, unknown> = {
      share_token: shareToken,
      status: nextStatus,
      wizard_step: input.wizardStep,
      client_draft_key: input.clientDraftKey,
      occasion_slug: input.occasionSlug,
      occasion: input.occasion,
      creation_mode: input.creationMode,
      preset_slug: input.presetSlug,
      recipient_name: input.recipientName,
      recipient_salutation: input.recipient,
      body: input.body,
      closing_line: input.closing,
      sender_display_name: input.sender,
      is_anonymous: input.isAnonymous,
      paper_tone: input.theme.paperTone,
      theme_config: input.theme,
      interactive_elements: input.interactiveElements,
      media_items: input.mediaItems,
      music_provider: input.musicProvider,
      music_url: input.musicUrl,
      track_interactions: input.trackInteractions,
      notify_on_open: input.notifyOnOpen,
      scheduled_at: input.scheduledAt,
      expires_at: input.expiresAt,
      sent_at: sentAt,
    };

    if (nextPasswordHash !== undefined) {
      writeRecord.password_hash = nextPasswordHash;
    }

    const result = existingRow
      ? await supabase
          .from("letters")
          .update(writeRecord)
          .eq("id", existingRow.id)
          .eq("user_id", user.id)
          .select(LETTER_SELECT_COLUMNS)
          .single()
      : await supabase
          .from("letters")
          .insert(writeRecord)
          .select(LETTER_SELECT_COLUMNS)
          .single();

    if (result.error || !result.data) {
      return NextResponse.json(
        { error: "Could not save your letter right now." },
        { status: 500 }
      );
    }

    const letter = mapLetterRowToDraftPayload(
      result.data as Record<string, unknown>
    );

    return NextResponse.json(
      {
        letter,
        shareUrl: nextStatus === "sent" ? `/letter/${shareToken}` : null,
        savedAt: new Date().toISOString(),
      },
      { status: existingRow ? 200 : 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save your letter right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id || !UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Valid draft identifier is required." },
      { status: 400 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud letter storage is not configured.", configured: false },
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
      .from("letters")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: "Unable to delete letter draft." },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete letter draft." },
      { status: 500 }
    );
  }
}
