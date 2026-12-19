"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Music2, Pencil, Trash2 } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { LetterMusicPlayer } from "@/components/letter/letter-music-player";
import { getStudioCopy } from "@/lib/i18n-copy";
import type { LetterMusic } from "@/lib/letters/types";
import { parseMusicLink } from "@/lib/music/links";

interface MusicLinkPickerProps {
  value: LetterMusic | null;
  onChange: (next: LetterMusic | null) => void;
}

export function MusicLinkPicker({ value, onChange }: MusicLinkPickerProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).music;
  const [isOpen, setIsOpen] = useState(Boolean(value));
  const [draftUrl, setDraftUrl] = useState(value?.originalUrl ?? "");
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (nextRaw: string) => {
    setDraftUrl(nextRaw);

    if (!nextRaw.trim()) {
      setError(null);
      onChange(null);
      return;
    }

    const parsed = parseMusicLink(nextRaw);
    if (parsed.valid) {
      setError(null);
      onChange(parsed.link);
    } else {
      setError(parsed.error);
    }
  };

  const handleRemove = () => {
    setDraftUrl("");
    setError(null);
    onChange(null);
    setIsOpen(false);
  };

  const handleChangeLink = () => {
    setIsOpen(true);
    setDraftUrl(value?.originalUrl ?? "");
    setError(null);
  };

  if (!isOpen && !value) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#c8a26b]/45 bg-[#fffcf8] px-4 py-2 text-xs font-semibold text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:bg-[#f7dfe3]/35 hover:text-[#2d1f24]"
        >
          <Music2 className="h-4 w-4 text-[#9b3b54]" aria-hidden="true" />
          <span>{copy.addMusicOptional}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#c8a26b]/35 bg-[#fffcf8] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="letter-music-url"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
        >
          <Music2 className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
          <span>{copy.heading}</span>
        </label>

        {value && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleChangeLink}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#5e4b51] hover:text-[#2d1f24]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.change}</span>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#9b3b54] hover:text-[#7c2b41]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.remove}</span>
            </button>
          </div>
        )}
      </div>

      <input
        id="letter-music-url"
        type="url"
        value={draftUrl}
        onChange={(e) => handleInputChange(e.target.value)}
        placeholder={copy.placeholder}
        className="mt-2.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#2d1f24] placeholder:text-[#856f76]/70 focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
      />

      <p className="mt-1.5 text-[11px] text-[#856f76]">{copy.hint}</p>

      {error && (
        <div
          role="alert"
          className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-2.5 text-xs text-[#7c2b41]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {value && !error && (
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#2d1f24]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#6f836a]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.detected(value.label)}</span>
            </span>
          </div>
          <LetterMusicPlayer
            music={value}
            allowAutoplayOnMount={false}
            compact
          />
        </div>
      )}

      {!value && (
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={handleRemove}
            className="min-h-[40px] rounded-lg px-2.5 text-xs font-medium text-[#856f76] hover:text-[#2d1f24]"
          >
            {copy.cancel}
          </button>
        </div>
      )}
    </div>
  );
}
