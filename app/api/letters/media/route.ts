import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { MediaAttachmentKind } from "@/lib/experiences/types";
import { sanitizePlainText } from "@/lib/experiences/validation";
import {
  deleteUnreferencedMediaRows,
  getLetterMediaLimits,
  validateLetterMediaUpload,
} from "@/lib/letters/media";
import { buildManagedMediaUrl } from "@/lib/letters/media-config";
import {
  csrfForbiddenResponse,
  verifySameOriginAndJsonRequest,
} from "@/lib/security/csrf";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const VALID_KINDS = new Set<MediaAttachmentKind>(["photo", "video", "audio"]);

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request, { allowMultipart: true });
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Media storage is not configured.", configured: false },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Sign in to upload photos, videos, and voice recordings." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart media upload payload." },
      { status: 400 }
    );
  }

  const rawKind = formData.get("kind");
  if (typeof rawKind !== "string" || !VALID_KINDS.has(rawKind as MediaAttachmentKind)) {
    return NextResponse.json(
      { error: "Valid media kind (photo, video, or audio) is required." },
      { status: 400 }
    );
  }
  const kind = rawKind as MediaAttachmentKind;

  const rawFile = formData.get("file");
  if (
    !rawFile ||
    typeof rawFile !== "object" ||
    typeof (rawFile as Blob).arrayBuffer !== "function"
  ) {
    return NextResponse.json(
      { error: "Select a valid photo, video, or audio file to upload." },
      { status: 400 }
    );
  }
  const fileBlob = rawFile as File;

  const rawDraftKey = formData.get("clientDraftKey");
  let clientDraftKey: string | null = null;
  if (typeof rawDraftKey === "string" && rawDraftKey.trim()) {
    if (!UUID_PATTERN.test(rawDraftKey.trim())) {
      return NextResponse.json(
        { error: "Invalid draft identifier." },
        { status: 400 }
      );
    }
    clientDraftKey = rawDraftKey.trim().toLowerCase();
  }

  const rawLetterId = formData.get("letterId");
  let letterId: string | null = null;
  if (typeof rawLetterId === "string" && rawLetterId.trim()) {
    if (!UUID_PATTERN.test(rawLetterId.trim())) {
      return NextResponse.json(
        { error: "Invalid letter identifier." },
        { status: 400 }
      );
    }
    letterId = rawLetterId.trim().toLowerCase();
  }

  const rawReplaceId = formData.get("replaceMediaId");
  let replaceMediaId: string | null = null;
  if (typeof rawReplaceId === "string" && rawReplaceId.trim()) {
    if (!UUID_PATTERN.test(rawReplaceId.trim())) {
      return NextResponse.json(
        { error: "Invalid media replacement identifier." },
        { status: 400 }
      );
    }
    replaceMediaId = rawReplaceId.trim().toLowerCase();
  }

  const caption = sanitizePlainText(formData.get("caption"), 160);

  const limits = getLetterMediaLimits();
  const maxBytesForKind =
    kind === "photo"
      ? limits.maxPhotoBytes
      : kind === "video"
        ? limits.maxVideoBytes
        : limits.maxAudioBytes;

  if (typeof fileBlob.size === "number" && fileBlob.size > maxBytesForKind) {
    const maxMb = Math.round(maxBytesForKind / (1024 * 1024));
    return NextResponse.json(
      { error: `This ${kind} exceeds the ${maxMb} MB limit.` },
      { status: 413 }
    );
  }

  const arrayBuffer = await fileBlob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const validation = validateLetterMediaUpload({
    bytes,
    kind,
    declaredMime: typeof fileBlob.type === "string" ? fileBlob.type : null,
    filename: typeof fileBlob.name === "string" ? fileBlob.name : null,
  });

  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error },
      { status: validation.status }
    );
  }

  const admin = getSupabaseAdminClient();
  const dbClient = admin ?? supabase;

  if (letterId) {
    const { data: ownedLetter } = await dbClient
      .from("letters")
      .select("id, user_id")
      .eq("id", letterId)
      .maybeSingle();

    if (!ownedLetter || ownedLetter.user_id !== user.id) {
      return NextResponse.json(
        { error: "You are not authorized to attach media to this letter." },
        { status: 403 }
      );
    }
  }

  let replaceCandidate: { id: string; storage_path: string } | null = null;
  if (replaceMediaId) {
    const { data: existingReplace } = await dbClient
      .from("letter_media_objects")
      .select("id, user_id, storage_path")
      .eq("id", replaceMediaId)
      .maybeSingle();

    if (!existingReplace || existingReplace.user_id !== user.id) {
      return NextResponse.json(
        { error: "Cannot replace an attachment that does not belong to you." },
        { status: 403 }
      );
    }
    replaceCandidate = {
      id: String(existingReplace.id),
      storage_path: String(existingReplace.storage_path),
    };
  }

  // Deduplicate identical uploads & enforce attachment limit per draft/letter
  if (letterId || clientDraftKey) {
    const scopeFilter =
      letterId && clientDraftKey
        ? `letter_id.eq.${letterId},client_draft_key.eq.${clientDraftKey}`
        : letterId
          ? `letter_id.eq.${letterId}`
          : `client_draft_key.eq.${clientDraftKey}`;

    const { data: existingMedia } = await dbClient
      .from("letter_media_objects")
      .select("id, media_kind, mime_type, byte_size, original_filename, sha256_hash")
      .eq("user_id", user.id)
      .or(scopeFilter);

    if (Array.isArray(existingMedia)) {
      const duplicate = existingMedia.find(
        (item) =>
          item.id !== replaceMediaId &&
          item.media_kind === kind &&
          item.sha256_hash === validation.sha256
      );

      if (duplicate) {
        const dupId = String(duplicate.id).toLowerCase();
        return NextResponse.json(
          {
            deduplicated: true,
            media: {
              id: `media-${dupId.slice(0, 8)}`,
              mediaId: dupId,
              kind,
              url: buildManagedMediaUrl(dupId),
              caption: caption || undefined,
              mimeType: String(duplicate.mime_type),
              byteSize: Number(duplicate.byte_size),
              fileName:
                typeof duplicate.original_filename === "string"
                  ? duplicate.original_filename
                  : undefined,
            },
          },
          { status: 200 }
        );
      }

      const activeCount = existingMedia.filter(
        (item) => item.id !== replaceMediaId
      ).length;
      if (!replaceMediaId && activeCount >= limits.maxAttachmentsPerLetter) {
        return NextResponse.json(
          {
            error: `You can attach up to ${limits.maxAttachmentsPerLetter} media files per letter.`,
          },
          { status: 400 }
        );
      }
    }
  }

  const mediaId = crypto.randomUUID().toLowerCase();
  const folder = letterId ?? clientDraftKey ?? "unassigned";
  const storagePath = `${user.id}/${folder}/${mediaId}.${validation.extension}`;

  const { error: uploadError } = await dbClient.storage
    .from(limits.bucketName)
    .upload(storagePath, bytes, {
      contentType: validation.mime,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Unable to upload media to private storage right now." },
      { status: 500 }
    );
  }

  const { error: insertError } = await dbClient
    .from("letter_media_objects")
    .insert({
      id: mediaId,
      user_id: user.id,
      letter_id: letterId,
      client_draft_key: clientDraftKey,
      media_kind: kind,
      mime_type: validation.mime,
      byte_size: bytes.byteLength,
      storage_path: storagePath,
      original_filename: validation.cleanFilename,
      sha256_hash: validation.sha256,
    });

  if (insertError) {
    // Roll back Storage upload so no orphan file remains
    await dbClient.storage.from(limits.bucketName).remove([storagePath]);
    return NextResponse.json(
      { error: "Unable to register uploaded media attachment." },
      { status: 500 }
    );
  }

  // Safely clean up the replaced object if it is no longer referenced elsewhere
  if (replaceCandidate) {
    await deleteUnreferencedMediaRows({
      supabase: dbClient,
      storageClient: dbClient,
      userId: user.id,
      candidates: [replaceCandidate],
      excludeLetterId: letterId ?? undefined,
    });
  }

  return NextResponse.json(
    {
      media: {
        id: `media-${mediaId.slice(0, 8)}`,
        mediaId,
        kind,
        url: buildManagedMediaUrl(mediaId),
        caption: caption || undefined,
        mimeType: validation.mime,
        byteSize: bytes.byteLength,
        fileName: validation.cleanFilename ?? undefined,
      },
    },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request, {
    allowEmptyBodyWithoutContentType: true,
  });
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim().toLowerCase() ?? "";
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Valid media identifier is required." },
      { status: 400 }
    );
  }

  const rawDraftLetterId = url.searchParams.get("letterId")?.trim().toLowerCase() ?? "";
  const excludeDraftId =
    rawDraftLetterId && UUID_PATTERN.test(rawDraftLetterId)
      ? rawDraftLetterId
      : undefined;

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Media storage is not configured.", configured: false },
      { status: 503 }
    );
  }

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

  const admin = getSupabaseAdminClient();
  const dbClient = admin ?? supabase;

  const { data: mediaRow, error } = await dbClient
    .from("letter_media_objects")
    .select("id, user_id, storage_path")
    .eq("id", id)
    .maybeSingle();

  if (error || !mediaRow) {
    return NextResponse.json(
      { error: "Media attachment not found." },
      { status: 404 }
    );
  }

  if (mediaRow.user_id !== user.id) {
    return NextResponse.json(
      { error: "You are not authorized to remove this attachment." },
      { status: 403 }
    );
  }

  // Only allow excluding the currently-edited letter from reference checks if it is still an unpublished draft
  let safeExcludeLetterId: string | undefined;
  if (excludeDraftId) {
    const { data: draftCheck } = await dbClient
      .from("letters")
      .select("id, status, user_id")
      .eq("id", excludeDraftId)
      .maybeSingle();

    if (
      draftCheck &&
      draftCheck.user_id === user.id &&
      draftCheck.status === "draft"
    ) {
      safeExcludeLetterId = excludeDraftId;
    }
  }

  const deletedIds = await deleteUnreferencedMediaRows({
    supabase: dbClient,
    storageClient: dbClient,
    userId: user.id,
    candidates: [
      {
        id: String(mediaRow.id),
        storage_path: String(mediaRow.storage_path),
      },
    ],
    excludeLetterId: safeExcludeLetterId,
  });

  return NextResponse.json(
    { deleted: deletedIds.length > 0, preservedInOtherLetter: deletedIds.length === 0 },
    { status: 200 }
  );
}
