import { findExperiencePreset } from "@/lib/experiences/presets";
import {
  sanitizeInteractiveElements,
  sanitizeMediaItems,
  sanitizeThemeConfig,
} from "@/lib/experiences/validation";
import { OCCASION_CATEGORIES } from "@/lib/occasions";
import { parseMusicLink } from "@/lib/music/links";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  readUnlockCookie,
  verifyUnlockCookieValue,
} from "@/lib/letters/passcode";
import {
  attachShareTokenToMediaItems,
  attachShareTokenToPhotos,
} from "@/lib/letters/media-config";
import {
  isSafeMediaUrl,
  type LetterAccessResult,
  type LetterMusic,
  type LetterPaperTone,
  type LetterPhoto,
} from "@/lib/letters/types";

const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;

const SHOWCASE_LETTERS: Record<
  string,
  {
    recipient: string;
    sender: string;
    closing: string;
    sentAtLabel: string;
    paperTone: LetterPaperTone;
    body: string;
  }
> = {
  "romantic-love": {
    recipient: "Hey Elena,",
    sender: "Julian",
    closing: "Always yours,",
    sentAtLabel: "December 10, 2026",
    paperTone: "blush",
    body: `I wanted to send you something quiet tonight, away from busy schedules and endless notifications.

Even on regular Tuesdays, the warmth you bring into a room turns simple routines into moments I hold onto. Thank you for laughing so easily, for really listening when I talk, and for making home feel like being next to you.

Whenever a day gets overwhelming, come back to this letter and remember how much you are loved.`,
  },
  "best-friends": {
    recipient: "To my favorite human,",
    sender: "Maya",
    closing: "Always in your corner,",
    sentAtLabel: "December 10, 2026",
    paperTone: "ivory",
    body: `We do not live around the corner anymore, yet somehow nothing between us ever feels distant.

Thank you for every late-night call, every honest piece of advice, and every mess we ended up laughing about later. Having a friend who remembers who I used to be and still cheers for who I am now means everything.`,
  },
  "birthday-greetings": {
    recipient: "Happy Birthday, Camille!",
    sender: "With love from home",
    closing: "Here is to your best year yet,",
    sentAtLabel: "December 10, 2026",
    paperTone: "parchment",
    body: `I hope this next year brings you unhurried mornings, exciting new starts, and people who celebrate you as generously as you celebrate everyone else.

Keep this note as a small reminder of how much you are appreciated today and every day after.`,
  },
  "anniversary-monthsary": {
    recipient: "My love,",
    sender: "Marco",
    closing: "Still choosing you,",
    sentAtLabel: "December 10, 2026",
    paperTone: "blush",
    body: `From our very first coffee together to the quiet Sunday mornings we share now, every month with you has felt steady and real.

Thank you for your patience, your kindness, and for growing alongside me.`,
  },
  "apology-appreciation": {
    recipient: "Dear Rafael,",
    sender: "Hannah",
    closing: "With sincere thanks,",
    sentAtLabel: "December 10, 2026",
    paperTone: "parchment",
    body: `I wanted to slow down and say this properly instead of sending a rushed text. You deserved patience and honesty, and I am truly sorry for letting you down.

Thank you for taking the time to hear me out and for being so gracious with me.`,
  },
  "just-because": {
    recipient: "Hey Sam,",
    sender: "Alex",
    closing: "Thinking of you,",
    sentAtLabel: "December 10, 2026",
    paperTone: "ivory",
    body: `No special occasion today—you just crossed my mind this afternoon and made me smile.

I hope whatever is on your plate this week feels a little lighter knowing someone is cheering for you.`,
  },
  "friendship-family": {
    recipient: "Dear Mom & Dad,",
    sender: "Carlo",
    closing: "With all my love,",
    sentAtLabel: "December 10, 2026",
    paperTone: "parchment",
    body: `I do not say this nearly enough, but everything steady in my life comes from the patience, care, and quiet sacrifices you made for me first.

Thank you for always having my back and leaving the light on.`,
  },
  "minimalist-vintage": {
    recipient: "Dear L.,",
    sender: "J.",
    closing: "Warmly,",
    sentAtLabel: "December 10, 2026",
    paperTone: "ivory",
    body: `Just a few honest words, written down so they stay just as true years from tonight as they are right now.`,
  },
};

function normalizePaperTone(value: unknown): LetterPaperTone {
  if (
    value === "blush" ||
    value === "parchment" ||
    value === "ivory" ||
    value === "sage" ||
    value === "midnight"
  ) {
    return value;
  }
  return "ivory";
}

function sanitizePhotos(rawPhotos: unknown): LetterPhoto[] {
  if (!Array.isArray(rawPhotos)) {
    return [];
  }

  const safePhotos: LetterPhoto[] = [];
  for (let i = 0; i < rawPhotos.length; i += 1) {
    const item = rawPhotos[i];
    if (
      item &&
      typeof item === "object" &&
      "url" in item &&
      typeof item.url === "string" &&
      isSafeMediaUrl(item.url)
    ) {
      safePhotos.push({
        id:
          "id" in item && typeof item.id === "string"
            ? item.id
            : `photo-${i}`,
        url: item.url,
        caption:
          "caption" in item && typeof item.caption === "string"
            ? item.caption
            : undefined,
      });
    }
  }
  return safePhotos;
}

export async function resolveLetterByToken(
  token: string
): Promise<LetterAccessResult> {
  const cleanToken = token.trim();
  if (!TOKEN_PATTERN.test(cleanToken)) {
    return {
      status: "unavailable",
      reason: "not_found",
      message: "This letter link is invalid or incomplete.",
    };
  }

  // Curated ready-made interactive experience showcases
  const preset = findExperiencePreset(cleanToken);
  if (preset) {
    return {
      status: "granted",
      isPreviewShowcase: true,
      letter: {
        id: `preset-${preset.slug}`,
        occasionName: `${preset.occasion} · ${preset.name}`,
        sender: preset.sender,
        recipient: preset.recipient,
        closing: preset.closing,
        sentAtLabel: "December 10, 2026",
        paperTone: preset.theme.paperTone,
        body: preset.body,
        photos: [],
        mediaItems: [],
        theme: preset.theme,
        interactiveElements: preset.interactiveElements,
        trackInteractions: false,
      },
    };
  }

  // Curated public stationery showcases linked from the public gallery
  const showcaseOccasion = OCCASION_CATEGORIES.find(
    (item) => item.slug === cleanToken
  );
  const showcaseContent = SHOWCASE_LETTERS[cleanToken];

  if (showcaseOccasion && showcaseContent) {
    return {
      status: "granted",
      isPreviewShowcase: true,
      letter: {
        id: `showcase-${showcaseOccasion.slug}`,
        occasionName: showcaseOccasion.name,
        sender: showcaseContent.sender,
        recipient: showcaseContent.recipient,
        closing: showcaseContent.closing,
        sentAtLabel: showcaseContent.sentAtLabel,
        paperTone: showcaseContent.paperTone,
        body: showcaseContent.body,
        photos: [],
        mediaItems: [],
        trackInteractions: false,
      },
    };
  }

  // Private letter lookup when Supabase is configured
  const adminSupabase = getSupabaseAdminClient();
  const serverSupabase = adminSupabase ? null : await getSupabaseServerClient();
  const queryClient = adminSupabase ?? serverSupabase;

  if (!queryClient) {
    return {
      status: "unavailable",
      reason: "access_denied",
      message:
        "This private letter cannot be verified right now because letter storage is not connected.",
    };
  }

  try {
    const { data: tableData, error } = await queryClient
      .from("letters")
      .select(
        "id, share_token, status, delivery_status, occasion, sender_display_name, recipient_salutation, closing_line, body, paper_tone, theme_config, interactive_elements, photos, media_items, allow_media_downloads, music_provider, music_url, track_interactions, notify_on_open, scheduled_at, expires_at, password_hash"
      )
      .eq("share_token", cleanToken)
      .maybeSingle();

    let data: Record<string, unknown> | null =
      (tableData as Record<string, unknown> | null) ?? null;
    let lookupError = error;

    // If anon/non-owner table reads are blocked (RLS returns empty OR Postgres returns
    // 42501 permission denied) when SUPABASE_SERVICE_ROLE_KEY is unset, fall back to
    // the privacy-gated get_shared_letter_by_token RPC.
    if (
      !adminSupabase &&
      !data &&
      serverSupabase &&
      typeof serverSupabase.rpc === "function"
    ) {
      const rpcResult = await serverSupabase.rpc("get_shared_letter_by_token", {
        p_share_token: cleanToken,
      });
      lookupError = rpcResult.error;
      if (Array.isArray(rpcResult.data)) {
        data =
          (rpcResult.data[0] as Record<string, unknown> | undefined) ?? null;
      } else if (rpcResult.data && typeof rpcResult.data === "object") {
        data = rpcResult.data as Record<string, unknown>;
      }
    }

    const deliveryStatus =
      data && typeof data.delivery_status === "string"
        ? data.delivery_status
        : null;

    if (
      lookupError ||
      !data ||
      data.status === "draft" ||
      deliveryStatus === "draft" ||
      deliveryStatus === "cancelled"
    ) {
      if (lookupError) {
        console.error("[letters/access] Failed to resolve shared letter", {
          code: lookupError.code ?? "",
          message: lookupError.message ?? "Unknown lookup error",
          usedAdminClient: Boolean(adminSupabase),
        });
      }
      return {
        status: "unavailable",
        reason: "not_found",
        message: "This private letter could not be found or is no longer shared.",
      };
    }

    const now = Date.now();

    // Never reveal scheduled/processing/failed letters or letters whose delivery time has not arrived
    if (
      deliveryStatus === "scheduled" ||
      deliveryStatus === "processing" ||
      deliveryStatus === "failed" ||
      (typeof data.scheduled_at === "string" &&
        Date.parse(data.scheduled_at) > now)
    ) {
      return {
        status: "unavailable",
        reason: "scheduled",
        message: "This letter link is not available yet.",
      };
    }

    if (
      typeof data.expires_at === "string" &&
      Date.parse(data.expires_at) <= now
    ) {
      return {
        status: "unavailable",
        reason: "expired",
        message: "This letter has expired and is no longer available.",
      };
    }

    const storedPasswordHash =
      typeof data.password_hash === "string" && data.password_hash.length > 0
        ? data.password_hash
        : null;
    const hasPasswordGate = Boolean(storedPasswordHash || data.has_password);

    // Do not expose letter content unless passcode cookie verification succeeds
    if (hasPasswordGate) {
      if (!storedPasswordHash) {
        return {
          status: "unavailable",
          reason: "access_denied",
          requiresPasscode: true,
          message:
            "This letter is password-protected. Server verification key is required to unlock it.",
        };
      }

      const unlockCookie = await readUnlockCookie(cleanToken);
      const isUnlocked = verifyUnlockCookieValue(
        cleanToken,
        storedPasswordHash,
        unlockCookie
      );

      if (!isUnlocked) {
        return {
          status: "unavailable",
          reason: "access_denied",
          requiresPasscode: true,
          message:
            "This letter is password-protected. Enter the passcode from your sender to open it.",
        };
      }
    }

    let validatedMusic: LetterMusic | null = null;
    if (typeof data.music_url === "string" && data.music_url.trim()) {
      const parsedMusic = parseMusicLink(data.music_url);
      if (
        parsedMusic.valid &&
        (!data.music_provider ||
          parsedMusic.link.provider === data.music_provider)
      ) {
        validatedMusic = parsedMusic.link;
      }
    }

    const theme = sanitizeThemeConfig(data.theme_config);
    const paperTone = normalizePaperTone(data.paper_tone ?? theme.paperTone);
    const resolvedTheme = { ...theme, paperTone };

    const grantedPhotos = attachShareTokenToPhotos(
      sanitizePhotos(data.photos),
      cleanToken
    );
    const grantedMediaItems = attachShareTokenToMediaItems(
      sanitizeMediaItems(data.media_items, { allowBlob: false }),
      cleanToken
    );

    return {
      status: "granted",
      isPreviewShowcase: false,
      letter: {
        id: String(data.id),
        shareToken: cleanToken,
        occasionName:
          typeof data.occasion === "string" && data.occasion
            ? data.occasion
            : "Private Letter",
        sender:
          typeof data.sender_display_name === "string" && data.sender_display_name
            ? data.sender_display_name
            : "Someone who cares",
        recipient:
          typeof data.recipient_salutation === "string" &&
          data.recipient_salutation
            ? data.recipient_salutation
            : "Dearest,",
        closing:
          typeof data.closing_line === "string" && data.closing_line
            ? data.closing_line
            : "With warmth,",
        sentAtLabel: new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
        paperTone,
        body: typeof data.body === "string" ? data.body : "",
        photos: grantedPhotos,
        mediaItems: grantedMediaItems,
        allowMediaDownloads: data.allow_media_downloads !== false,
        music: validatedMusic,
        theme: resolvedTheme,
        interactiveElements: sanitizeInteractiveElements(data.interactive_elements),
        trackInteractions: Boolean(data.track_interactions),
        notifyOnOpen: Boolean(data.notify_on_open),
      },
    };
  } catch (err) {
    console.error("[letters/access] Unexpected error resolving letter", {
      message: err instanceof Error ? err.message : String(err),
    });
    return {
      status: "unavailable",
      reason: "access_denied",
      message: "This private letter could not be accessed right now.",
    };
  }
}
