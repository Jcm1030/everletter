import crypto from "node:crypto";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DELETE as deleteLetterMedia,
  POST as uploadLetterMedia,
} from "@/app/api/letters/media/route";
import { GET as streamLetterMedia } from "@/app/api/letters/media/[id]/route";
import {
  DELETE as deleteLetter,
  GET as getLetters,
  POST as saveLetter,
} from "@/app/api/letters/route";
import { POST as savePersonalTemplate } from "@/app/api/templates/route";
import { CinematicLetterExperience } from "@/components/letter/cinematic-letter-experience";
import { MediaAttachmentsEditor } from "@/components/studio/media-attachments-editor";
import { resolveLetterByToken } from "@/lib/letters/access";
import {
  parseByteRange,
  sanitizeDownloadFilename,
  validateLetterMediaUpload,
} from "@/lib/letters/media";
import { createUnlockCookieValue, getUnlockCookieName } from "@/lib/letters/passcode";
import type { LetterPresentation } from "@/lib/letters/types";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

const mockedGetAdmin = vi.mocked(getSupabaseAdminClient);
const mockedGetServer = vi.mocked(getSupabaseServerClient);

// Valid magic-byte fixtures for each supported media format
function jpegBytes(extraLength = 32): Uint8Array {
  const bytes = new Uint8Array(4 + extraLength);
  bytes.set([0xff, 0xd8, 0xff, 0xe0], 0);
  bytes.fill(0x11, 4);
  return bytes;
}

function pngBytes(): Uint8Array {
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
}

function webpBytes(): Uint8Array {
  const b = new Uint8Array(16);
  b.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  b.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  return b;
}

function mp4VideoBytes(): Uint8Array {
  const b = new Uint8Array(24);
  b.set([0x00, 0x00, 0x00, 0x18], 0);
  b.set(Buffer.from("ftypisom"), 4);
  b.set(Buffer.from("isommp42"), 12);
  return b;
}

function webmBytes(extraByte = 0x01): Uint8Array {
  const b = new Uint8Array(24);
  b.set([0x1a, 0x45, 0xdf, 0xa3], 0);
  b.set(Buffer.from("webm"), 6);
  b[23] = extraByte;
  return b;
}

function oggBytes(): Uint8Array {
  return new Uint8Array([...Buffer.from("OggS"), 0x00, 0x02, 0x00, 0x00]);
}

function m4aAudioBytes(): Uint8Array {
  const b = new Uint8Array(20);
  b.set([0x00, 0x00, 0x00, 0x14], 0);
  b.set(Buffer.from("ftypM4A "), 4);
  b.set(Buffer.from("M4A mp42"), 12);
  return b;
}

function mp3Bytes(): Uint8Array {
  return new Uint8Array([...Buffer.from("ID3"), 0x04, 0x00, 0x00, 0x00]);
}

function wavBytes(): Uint8Array {
  const b = new Uint8Array(16);
  b.set(Buffer.from("RIFF"), 0);
  b.set(Buffer.from("WAVE"), 8);
  return b;
}

function makeUploadFile(bytes: Uint8Array, name: string, type: string): File {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const file = new File([copy.buffer], name, { type });
  if (typeof file.arrayBuffer !== "function") {
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => copy.buffer.slice(0),
    });
  }
  return file;
}

function makeMultipartRequest(
  formData: FormData,
  headersInit: Record<string, string> = {
    origin: "http://localhost:3000",
    host: "localhost:3000",
  }
): Request {
  const headers = new Headers(headersInit);
  if (!headers.has("content-type")) {
    headers.set("content-type", "multipart/form-data; boundary=----everletter-test");
  }
  return {
    url: "http://localhost:3000/api/letters/media",
    headers,
    formData: async () => formData,
  } as unknown as Request;
}

function makeScryptHash(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

interface StoredMediaRow {
  id: string;
  user_id: string;
  letter_id: string | null;
  client_draft_key: string | null;
  media_kind: string;
  mime_type: string;
  byte_size: number;
  storage_path: string;
  original_filename: string | null;
  sha256_hash: string;
}

interface StoredLetterRow {
  id: string;
  user_id: string;
  share_token: string;
  status: "draft" | "sent";
  wizard_step: number;
  client_draft_key: string;
  occasion_slug: string;
  occasion: string;
  creation_mode: string;
  preset_slug: string | null;
  recipient_name: string;
  recipient_salutation: string;
  body: string;
  closing_line: string;
  sender_display_name: string;
  is_anonymous: boolean;
  paper_tone: string;
  theme_config: Record<string, unknown>;
  interactive_elements: unknown[];
  media_items: unknown[];
  photos?: unknown[];
  allow_media_downloads: boolean;
  music_provider: string | null;
  music_url: string | null;
  track_interactions: boolean;
  notify_on_open: boolean;
  scheduled_at: string | null;
  expires_at: string | null;
  password_hash: string | null;
  sent_at: string | null;
  updated_at: string;
}

function createInMemorySupabaseStore() {
  const storageFiles = new Map<string, Uint8Array>();
  const mediaObjects: StoredMediaRow[] = [];
  const letters: StoredLetterRow[] = [];
  const personalTemplates: Array<Record<string, unknown>> = [];

  function matchesFilters(
    row: Record<string, unknown>,
    eqFilters: Array<[string, unknown]>,
    inFilters: Array<[string, unknown[]]>,
    orExpr: string | null
  ): boolean {
    for (const [k, v] of eqFilters) {
      if (row[k] !== v) return false;
    }
    for (const [k, list] of inFilters) {
      if (!list.includes(row[k])) return false;
    }
    if (orExpr) {
      const clauses = orExpr.split(",").map((c) => c.trim());
      const anyMatch = clauses.some((clause) => {
        const eqIdx = clause.indexOf(".eq.");
        if (eqIdx > 0) {
          const col = clause.slice(0, eqIdx);
          const val = clause.slice(eqIdx + 4);
          return String(row[col] ?? "") === val;
        }
        const inMatch = /^([^.]+)\.in\.\(([^)]*)\)$/.exec(clause);
        if (inMatch) {
          const col = inMatch[1];
          const vals = inMatch[2].split(",").map((v) => v.trim());
          return vals.includes(String(row[col] ?? ""));
        }
        return false;
      });
      if (!anyMatch) return false;
    }
    return true;
  }

  function makeQueryBuilder<T extends Record<string, unknown>>(
    tableRows: T[],
    userId: string | null
  ) {
    const eqFilters: Array<[string, unknown]> = [];
    const inFilters: Array<[string, unknown[]]> = [];
    let orExpr: string | null = null;
    let mode: "select" | "update" | "insert" | "delete" = "select";
    let payload: Record<string, unknown> | null = null;
    let limitCount: number | null = null;

    const execute = async (): Promise<{ data: unknown; error: null | { message: string } }> => {
      if (mode === "insert" && payload) {
        const record = {
          id:
            typeof payload.id === "string"
              ? payload.id
              : crypto.randomUUID().toLowerCase(),
          ...(userId && payload.user_id === undefined ? { user_id: userId } : {}),
          updated_at: new Date().toISOString(),
          ...payload,
        } as unknown as T;
        tableRows.push(record);
        return { data: record, error: null };
      }

      const matched = tableRows.filter((row) =>
        matchesFilters(row, eqFilters, inFilters, orExpr)
      );

      if (mode === "update" && payload) {
        for (const row of matched) {
          Object.assign(row, payload, { updated_at: new Date().toISOString() });
        }
        return { data: matched, error: null };
      }

      if (mode === "delete") {
        for (const row of matched) {
          const idx = tableRows.indexOf(row);
          if (idx >= 0) tableRows.splice(idx, 1);
        }
        return { data: matched, error: null };
      }

      const limited = limitCount ? matched.slice(0, limitCount) : matched;
      return { data: limited, error: null };
    };

    const builder = {
      select: () => builder,
      insert: (data: Record<string, unknown>) => {
        mode = "insert";
        payload = data;
        return builder;
      },
      update: (data: Record<string, unknown>) => {
        mode = "update";
        payload = data;
        return builder;
      },
      delete: () => {
        mode = "delete";
        return builder;
      },
      eq: (col: string, val: unknown) => {
        eqFilters.push([col, val]);
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        inFilters.push([col, vals]);
        return builder;
      },
      or: (expr: string) => {
        orExpr = expr;
        return builder;
      },
      order: () => builder,
      limit: (n: number) => {
        limitCount = n;
        return builder;
      },
      maybeSingle: async () => {
        const res = await execute();
        const rows = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
        return { data: rows[0] ?? null, error: res.error };
      },
      single: async () => {
        const res = await execute();
        const rows = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
        return {
          data: rows[0] ?? null,
          error: rows[0] ? null : { message: "Not found" },
        };
      },
      then: (
        resolve: (val: { data: unknown; error: null | { message: string } }) => unknown
      ) => execute().then(resolve),
    };

    return builder;
  }

  function makeClient(userId: string | null) {
    return {
      auth: {
        getUser: async () => ({
          data: { user: userId ? { id: userId, email: `${userId}@example.com` } : null },
          error: null,
        }),
      },
      from: (table: string) => {
        if (table === "letter_media_objects") {
          return makeQueryBuilder(
            mediaObjects as unknown as Record<string, unknown>[],
            userId
          );
        }
        if (table === "letters") {
          return makeQueryBuilder(
            letters as unknown as Record<string, unknown>[],
            userId
          );
        }
        if (table === "personal_templates") {
          return makeQueryBuilder(personalTemplates, userId);
        }
        throw new Error(`Unexpected table ${table}`);
      },
      storage: {
        from: (bucket: string) => ({
          upload: async (path: string, bytes: Uint8Array) => {
            const key = `${bucket}/${path}`;
            if (storageFiles.has(key)) {
              return { error: { message: "Already exists" } };
            }
            storageFiles.set(key, new Uint8Array(bytes));
            return { data: { path }, error: null };
          },
          download: async (path: string) => {
            const key = `${bucket}/${path}`;
            const stored = storageFiles.get(key);
            if (!stored) {
              return { data: null, error: { message: "Object not found" } };
            }
            return {
              data: {
                arrayBuffer: async () => {
                  const buf = new ArrayBuffer(stored.byteLength);
                  new Uint8Array(buf).set(stored);
                  return buf;
                },
              },
              error: null,
            };
          },
          remove: async (paths: string[]) => {
            for (const p of paths) {
              storageFiles.delete(`${bucket}/${p}`);
            }
            return { data: paths, error: null };
          },
        }),
      },
    };
  }

  return {
    storageFiles,
    mediaObjects,
    letters,
    personalTemplates,
    makeClient,
  };
}

describe("Private letter media validation, upload limits, and byte ranges", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts valid magic-byte photos, videos, and supported voice recordings", () => {
    expect(
      validateLetterMediaUpload({
        bytes: jpegBytes(),
        kind: "photo",
        declaredMime: "image/jpeg",
        filename: "garden.jpg",
      })
    ).toMatchObject({ valid: true, mime: "image/jpeg", extension: "jpg" });

    expect(
      validateLetterMediaUpload({
        bytes: pngBytes(),
        kind: "photo",
        declaredMime: "image/png",
        filename: "polaroid.png",
      })
    ).toMatchObject({ valid: true, mime: "image/png", extension: "png" });

    expect(
      validateLetterMediaUpload({
        bytes: webpBytes(),
        kind: "photo",
        declaredMime: "image/webp",
        filename: "album.webp",
      })
    ).toMatchObject({ valid: true, mime: "image/webp", extension: "webp" });

    expect(
      validateLetterMediaUpload({
        bytes: mp4VideoBytes(),
        kind: "video",
        declaredMime: "video/mp4",
        filename: "clip.mp4",
      })
    ).toMatchObject({ valid: true, mime: "video/mp4", extension: "mp4" });

    expect(
      validateLetterMediaUpload({
        bytes: webmBytes(),
        kind: "video",
        declaredMime: "video/webm",
        filename: "clip.webm",
      })
    ).toMatchObject({ valid: true, mime: "video/webm", extension: "webm" });

    expect(
      validateLetterMediaUpload({
        bytes: webmBytes(),
        kind: "audio",
        declaredMime: "audio/webm;codecs=opus",
        filename: "voice-note.webm",
      })
    ).toMatchObject({ valid: true, mime: "audio/webm", extension: "webm" });

    expect(
      validateLetterMediaUpload({
        bytes: oggBytes(),
        kind: "audio",
        declaredMime: "audio/ogg;codecs=opus",
        filename: "voice.ogg",
      })
    ).toMatchObject({ valid: true, mime: "audio/ogg", extension: "ogg" });

    expect(
      validateLetterMediaUpload({
        bytes: m4aAudioBytes(),
        kind: "audio",
        declaredMime: "audio/mp4",
        filename: "voice.m4a",
      })
    ).toMatchObject({ valid: true, mime: "audio/mp4", extension: "m4a" });

    expect(
      validateLetterMediaUpload({
        bytes: mp3Bytes(),
        kind: "audio",
        declaredMime: "audio/mpeg",
        filename: "voice.mp3",
      })
    ).toMatchObject({ valid: true, mime: "audio/mpeg", extension: "mp3" });

    expect(
      validateLetterMediaUpload({
        bytes: wavBytes(),
        kind: "audio",
        declaredMime: "audio/wav",
        filename: "voice.wav",
      })
    ).toMatchObject({ valid: true, mime: "audio/wav", extension: "wav" });
  });

  it("rejects empty files, SVG/HTML/XML masquerades, executables, MIME mismatches, and oversized files", () => {
    expect(
      validateLetterMediaUpload({
        bytes: new Uint8Array(0),
        kind: "photo",
        declaredMime: "image/jpeg",
        filename: "empty.jpg",
      })
    ).toMatchObject({ valid: false, status: 400 });

    expect(
      validateLetterMediaUpload({
        bytes: new Uint8Array(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')),
        kind: "photo",
        declaredMime: "image/jpeg",
        filename: "fake.jpg",
      })
    ).toMatchObject({ valid: false, status: 415 });

    expect(
      validateLetterMediaUpload({
        bytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]),
        kind: "video",
        declaredMime: "video/mp4",
        filename: "payload.exe",
      })
    ).toMatchObject({ valid: false, status: 415 });

    // PNG bytes claiming to be JPEG
    expect(
      validateLetterMediaUpload({
        bytes: pngBytes(),
        kind: "photo",
        declaredMime: "image/jpeg",
        filename: "wrong.jpg",
      })
    ).toMatchObject({ valid: false, status: 415 });

    // Configurable limit enforcement
    vi.stubEnv("LETTER_MEDIA_MAX_PHOTO_MB", "1");
    const over1Mb = jpegBytes(1024 * 1024 + 32);
    expect(
      validateLetterMediaUpload({
        bytes: over1Mb,
        kind: "photo",
        declaredMime: "image/jpeg",
        filename: "too-big.jpg",
      })
    ).toMatchObject({ valid: false, status: 413 });
  });

  it("parses byte ranges and sanitizes download filenames safely", () => {
    expect(parseByteRange("bytes=0-9", 100)).toEqual({ start: 0, end: 9 });
    expect(parseByteRange("bytes=90-", 100)).toEqual({ start: 90, end: 99 });
    expect(parseByteRange("bytes=-20", 100)).toEqual({ start: 80, end: 99 });
    expect(parseByteRange("bytes=200-300", 100)).toBe("invalid");
    expect(parseByteRange("items=0-5", 100)).toBe("invalid");

    expect(sanitizeDownloadFilename('../../bad\r\n"file.jpg', "12345678-abcd", "image/jpeg")).toBe(
      ".._.._bad___file.jpg"
    );
  });
});

describe("Private letter media storage lifecycle, authorization, and privacy", () => {
  const userA = "11111111-1111-4111-8111-111111111111";
  const userB = "22222222-2222-4222-8222-222222222222";
  const draftKeyA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

  beforeEach(() => {
    mockedGetAdmin.mockReset();
    mockedGetServer.mockReset();
    vi.unstubAllEnvs();
  });

  it("rejects unauthenticated and cross-origin uploads, enforces ownership, deduplicates, replaces, and cleans up orphans", async () => {
    const store = createInMemorySupabaseStore();
    mockedGetAdmin.mockReturnValue(
      store.makeClient(null) as unknown as ReturnType<typeof getSupabaseAdminClient>
    );

    // Cross-origin rejected
    const fdCross = new FormData();
    fdCross.append("kind", "photo");
    fdCross.append("file", makeUploadFile(jpegBytes(), "walk.jpg", "image/jpeg"));
    const crossRes = await uploadLetterMedia(
      makeMultipartRequest(fdCross, {
        origin: "https://evil.example",
        host: "localhost:3000",
      })
    );
    expect(crossRes.status).toBe(403);

    // Unauthenticated rejected
    mockedGetServer.mockResolvedValue(
      store.makeClient(null) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const fdUnauth = new FormData();
    fdUnauth.append("kind", "photo");
    fdUnauth.append("file", makeUploadFile(jpegBytes(), "walk.jpg", "image/jpeg"));
    const unauthRes = await uploadLetterMedia(makeMultipartRequest(fdUnauth));
    expect(unauthRes.status).toBe(401);

    // Authenticated user A uploads a JPEG
    mockedGetServer.mockResolvedValue(
      store.makeClient(userA) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const bytes1 = jpegBytes(64);
    const fd1 = new FormData();
    fd1.append("kind", "photo");
    fd1.append("clientDraftKey", draftKeyA);
    fd1.append("caption", "Sunday coffee");
    fd1.append("file", makeUploadFile(bytes1, "walk.jpg", "image/jpeg"));

    const upload1Res = await uploadLetterMedia(makeMultipartRequest(fd1));
    expect(upload1Res.status).toBe(201);
    const upload1Json = (await upload1Res.json()) as {
      media: { mediaId: string; url: string; mimeType: string };
    };
    const mediaId1 = upload1Json.media.mediaId;
    expect(upload1Json.media.url).toBe(`/api/letters/media/${mediaId1}`);
    expect(store.mediaObjects).toHaveLength(1);
    expect(store.mediaObjects[0].storage_path).toBe(`${userA}/${draftKeyA}/${mediaId1}.jpg`);
    expect(store.storageFiles.size).toBe(1);

    // Duplicate file in same draft deduplicates without extra storage write
    const fdDup = new FormData();
    fdDup.append("kind", "photo");
    fdDup.append("clientDraftKey", draftKeyA);
    fdDup.append("file", makeUploadFile(bytes1, "walk-copy.jpg", "image/jpeg"));
    const dupRes = await uploadLetterMedia(makeMultipartRequest(fdDup));
    expect(dupRes.status).toBe(200);
    const dupJson = (await dupRes.json()) as {
      deduplicated: boolean;
      media: { mediaId: string };
    };
    expect(dupJson.deduplicated).toBe(true);
    expect(dupJson.media.mediaId).toBe(mediaId1);
    expect(store.storageFiles.size).toBe(1);

    // User B cannot replace User A's attachment or delete it or attach it to User B's letter
    mockedGetServer.mockResolvedValue(
      store.makeClient(userB) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const fdCrossReplace = new FormData();
    fdCrossReplace.append("kind", "photo");
    fdCrossReplace.append("replaceMediaId", mediaId1);
    fdCrossReplace.append("file", makeUploadFile(pngBytes(), "hijack.png", "image/png"));
    const crossReplaceRes = await uploadLetterMedia(makeMultipartRequest(fdCrossReplace));
    expect(crossReplaceRes.status).toBe(403);

    const crossDeleteRes = await deleteLetterMedia(
      new Request(`http://localhost:3000/api/letters/media?id=${mediaId1}`, {
        method: "DELETE",
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );
    expect(crossDeleteRes.status).toBe(403);

    const stealLetterRes = await saveLetter(
      new Request("http://localhost:3000/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "draft",
          clientDraftKey: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          mediaItems: [
            {
              id: "stolen-1",
              kind: "photo",
              url: `/api/letters/media/${mediaId1}`,
            },
          ],
        }),
      })
    );
    expect(stealLetterRes.status).toBe(403);

    const stealTemplateRes = await savePersonalTemplate(
      new Request("http://localhost:3000/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Stolen template",
          occasion: "Romantic & Love",
          mediaItems: [
            {
              id: "stolen-tpl-1",
              kind: "photo",
              url: `/api/letters/media/${mediaId1}`,
            },
          ],
        }),
      })
    );
    expect(stealTemplateRes.status).toBe(403);

    // User A replaces mediaId1 with PNG -> old orphan file deleted, new file kept
    mockedGetServer.mockResolvedValue(
      store.makeClient(userA) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const fdReplace = new FormData();
    fdReplace.append("kind", "photo");
    fdReplace.append("clientDraftKey", draftKeyA);
    fdReplace.append("replaceMediaId", mediaId1);
    fdReplace.append("file", makeUploadFile(pngBytes(), "replacement.png", "image/png"));
    const replaceRes = await uploadLetterMedia(makeMultipartRequest(fdReplace));
    expect(replaceRes.status).toBe(201);
    const replaceJson = (await replaceRes.json()) as { media: { mediaId: string } };
    const mediaId2 = replaceJson.media.mediaId;
    expect(mediaId2).not.toBe(mediaId1);
    expect(store.mediaObjects.map((m) => m.id)).toEqual([mediaId2]);
    expect(store.storageFiles.size).toBe(1);

    // User A deletes unassigned media -> removed cleanly from both table & bucket
    const delRes = await deleteLetterMedia(
      new Request(`http://localhost:3000/api/letters/media?id=${mediaId2}`, {
        method: "DELETE",
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
      })
    );
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toMatchObject({ deleted: true });
    expect(store.mediaObjects).toHaveLength(0);
    expect(store.storageFiles.size).toBe(0);
  });

  it("persists private media and download setting across draft save/reopen and cleans up deleted drafts", async () => {
    const store = createInMemorySupabaseStore();
    mockedGetAdmin.mockReturnValue(
      store.makeClient(null) as unknown as ReturnType<typeof getSupabaseAdminClient>
    );
    mockedGetServer.mockResolvedValue(
      store.makeClient(userA) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );

    const fdVoice = new FormData();
    fdVoice.append("kind", "audio");
    fdVoice.append("clientDraftKey", draftKeyA);
    fdVoice.append("file", makeUploadFile(webmBytes(0x77), "voice-note.webm", "audio/webm"));
    const uploadRes = await uploadLetterMedia(makeMultipartRequest(fdVoice));
    expect(uploadRes.status).toBe(201);
    const { media } = (await uploadRes.json()) as {
      media: { id: string; mediaId: string; url: string };
    };

    // Save draft with allowMediaDownloads: false
    const saveRes = await saveLetter(
      new Request("http://localhost:3000/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "draft",
          wizardStep: 5,
          clientDraftKey: draftKeyA,
          recipientName: "Elena",
          recipient: "Dear Elena,",
          body: "Listen to this voice recording.",
          closing: "Yours,",
          sender: "Julian",
          allowMediaDownloads: false,
          mediaItems: [
            {
              id: media.id,
              mediaId: media.mediaId,
              kind: "audio",
              url: media.url,
              caption: "Late night note",
              mimeType: "audio/webm",
              byteSize: 24,
              fileName: "voice-note.webm",
            },
          ],
        }),
      })
    );
    expect(saveRes.status).toBe(201);
    const saveJson = (await saveRes.json()) as {
      letter: { id: string; allowMediaDownloads: boolean; mediaItems: Array<{ url: string }> };
    };
    const letterId = saveJson.letter.id;
    expect(saveJson.letter.allowMediaDownloads).toBe(false);
    expect(store.mediaObjects[0].letter_id).toBe(letterId);

    // Reopen draft via GET /api/letters?id=...
    const reopenRes = await getLetters(
      new Request(`http://localhost:3000/api/letters?id=${letterId}`)
    );
    expect(reopenRes.status).toBe(200);
    const reopenJson = (await reopenRes.json()) as {
      letter: {
        allowMediaDownloads: boolean;
        mediaItems: Array<{ url: string; mediaId?: string; caption?: string }>;
      };
    };
    expect(reopenJson.letter.allowMediaDownloads).toBe(false);
    expect(reopenJson.letter.mediaItems).toHaveLength(1);
    expect(reopenJson.letter.mediaItems[0].url).toBe(media.url);
    expect(reopenJson.letter.mediaItems[0].caption).toBe("Late night note");

    // Delete the draft -> unreferenced attachment is cleaned up safely
    const delDraftRes = await deleteLetter(
      new Request(`http://localhost:3000/api/letters?id=${letterId}`, {
        method: "DELETE",
      })
    );
    expect(delDraftRes.status).toBe(200);
    expect(store.letters).toHaveLength(0);
    expect(store.mediaObjects).toHaveLength(0);
    expect(store.storageFiles.size).toBe(0);
  });

  it("enforces sender/recipient authorization, range streaming, download setting, and draft/scheduled/expired/passcode privacy gates", async () => {
    const store = createInMemorySupabaseStore();
    mockedGetAdmin.mockReturnValue(
      store.makeClient(null) as unknown as ReturnType<typeof getSupabaseAdminClient>
    );

    const mediaId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    const otherMediaId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const videoBytes = mp4VideoBytes();
    const storagePath = `${userA}/letter-1/${mediaId}.mp4`;
    store.storageFiles.set(`letter-media/${storagePath}`, videoBytes);
    store.mediaObjects.push(
      {
        id: mediaId,
        user_id: userA,
        letter_id: "letter-1",
        client_draft_key: draftKeyA,
        media_kind: "video",
        mime_type: "video/mp4",
        byte_size: videoBytes.byteLength,
        storage_path: storagePath,
        original_filename: "keepsake.mp4",
        sha256_hash: "abc",
      },
      {
        id: otherMediaId,
        user_id: userA,
        letter_id: "other-letter",
        client_draft_key: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        media_kind: "photo",
        mime_type: "image/png",
        byte_size: 12,
        storage_path: `${userA}/other/${otherMediaId}.png`,
        original_filename: "unattached.png",
        sha256_hash: "def",
      }
    );

    const letterRow: StoredLetterRow = {
      id: "letter-1",
      user_id: userA,
      share_token: "sentToken12345",
      status: "sent",
      wizard_step: 7,
      client_draft_key: draftKeyA,
      occasion_slug: "romantic-love",
      occasion: "Romantic & Love",
      creation_mode: "custom",
      preset_slug: null,
      recipient_name: "Elena",
      recipient_salutation: "Dear Elena,",
      body: "Body text",
      closing_line: "Always,",
      sender_display_name: "Julian",
      is_anonymous: false,
      paper_tone: "ivory",
      theme_config: {},
      interactive_elements: [],
      media_items: [
        {
          id: "vid-1",
          mediaId,
          kind: "video",
          url: `/api/letters/media/${mediaId}`,
          caption: "Our video",
        },
      ],
      allow_media_downloads: false,
      music_provider: null,
      music_url: null,
      track_interactions: false,
      notify_on_open: false,
      scheduled_at: null,
      expires_at: null,
      password_hash: null,
      sent_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    store.letters.push(letterRow);

    // 1. Unauthenticated request without shareToken -> 401
    mockedGetServer.mockResolvedValue(
      store.makeClient(null) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const unauthGet = await streamLetterMedia(
      new Request(`http://localhost:3000/api/letters/media/${mediaId}`),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(unauthGet.status).toBe(401);

    // 2. Different authenticated user B without shareToken -> 403
    mockedGetServer.mockResolvedValue(
      store.makeClient(userB) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const crossUserGet = await streamLetterMedia(
      new Request(`http://localhost:3000/api/letters/media/${mediaId}`),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(crossUserGet.status).toBe(403);

    // 3. Sender user A authorized + Range 206 streaming
    mockedGetServer.mockResolvedValue(
      store.makeClient(userA) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const rangeGet = await streamLetterMedia(
      new Request(`http://localhost:3000/api/letters/media/${mediaId}`, {
        headers: { Range: "bytes=0-3" },
      }),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(rangeGet.status).toBe(206);
    expect(rangeGet.headers.get("content-range")).toBe(
      `bytes 0-3/${videoBytes.byteLength}`
    );
    expect(rangeGet.headers.get("accept-ranges")).toBe("bytes");
    expect((await rangeGet.arrayBuffer()).byteLength).toBe(4);

    // 4. Recipient with shareToken can stream inline, but ?download=1 blocked when allow_media_downloads=false
    mockedGetServer.mockResolvedValue(
      store.makeClient(null) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>
    );
    const recipientStream = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(recipientStream.status).toBe(200);
    expect(recipientStream.headers.get("content-disposition")).toContain("inline");

    const blockedDownload = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345&download=1`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(blockedDownload.status).toBe(403);

    // 5. Other media ID NOT attached to that letter is rejected for that shareToken
    const unattachedRes = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${otherMediaId}?shareToken=sentToken12345`
      ),
      { params: Promise.resolve({ id: otherMediaId }) }
    );
    expect(unattachedRes.status).toBe(403);

    // 6. Download allowed when allow_media_downloads=true
    letterRow.allow_media_downloads = true;
    const allowedDownload = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345&download=1`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(allowedDownload.status).toBe(200);
    expect(allowedDownload.headers.get("content-disposition")).toContain("attachment");

    // 7. Scheduled future letter hides media from recipient & resolveLetterByToken
    letterRow.scheduled_at = new Date(Date.now() + 86_400_000).toISOString();
    const scheduledStream = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(scheduledStream.status).toBe(403);
    expect(await resolveLetterByToken("sentToken12345")).toMatchObject({
      status: "unavailable",
      reason: "scheduled",
    });
    letterRow.scheduled_at = null;

    // 8. Draft status blocks recipient media streaming
    letterRow.status = "draft";
    const draftStream = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(draftStream.status).toBe(403);
    letterRow.status = "sent";

    // 9. Expired letter blocks recipient media streaming
    letterRow.expires_at = new Date(Date.now() - 86_400_000).toISOString();
    const expiredStream = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(expiredStream.status).toBe(403);
    letterRow.expires_at = null;

    // 10. Passcode gate blocks without unlock cookie and grants with valid cookie
    const pwHash = makeScryptHash("OpenLetter2026");
    letterRow.password_hash = pwHash;
    const { cookies } = await import("next/headers");
    vi.mocked(cookies).mockResolvedValue({
      get: () => undefined,
    } as unknown as Awaited<ReturnType<typeof cookies>>);

    const lockedStream = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(lockedStream.status).toBe(403);

    const cookieValue = createUnlockCookieValue("sentToken12345", pwHash)!;
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        name === getUnlockCookieName("sentToken12345")
          ? { name, value: cookieValue }
          : undefined,
    } as unknown as Awaited<ReturnType<typeof cookies>>);

    const unlockedStream = await streamLetterMedia(
      new Request(
        `http://localhost:3000/api/letters/media/${mediaId}?shareToken=sentToken12345`
      ),
      { params: Promise.resolve({ id: mediaId }) }
    );
    expect(unlockedStream.status).toBe(200);

    // 11. resolveLetterByToken appends shareToken to private /api/letters/media/ URLs
    const resolved = await resolveLetterByToken("sentToken12345");
    expect(resolved.status).toBe("granted");
    if (resolved.status === "granted") {
      expect(resolved.letter.mediaItems?.[0].url).toBe(
        `/api/letters/media/${mediaId}?shareToken=sentToken12345`
      );
    }
  });
});

describe("Recipient gallery lightbox, download gating, and editor upload UX", () => {
  const originalXhr = global.XMLHttpRequest;
  const originalFetch = global.fetch;

  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    global.XMLHttpRequest = originalXhr;
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  function makeRecipientLetter(allowMediaDownloads: boolean): LetterPresentation {
    return {
      id: "letter-ui-1",
      shareToken: "tokenUi123",
      occasionName: "Just Because",
      sender: "Julian",
      recipient: "Dear Elena,",
      closing: "Warmly,",
      sentAtLabel: "December 14, 2026",
      paperTone: "ivory",
      body: "Private memories attached.",
      photos: [],
      allowMediaDownloads,
      mediaItems: [
        {
          id: "p1",
          mediaId: "11111111-1111-4111-8111-111111111111",
          kind: "photo",
          url: "/api/letters/media/11111111-1111-4111-8111-111111111111?shareToken=tokenUi123",
          caption: "First garden walk",
          fileName: "walk1.jpg",
        },
        {
          id: "p2",
          mediaId: "22222222-2222-4222-8222-222222222222",
          kind: "photo",
          url: "/api/letters/media/22222222-2222-4222-8222-222222222222?shareToken=tokenUi123",
          caption: "Evening tea",
          fileName: "tea2.jpg",
        },
        {
          id: "v1",
          mediaId: "33333333-3333-4333-8333-333333333333",
          kind: "video",
          url: "/api/letters/media/33333333-3333-4333-8333-333333333333?shareToken=tokenUi123",
          caption: "Rain clip",
          fileName: "rain.mp4",
        },
        {
          id: "a1",
          mediaId: "44444444-4444-4444-8444-444444444444",
          kind: "audio",
          url: "/api/letters/media/44444444-4444-4444-8444-444444444444?shareToken=tokenUi123",
          caption: "Morning voice note",
          fileName: "voice.webm",
        },
      ],
      trackInteractions: false,
    };
  }

  it("supports fullscreen photo gallery navigation and hides downloads when disabled by sender", () => {
    const onClose = vi.fn();
    const { container, rerender } = render(
      <CinematicLetterExperience
        letter={makeRecipientLetter(false)}
        onClose={onClose}
        persistOpeningState={false}
      />
    );

    expect(screen.getByText(/photo gallery \(2\)/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /download/i })).not.toBeInTheDocument();
    expect(
      screen.getByText(/downloads are disabled by the sender for this letter/i)
    ).toBeInTheDocument();

    const videoEl = container.querySelector("video");
    const audioEl = container.querySelector("audio");
    expect(videoEl).toHaveAttribute("controlslist", "nodownload");
    expect(audioEl).toHaveAttribute("controlslist", "nodownload");

    // Open fullscreen lightbox on photo 1, advance to photo 2, Escape closes lightbox without closing letter
    fireEvent.click(
      screen.getByRole("button", { name: /view photo: first garden walk/i })
    );
    expect(
      screen.getByRole("dialog", { name: /fullscreen photo viewer/i })
    ).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /next photo/i }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: /fullscreen photo viewer/i })
    ).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // When sender enables downloads, recipient sees ?download=1 links
    rerender(
      <CinematicLetterExperience
        letter={makeRecipientLetter(true)}
        onClose={onClose}
        persistOpeningState={false}
      />
    );
    const downloadLinks = screen.getAllByRole("link", { name: /download/i });
    expect(downloadLinks.length).toBeGreaterThanOrEqual(4);
    expect(downloadLinks[0]).toHaveAttribute(
      "href",
      "/api/letters/media/11111111-1111-4111-8111-111111111111?shareToken=tokenUi123&download=1"
    );
  });

  it("uploads real files with progress, retries failures, and triggers orphan cleanup DELETE on removal", async () => {
    let attempt = 0;
    const deletedUrls: string[] = [];

    global.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      deletedUrls.push(String(input));
      return Promise.resolve(
        new Response(JSON.stringify({ deleted: true }), { status: 200 })
      );
    });

    class MockXMLHttpRequest {
      upload: { onprogress: ((e: ProgressEvent) => void) | null } = {
        onprogress: null,
      };
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      status = 0;
      responseText = "";

      open() {}
      abort() {
        this.onabort?.();
      }
      send() {
        attempt += 1;
        this.upload.onprogress?.({
          lengthComputable: true,
          loaded: 50,
          total: 100,
        } as ProgressEvent);

        if (attempt === 1) {
          this.status = 500;
          this.responseText = JSON.stringify({ error: "Temporary storage glitch" });
          this.onload?.();
          return;
        }

        this.status = 201;
        this.responseText = JSON.stringify({
          media: {
            id: "media-99999999",
            mediaId: "99999999-9999-4999-8999-999999999999",
            kind: "photo",
            url: "/api/letters/media/99999999-9999-4999-8999-999999999999",
            mimeType: "image/jpeg",
            byteSize: 36,
            fileName: "sunflower.jpg",
          },
        });
        this.onload?.();
      }
    }

    global.XMLHttpRequest = MockXMLHttpRequest as unknown as typeof XMLHttpRequest;

    const onChange = vi.fn();
    const { rerender } = render(
      <MediaAttachmentsEditor
        items={[]}
        onChange={onChange}
        letterId="letter-ui-99"
        clientDraftKey="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
      />
    );

    const fileInput = screen.getByLabelText(/upload photo/i, { selector: "input" });
    const photoFile = makeUploadFile(jpegBytes(), "sunflower.jpg", "image/jpeg");

    fireEvent.change(fileInput, { target: { files: [photoFile] } });

    // First attempt fails -> Retry button appears
    expect(await screen.findByText(/temporary storage glitch/i)).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /retry upload/i });

    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([
        expect.objectContaining({
          mediaId: "99999999-9999-4999-8999-999999999999",
          url: "/api/letters/media/99999999-9999-4999-8999-999999999999",
        }),
      ]);
    });

    // Render with the uploaded item and delete it -> triggers DELETE /api/letters/media
    const uploadedItems = onChange.mock.calls[0][0];
    rerender(
      <MediaAttachmentsEditor
        items={uploadedItems}
        onChange={onChange}
        letterId="letter-ui-99"
        clientDraftKey="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /delete/i }));
    expect(deletedUrls).toEqual([
      "/api/letters/media?id=99999999-9999-4999-8999-999999999999&letterId=letter-ui-99",
    ]);
  });
});
