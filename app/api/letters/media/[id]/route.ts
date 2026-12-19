import { NextResponse } from "next/server";
import {
  extractReferencedManagedMediaIds,
  getLetterMediaLimits,
  isOwnedLetterMediaStoragePath,
  isSafeSignedStorageUrl,
  parseByteRange,
  sanitizeDownloadFilename,
} from "@/lib/letters/media";
import {
  readUnlockCookie,
  verifyUnlockCookieValue,
} from "@/lib/letters/passcode";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const mediaId = rawId?.trim().toLowerCase() ?? "";
  if (!UUID_PATTERN.test(mediaId)) {
    return NextResponse.json(
      { error: "Invalid media identifier." },
      { status: 400 }
    );
  }

  const url = new URL(request.url);
  const shareToken = url.searchParams.get("shareToken")?.trim() ?? "";
  const downloadParam = url.searchParams.get("download");
  const downloadRequested = downloadParam === "1" || downloadParam === "true";

  const admin = getSupabaseAdminClient();
  const serverSupabase = admin ? null : await getSupabaseServerClient();
  const dbClient = admin ?? serverSupabase;

  if (!dbClient) {
    return NextResponse.json(
      { error: "Media storage is unavailable." },
      { status: 503 }
    );
  }

  let authorized = false;
  let allowDownload = true;
  let parentLetterUserId: string | null = null;

  // Authorize first before exposing existence of private media where possible
  if (shareToken) {
    if (!TOKEN_PATTERN.test(shareToken)) {
      return NextResponse.json(
        { error: "Invalid letter share token." },
        { status: 403 }
      );
    }

    const { data: tableLetter } = await dbClient
      .from("letters")
      .select(
        "id, user_id, status, delivery_status, media_items, photos, allow_media_downloads, scheduled_at, expires_at, password_hash"
      )
      .eq("share_token", shareToken)
      .maybeSingle();

    let letterData: Record<string, unknown> | null =
      (tableLetter as Record<string, unknown> | null) ?? null;

    if (
      !admin &&
      !letterData &&
      serverSupabase &&
      typeof serverSupabase.rpc === "function"
    ) {
      const rpcRes = await serverSupabase.rpc("get_shared_letter_by_token", {
        p_share_token: shareToken,
      });
      if (Array.isArray(rpcRes.data)) {
        letterData = (rpcRes.data[0] as Record<string, unknown> | undefined) ?? null;
      } else if (rpcRes.data && typeof rpcRes.data === "object") {
        letterData = rpcRes.data as Record<string, unknown>;
      }
    }

    const letterDeliveryStatus =
      letterData && typeof letterData.delivery_status === "string"
        ? letterData.delivery_status
        : null;

    if (
      !letterData ||
      letterData.status !== "sent" ||
      letterDeliveryStatus === "draft" ||
      letterDeliveryStatus === "cancelled"
    ) {
      return NextResponse.json(
        { error: "Letter media access denied." },
        { status: 403 }
      );
    }

    const now = Date.now();
    if (
      letterDeliveryStatus === "scheduled" ||
      letterDeliveryStatus === "processing" ||
      letterDeliveryStatus === "failed" ||
      (typeof letterData.scheduled_at === "string" &&
        Date.parse(letterData.scheduled_at) > now)
    ) {
      return NextResponse.json(
        { error: "Scheduled letter media is not available before delivery time." },
        { status: 403 }
      );
    }

    if (
      typeof letterData.expires_at === "string" &&
      Date.parse(letterData.expires_at) <= now
    ) {
      return NextResponse.json(
        { error: "This letter has expired." },
        { status: 403 }
      );
    }

    const storedPasswordHash =
      typeof letterData.password_hash === "string" &&
      letterData.password_hash.length > 0
        ? letterData.password_hash
        : null;
    const hasPasswordGate = Boolean(storedPasswordHash || letterData.has_password);

    if (hasPasswordGate) {
      if (!storedPasswordHash) {
        return NextResponse.json(
          { error: "Passcode verification required." },
          { status: 403 }
        );
      }
      const unlockCookie = await readUnlockCookie(shareToken);
      if (!verifyUnlockCookieValue(shareToken, storedPasswordHash, unlockCookie)) {
        return NextResponse.json(
          { error: "Passcode verification required." },
          { status: 403 }
        );
      }
    }

    // Confirm this media item is actually attached to THIS shared letter
    const attachedIds = extractReferencedManagedMediaIds(
      letterData.media_items,
      letterData.photos
    );
    if (!attachedIds.includes(mediaId)) {
      return NextResponse.json(
        { error: "Media does not belong to this letter." },
        { status: 403 }
      );
    }

    if (typeof letterData.user_id === "string" && letterData.user_id.trim()) {
      parentLetterUserId = letterData.user_id.trim();
    }

    allowDownload = letterData.allow_media_downloads !== false;
    if (downloadRequested && !allowDownload) {
      return NextResponse.json(
        { error: "Media downloads are disabled by the sender." },
        { status: 403 }
      );
    }

    authorized = true;
  }

  let senderUserId: string | null = null;
  if (!authorized) {
    const supabase = serverSupabase ?? (await getSupabaseServerClient());
    const authUser = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (!authUser) {
      return NextResponse.json(
        { error: "Authentication required to access private media." },
        { status: 401 }
      );
    }
    senderUserId = authUser.id;
  }

  const { data: mediaRow, error: mediaError } = await dbClient
    .from("letter_media_objects")
    .select("id, user_id, mime_type, byte_size, storage_path, original_filename")
    .eq("id", mediaId)
    .maybeSingle();

  if (mediaError || !mediaRow) {
    return NextResponse.json(
      { error: "Media attachment not found." },
      { status: 404 }
    );
  }

  const mediaOwnerUserId =
    typeof mediaRow.user_id === "string" ? mediaRow.user_id.trim() : "";

  if (!authorized && mediaOwnerUserId !== senderUserId) {
    return NextResponse.json(
      { error: "Media access denied." },
      { status: 403 }
    );
  }

  if (parentLetterUserId && mediaOwnerUserId !== parentLetterUserId) {
    return NextResponse.json(
      { error: "Media does not belong to this letter." },
      { status: 403 }
    );
  }

  const storagePath =
    typeof mediaRow.storage_path === "string" ? mediaRow.storage_path : "";
  const mimeType =
    typeof mediaRow.mime_type === "string"
      ? mediaRow.mime_type
      : "application/octet-stream";

  if (
    !storagePath ||
    !isOwnedLetterMediaStoragePath({
      storagePath,
      userId: mediaOwnerUserId,
      mediaId,
    })
  ) {
    return NextResponse.json(
      { error: "Media file is unavailable." },
      { status: 403 }
    );
  }

  const safeFilename = sanitizeDownloadFilename(
    typeof mediaRow.original_filename === "string"
      ? mediaRow.original_filename
      : null,
    mediaId,
    mimeType
  );
  const dispositionType =
    downloadRequested && allowDownload ? "attachment" : "inline";

  const { bucketName, signedUrlTtlSeconds } = getLetterMediaLimits();
  const rangeHeader = request.headers.get("range");
  const storageBucket = dbClient.storage.from(bucketName);

  // When a real signed URL helper is present and range streaming is requested,
  // fetch from the short-lived signed URL server-side without ever exposing it to the client.
  if (
    rangeHeader &&
    typeof storageBucket.createSignedUrl === "function"
  ) {
    const { data: signedData } = await storageBucket.createSignedUrl(
      storagePath,
      signedUrlTtlSeconds
    );
    if (signedData?.signedUrl && isSafeSignedStorageUrl(signedData.signedUrl)) {
      try {
        const upstream = await fetch(signedData.signedUrl, {
          headers: { Range: rangeHeader },
          cache: "no-store",
          redirect: "error",
        });
        if (upstream.ok || upstream.status === 206 || upstream.status === 416) {
          const headers = new Headers({
            "Content-Type": mimeType,
            "Accept-Ranges": "bytes",
            "Content-Disposition": `${dispositionType}; filename="${safeFilename}"`,
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store, max-age=0",
            "Referrer-Policy": "no-referrer",
            "Cross-Origin-Resource-Policy": "same-origin",
          });
          const upstreamRange = upstream.headers.get("content-range");
          const upstreamLength = upstream.headers.get("content-length");
          if (upstreamRange) headers.set("Content-Range", upstreamRange);
          if (upstreamLength) headers.set("Content-Length", upstreamLength);

          return new NextResponse(upstream.body, {
            status: upstream.status,
            headers,
          });
        }
      } catch {
        // Fall through to direct download buffer fallback below
      }
    }
  }

  const { data: fileBlob, error: downloadError } = await storageBucket.download(
    storagePath
  );

  if (downloadError || !fileBlob) {
    return NextResponse.json(
      { error: "Media file not found." },
      { status: 404 }
    );
  }

  const arrayBuffer = await fileBlob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const totalSize = bytes.byteLength;

  if (rangeHeader) {
    const parsedRange = parseByteRange(rangeHeader, totalSize);
    if (parsedRange === "invalid") {
      return new NextResponse(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${totalSize}`,
          "Accept-Ranges": "bytes",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store, max-age=0",
          "Referrer-Policy": "no-referrer",
          "Cross-Origin-Resource-Policy": "same-origin",
        },
      });
    }

    if (parsedRange) {
      const slice = bytes.subarray(parsedRange.start, parsedRange.end + 1);
      return new NextResponse(slice, {
        status: 206,
        headers: {
          "Content-Type": mimeType,
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`,
          "Content-Length": String(slice.byteLength),
          "Content-Disposition": `${dispositionType}; filename="${safeFilename}"`,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store, max-age=0",
          "Referrer-Policy": "no-referrer",
          "Cross-Origin-Resource-Policy": "same-origin",
        },
      });
    }
  }

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": mimeType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(totalSize),
      "Content-Disposition": `${dispositionType}; filename="${safeFilename}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store, max-age=0",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
