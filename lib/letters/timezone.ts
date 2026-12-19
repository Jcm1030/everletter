export function getLocalTimeZone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved && isValidTimeZone(resolved)) {
      return resolved;
    }
  } catch {
    // Fall back to UTC if Intl timezone lookup is unavailable
  }
  return "UTC";
}

export function isValidTimeZone(timeZone: string | null | undefined): boolean {
  if (!timeZone || typeof timeZone !== "string") return false;
  const trimmed = timeZone.trim();
  if (!trimmed || trimmed.length > 80) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

function getZonedDateParts(
  utcMs: number,
  timeZone: string
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second ?? 0,
  };
}

function computeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = getZonedDateParts(utcMs, timeZone);
  const zonedAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    0
  );
  return zonedAsUtc - utcMs;
}

const WALL_CLOCK_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const HAS_OFFSET_PATTERN = /(?:Z|[+-]\d{2}:\d{2})$/i;

/**
 * Converts a local `YYYY-MM-DDTHH:mm` wall-clock string (or ISO string) into a UTC ISO-8601 timestamp,
 * accurately accounting for the sender's IANA timezone and Daylight Saving Time transitions.
 */
export function localDateTimeInputToUtcIso(
  rawValue: string | null | undefined,
  timeZone?: string | null
): string | null {
  if (!rawValue || typeof rawValue !== "string") return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  if (HAS_OFFSET_PATTERN.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }

  const wallMatch = WALL_CLOCK_PATTERN.exec(trimmed);
  if (!wallMatch) {
    const fallback = Date.parse(trimmed);
    return Number.isNaN(fallback) ? null : new Date(fallback).toISOString();
  }

  const year = Number(wallMatch[1]);
  const month = Number(wallMatch[2]);
  const day = Number(wallMatch[3]);
  const hour = Number(wallMatch[4]);
  const minute = Number(wallMatch[5]);
  const second = wallMatch[6] ? Number(wallMatch[6]) : 0;

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const resolvedZone = isValidTimeZone(timeZone)
    ? timeZone!.trim()
    : getLocalTimeZone();

  if (resolvedZone === "UTC") {
    const utcDate = new Date(Date.UTC(year, month - 1, day, hour, minute, second, 0));
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return utcDate.toISOString();
  }

  const targetNaiveUtc = Date.UTC(year, month - 1, day, hour, minute, second, 0);
  // Check calendar validity (e.g. reject Feb 30)
  const check = new Date(targetNaiveUtc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  let guess = targetNaiveUtc - computeZoneOffsetMs(targetNaiveUtc, resolvedZone);
  for (let i = 0; i < 3; i += 1) {
    const offset = computeZoneOffsetMs(guess, resolvedZone);
    const nextGuess = targetNaiveUtc - offset;
    if (nextGuess === guess) break;
    guess = nextGuess;
  }

  return new Date(guess).toISOString();
}

/**
 * Converts a stored UTC ISO timestamp into a `YYYY-MM-DDTHH:mm` string in the specified
 * (or browser local) IANA timezone for `<input type="datetime-local">`.
 */
export function utcIsoToLocalDateTimeInput(
  utcIso: string | null | undefined,
  timeZone?: string | null
): string {
  if (!utcIso) return "";
  const ms = Date.parse(utcIso);
  if (Number.isNaN(ms)) return "";

  const pad = (n: number) => String(n).padStart(2, "0");

  if (isValidTimeZone(timeZone)) {
    const parts = getZonedDateParts(ms, timeZone!.trim());
    return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(
      parts.hour
    )}:${pad(parts.minute)}`;
  }

  const date = new Date(ms);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateTimeWithTimezone(
  utcIso: string | null | undefined,
  timeZone?: string | null,
  locale: "en" | "fil" = "en"
): string {
  if (!utcIso) return "";
  const ms = Date.parse(utcIso);
  if (Number.isNaN(ms)) return "";

  const zone = isValidTimeZone(timeZone) ? timeZone!.trim() : getLocalTimeZone();
  return new Intl.DateTimeFormat(locale === "fil" ? "en-PH" : "en-US", {
    timeZone: zone,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(ms));
}

export function formatUtcDateTime(
  utcIso: string | null | undefined,
  locale: "en" | "fil" = "en"
): string {
  if (!utcIso) return "";
  const ms = Date.parse(utcIso);
  if (Number.isNaN(ms)) return "";

  return new Intl.DateTimeFormat(locale === "fil" ? "en-PH" : "en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(ms));
}
