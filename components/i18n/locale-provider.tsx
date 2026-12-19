"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  normalizeLocale,
  type Locale,
} from "@/lib/i18n";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function readClientLocaleCookie(): Locale | null {
  if (typeof document === "undefined") {
    return null;
  }
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE_NAME}=`));
  if (!match) {
    return null;
  }
  const value = decodeURIComponent(match.slice(LOCALE_COOKIE_NAME.length + 1));
  return normalizeLocale(value);
}

function readStoredClientLocale(fallback: Locale = DEFAULT_LOCALE): Locale {
  if (typeof window === "undefined") {
    return normalizeLocale(fallback);
  }
  const cookieLocale = readClientLocaleCookie();
  if (cookieLocale) {
    return cookieLocale;
  }
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === "fil") {
      return "fil";
    }
    if (stored === "en") {
      return "en";
    }
  } catch {
    // Ignore storage access errors
  }
  return normalizeLocale(fallback);
}

const LOCALE_EVENT_NAME = "everletter:locale-change";

function persistClientLocale(next: Locale) {
  if (typeof document !== "undefined") {
    document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(
      new CustomEvent<Locale>(LOCALE_EVENT_NAME, { detail: next })
    );
  }
}

export function LocaleProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(() =>
    normalizeLocale(initialLocale)
  );

  useEffect(() => {
    const cookieLocale = readClientLocaleCookie();
    if (!cookieLocale) {
      try {
        const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
        if (stored === "fil" && locale !== "fil") {
          setLocaleState("fil");
          document.documentElement.lang = "fil";
          document.cookie = `${LOCALE_COOKIE_NAME}=fil; path=/; max-age=31536000; samesite=lax`;
        }
      } catch {
        // Ignore storage read errors
      }
    } else if (cookieLocale !== locale) {
      setLocaleState(cookieLocale);
      document.documentElement.lang = cookieLocale;
    }
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      const normalized = normalizeLocale(next);
      persistClientLocale(normalized);
      setLocaleState(normalized);
      try {
        router?.refresh?.();
      } catch {
        // Ignore router refresh outside Next context
      }
    },
    [router]
  );

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

/**
 * Resolves active locale inside client components.
 * Works both inside LocaleProvider and standalone in isolated unit tests, defaulting strictly to "en".
 */
export function useLocale(explicitLocale?: Locale): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  const [standaloneLocale, setStandaloneLocale] = useState<Locale>(() =>
    explicitLocale === "fil"
      ? "fil"
      : readStoredClientLocale(explicitLocale ?? DEFAULT_LOCALE)
  );

  useEffect(() => {
    if (explicitLocale === "fil") {
      setStandaloneLocale("fil");
    }
  }, [explicitLocale]);

  useEffect(() => {
    if (ctx || typeof window === "undefined") {
      return;
    }
    const onLocaleEvent = (event: Event) => {
      const detail = (event as CustomEvent<Locale>).detail;
      if (detail === "en" || detail === "fil") {
        setStandaloneLocale(detail);
      }
    };
    window.addEventListener(LOCALE_EVENT_NAME, onLocaleEvent);
    return () => {
      window.removeEventListener(LOCALE_EVENT_NAME, onLocaleEvent);
    };
  }, [ctx]);

  const setStandalone = useCallback((next: Locale) => {
    const normalized = normalizeLocale(next);
    persistClientLocale(normalized);
    setStandaloneLocale(normalized);
  }, []);

  if (ctx) {
    if (explicitLocale === "fil" && ctx.locale !== "fil") {
      return { locale: "fil", setLocale: ctx.setLocale };
    }
    return ctx;
  }

  return {
    locale: standaloneLocale,
    setLocale: setStandalone,
  };
}

export function LanguageToggle({
  compact = false,
  className = "",
  buttonAriaLabelPrefix = "",
  comfortableTouch = false,
}: {
  compact?: boolean;
  className?: string;
  buttonAriaLabelPrefix?: string;
  comfortableTouch?: boolean;
}) {
  const { locale, setLocale } = useLocale();
  const btnHeightClass = comfortableTouch
    ? "min-h-[44px] min-w-[44px] px-3.5 py-2 text-xs"
    : compact
      ? "min-h-[36px] min-w-[36px] px-2.5 py-1 text-xs"
      : "min-h-[34px] px-3 py-1 text-xs";

  return (
    <div
      role="group"
      aria-label={locale === "fil" ? "Wika" : "Language"}
      className={`inline-flex items-center rounded-full border border-[#c8a26b]/35 bg-[#f6efe6]/85 p-0.5 font-semibold ${className}`}
    >
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        aria-label={`${buttonAriaLabelPrefix}English`}
        className={`${btnHeightClass} whitespace-nowrap rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] ${
          locale === "en"
            ? "bg-[#9b3b54] text-[#fcf8f3]"
            : "text-[#57444a] hover:text-[#2d1f24]"
        }`}
      >
        {compact ? "EN" : "English"}
      </button>
      <button
        type="button"
        onClick={() => setLocale("fil")}
        aria-pressed={locale === "fil"}
        aria-label={`${buttonAriaLabelPrefix}Filipino`}
        className={`${btnHeightClass} whitespace-nowrap rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] ${
          locale === "fil"
            ? "bg-[#9b3b54] text-[#fcf8f3]"
            : "text-[#57444a] hover:text-[#2d1f24]"
        }`}
      >
        {compact ? "FIL" : "Filipino"}
      </button>
    </div>
  );
}

export function LocaleUrlSync({ explicitLang }: { explicitLang?: string }) {
  const { setLocale } = useLocale();

  useEffect(() => {
    if (explicitLang === "en" || explicitLang === "fil") {
      setLocale(explicitLang);
    }
  }, [explicitLang, setLocale]);

  return null;
}

