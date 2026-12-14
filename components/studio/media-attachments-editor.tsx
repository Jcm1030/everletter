"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  Image as ImageIcon,
  Mic,
  Plus,
  Square,
  Trash2,
  Video,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import type {
  ExperienceMediaItem,
  MediaAttachmentKind,
} from "@/lib/experiences/types";
import {
  isSafeStudioMediaUrl,
  sanitizePlainText,
} from "@/lib/experiences/validation";
import { getStudioCopy } from "@/lib/i18n-copy";

interface MediaAttachmentsEditorProps {
  items: ExperienceMediaItem[];
  onChange: (next: ExperienceMediaItem[]) => void;
}

export function MediaAttachmentsEditor({
  items,
  onChange,
}: MediaAttachmentsEditorProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).media;
  const [kind, setKind] = useState<MediaAttachmentKind>("photo");
  const [urlInput, setUrlInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleAddMedia = () => {
    const trimmedUrl = urlInput.trim();
    if (!isSafeStudioMediaUrl(trimmedUrl, false)) {
      setError(copy.invalidUrlError);
      return;
    }

    const nextItem: ExperienceMediaItem = {
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      url: trimmedUrl,
      caption: sanitizePlainText(captionInput, 160) || undefined,
    };

    onChange([...items, nextItem]);
    setUrlInput("");
    setCaptionInput("");
    setError(null);
  };

  const handleStartVoiceNote = async () => {
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(copy.micUnavailableError);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const objectUrl = URL.createObjectURL(blob);
        onChange([
          ...items,
          {
            id: `audio-${Date.now()}`,
            kind: "audio",
            url: objectUrl,
            caption: copy.recordedCaption,
          },
        ]);
        setIsRecording(false);
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setError(copy.micDeclinedError);
      setIsRecording(false);
    }
  };

  const handleStopVoiceNote = () => {
    recorderRef.current?.stop();
  };

  const handleRemove = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <div className="rounded-2xl border border-[#c8a26b]/35 bg-[#f6efe6]/55 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]">
          {copy.heading}
        </span>

        {!isRecording ? (
          <button
            type="button"
            onClick={handleStartVoiceNote}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3 py-1.5 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
          >
            <Mic className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
            <span>{copy.recordVoice}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopVoiceNote}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-3.5 py-1.5 text-xs font-semibold text-[#fcf8f3]"
          >
            <Square className="h-3 w-3" fill="currentColor" aria-hidden="true" />
            <span>{copy.stopRecording}</span>
          </button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-12">
        <select
          aria-label={copy.kindAria}
          value={kind}
          onChange={(e) => setKind(e.target.value as MediaAttachmentKind)}
          className="min-h-[44px] rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] sm:col-span-3"
        >
          <option value="photo">{copy.kindPhoto}</option>
          <option value="video">{copy.kindVideo}</option>
          <option value="audio">{copy.kindAudio}</option>
        </select>

        <input
          type="url"
          aria-label={copy.urlAria}
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddMedia();
            }
          }}
          placeholder={
            kind === "photo"
              ? "https://example.com/photo.jpg"
              : kind === "video"
                ? "https://example.com/clip.mp4"
                : "https://example.com/voice.mp3"
          }
          className="min-h-[44px] rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] sm:col-span-5"
        />

        <input
          type="text"
          aria-label={copy.captionAria}
          value={captionInput}
          onChange={(e) => setCaptionInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddMedia();
            }
          }}
          maxLength={120}
          placeholder={copy.captionPlaceholder}
          className="min-h-[44px] rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] sm:col-span-4"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-[#856f76]">{copy.playbackNote}</p>
        <button
          type="button"
          onClick={handleAddMedia}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#9b3b54]/45 bg-[#fcf8f3] px-4 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.addMediaBtn}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-2.5 text-xs text-[#7c2b41]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#c8a26b]/30 bg-[#fcf8f3] px-3 py-2 text-xs text-[#2d1f24]"
            >
              <div className="flex min-w-0 items-center gap-2">
                {item.kind === "photo" ? (
                  <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[#9b3b54]" aria-hidden="true" />
                ) : item.kind === "video" ? (
                  <Video className="h-3.5 w-3.5 shrink-0 text-[#9b3b54]" aria-hidden="true" />
                ) : (
                  <Mic className="h-3.5 w-3.5 shrink-0 text-[#9b3b54]" aria-hidden="true" />
                )}
                <span className="truncate font-medium">
                  {item.caption || item.url}
                </span>
                <span className="shrink-0 uppercase text-[10px] tracking-[0.14em] text-[#6f836a]">
                  {item.kind === "photo"
                    ? copy.kindPhoto
                    : item.kind === "video"
                      ? copy.kindVideo
                      : copy.kindAudio}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleRemove(item.id)}
                aria-label={`Delete ${item.kind} ${item.caption || item.id}`}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#9b3b54] hover:bg-[#fdf3f4]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
