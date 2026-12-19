"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileAudio,
  Film,
  Image as ImageIcon,
  Link2,
  Lock,
  Mic,
  Plus,
  RefreshCw,
  RotateCw,
  Square,
  Trash2,
  Upload,
  Video,
  X,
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
import {
  ACCEPT_ATTRIBUTE_BY_KIND,
  ALLOWED_MEDIA_MIMES_BY_KIND,
  DEFAULT_MAX_AUDIO_MB,
  DEFAULT_MAX_MEDIA_COUNT,
  DEFAULT_MAX_PHOTO_MB,
  DEFAULT_MAX_VIDEO_MB,
  extractManagedMediaIdFromUrl,
  formatByteSize,
} from "@/lib/letters/media-config";

interface MediaAttachmentsEditorProps {
  items: ExperienceMediaItem[];
  onChange: (next: ExperienceMediaItem[]) => void;
  letterId?: string;
  clientDraftKey?: string;
  allowMediaDownloads?: boolean;
  onToggleAllowMediaDownloads?: (next: boolean) => void;
}

interface UploadTask {
  localId: string;
  kind: MediaAttachmentKind;
  file: File;
  caption?: string;
  replaceTargetItemId?: string;
  replaceMediaId?: string | null;
  progress: number;
  status: "uploading" | "error";
  error?: string;
  previewBlobUrl?: string;
  xhr?: XMLHttpRequest;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
};

function getClientLimitMb(kind: MediaAttachmentKind): number {
  if (kind === "photo") return DEFAULT_MAX_PHOTO_MB;
  if (kind === "video") return DEFAULT_MAX_VIDEO_MB;
  return DEFAULT_MAX_AUDIO_MB;
}

function inferMimeForFile(
  file: File,
  kind: MediaAttachmentKind
): string | null {
  const rawType = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  if (
    rawType &&
    ALLOWED_MEDIA_MIMES_BY_KIND[kind].includes(rawType)
  ) {
    return rawType;
  }
  if (kind === "audio" && rawType === "video/webm") {
    return "audio/webm";
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mapped = MIME_BY_EXTENSION[ext];
  if (!mapped) return null;
  if (kind === "audio" && ext === "webm") return "audio/webm";
  if (kind === "video" && ext === "webm") return "video/webm";
  return ALLOWED_MEDIA_MIMES_BY_KIND[kind].includes(mapped) ? mapped : null;
}

function pickSupportedRecorderMime(): {
  mimeType: string | undefined;
  fileMime: string;
  extension: string;
} {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return { mimeType: undefined, fileMime: "audio/webm", extension: "webm" };
  }

  const candidates = [
    { mimeType: "audio/webm;codecs=opus", fileMime: "audio/webm", extension: "webm" },
    { mimeType: "audio/webm", fileMime: "audio/webm", extension: "webm" },
    { mimeType: "audio/ogg;codecs=opus", fileMime: "audio/ogg", extension: "ogg" },
    { mimeType: "audio/ogg", fileMime: "audio/ogg", extension: "ogg" },
    { mimeType: "audio/mp4", fileMime: "audio/mp4", extension: "m4a" },
  ];

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }
  return { mimeType: undefined, fileMime: "audio/webm", extension: "webm" };
}

export function MediaAttachmentsEditor({
  items,
  onChange,
  letterId,
  clientDraftKey,
  allowMediaDownloads = true,
  onToggleAllowMediaDownloads,
}: MediaAttachmentsEditorProps) {
  const { locale } = useLocale();
  const studioCopy = getStudioCopy(locale);
  const copy = studioCopy.media;
  const sendCopy = studioCopy.sendStep;

  const [kind, setKind] = useState<MediaAttachmentKind>("photo");
  const [urlInput, setUrlInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [showExternalUrlDrawer, setShowExternalUrlDrawer] = useState(false);
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [replaceTarget, setReplaceTarget] = useState<{
    itemId: string;
    kind: MediaAttachmentKind;
    mediaId: string | null;
    caption?: string;
  } | null>(null);

  const itemsRef = useRef<ExperienceMediaItem[]>(items);
  itemsRef.current = items;

  const uploadTasksRef = useRef<UploadTask[]>(uploadTasks);
  uploadTasksRef.current = uploadTasks;

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recorderFormatRef = useRef<{ fileMime: string; extension: string }>({
    fileMime: "audio/webm",
    extension: "webm",
  });

  useEffect(() => {
    return () => {
      for (const task of uploadTasksRef.current) {
        task.xhr?.abort();
        if (task.previewBlobUrl) {
          URL.revokeObjectURL(task.previewBlobUrl);
        }
      }
    };
  }, []);

  const updateItemsWithUpload = (
    uploadedItem: ExperienceMediaItem,
    replaceTargetItemId?: string
  ) => {
    const current = itemsRef.current;
    if (replaceTargetItemId) {
      const exists = current.some((entry) => entry.id === replaceTargetItemId);
      if (exists) {
        const next = current.map((entry) =>
          entry.id === replaceTargetItemId
            ? {
                ...uploadedItem,
                caption: uploadedItem.caption ?? entry.caption,
              }
            : entry
        );
        itemsRef.current = next;
        onChange(next);
        return;
      }
    }

    const deduped = current.filter(
      (entry) =>
        entry.url !== uploadedItem.url &&
        (!uploadedItem.mediaId || entry.mediaId !== uploadedItem.mediaId)
    );
    const next = [...deduped, uploadedItem].slice(0, DEFAULT_MAX_MEDIA_COUNT);
    itemsRef.current = next;
    onChange(next);
  };

  const startUploadTask = (
    file: File,
    uploadKind: MediaAttachmentKind,
    options?: {
      caption?: string;
      replaceTargetItemId?: string;
      replaceMediaId?: string | null;
      existingTaskId?: string;
      previewBlobUrl?: string;
    }
  ) => {
    setError(null);

    if (
      !options?.replaceTargetItemId &&
      itemsRef.current.length +
        uploadTasksRef.current.filter((t) => !t.replaceTargetItemId).length >=
        DEFAULT_MAX_MEDIA_COUNT
    ) {
      setError(copy.maxCountError(DEFAULT_MAX_MEDIA_COUNT));
      return;
    }

    const limitMb = getClientLimitMb(uploadKind);
    if (file.size <= 0 || !inferMimeForFile(file, uploadKind)) {
      setError(copy.unsupportedFileError);
      return;
    }
    if (file.size > limitMb * 1024 * 1024) {
      setError(copy.fileTooLargeError(limitMb));
      return;
    }

    const taskId =
      options?.existingTaskId ??
      `upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("kind", uploadKind);
    formData.append("file", file);
    if (letterId) {
      formData.append("letterId", letterId);
    }
    if (clientDraftKey) {
      formData.append("clientDraftKey", clientDraftKey);
    }
    if (options?.replaceMediaId) {
      formData.append("replaceMediaId", options.replaceMediaId);
    }
    const cleanCaption = sanitizePlainText(options?.caption, 160);
    if (cleanCaption) {
      formData.append("caption", cleanCaption);
    }

    const nextTask: UploadTask = {
      localId: taskId,
      kind: uploadKind,
      file,
      caption: cleanCaption || undefined,
      replaceTargetItemId: options?.replaceTargetItemId,
      replaceMediaId: options?.replaceMediaId,
      progress: 0,
      status: "uploading",
      previewBlobUrl: options?.previewBlobUrl,
      xhr,
    };

    setUploadTasks((prev) => {
      const exists = prev.some((t) => t.localId === taskId);
      if (exists) {
        return prev.map((t) => (t.localId === taskId ? nextTask : t));
      }
      return [...prev, nextTask];
    });

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      const percent = Math.min(
        99,
        Math.max(1, Math.round((event.loaded / event.total) * 100))
      );
      setUploadTasks((prev) =>
        prev.map((t) =>
          t.localId === taskId ? { ...t, progress: percent } : t
        )
      );
    };

    xhr.onload = () => {
      let parsed: {
        error?: string;
        media?: ExperienceMediaItem;
        item?: ExperienceMediaItem;
      } = {};
      try {
        parsed = JSON.parse(xhr.responseText || "{}") as {
          error?: string;
          media?: ExperienceMediaItem;
          item?: ExperienceMediaItem;
        };
      } catch {
        parsed = {};
      }

      const returnedMedia = parsed.media ?? parsed.item;
      if (xhr.status >= 200 && xhr.status < 300 && returnedMedia) {
        const uploadedItem: ExperienceMediaItem = {
          ...returnedMedia,
          caption:
            cleanCaption ||
            returnedMedia.caption ||
            (uploadKind === "audio" && options?.previewBlobUrl
              ? copy.recordedCaptionClean
              : undefined),
        };
        if (options?.previewBlobUrl) {
          URL.revokeObjectURL(options.previewBlobUrl);
        }
        setUploadTasks((prev) => prev.filter((t) => t.localId !== taskId));
        updateItemsWithUpload(uploadedItem, options?.replaceTargetItemId);
        return;
      }

      const failureMessage =
        xhr.status === 401
          ? copy.signInToUploadNote
          : parsed.error || copy.uploadFailedError;
      setUploadTasks((prev) =>
        prev.map((t) =>
          t.localId === taskId
            ? {
                ...t,
                status: "error",
                error: failureMessage,
                xhr: undefined,
              }
            : t
        )
      );
    };

    xhr.onerror = () => {
      setUploadTasks((prev) =>
        prev.map((t) =>
          t.localId === taskId
            ? {
                ...t,
                status: "error",
                error: copy.uploadFailedError,
                xhr: undefined,
              }
            : t
        )
      );
    };

    xhr.onabort = () => {
      setUploadTasks((prev) => prev.filter((t) => t.localId !== taskId));
    };

    xhr.open("POST", "/api/letters/media");
    xhr.send(formData);
  };

  const handleFilesSelected = (
    fileList: FileList | null,
    selectedKind: MediaAttachmentKind
  ) => {
    if (!fileList || fileList.length === 0) return;
    Array.from(fileList).forEach((file) => {
      startUploadTask(file, selectedKind);
    });
  };

  const handleRetryTask = (task: UploadTask) => {
    startUploadTask(task.file, task.kind, {
      caption: task.caption,
      replaceTargetItemId: task.replaceTargetItemId,
      replaceMediaId: task.replaceMediaId,
      existingTaskId: task.localId,
      previewBlobUrl: task.previewBlobUrl,
    });
  };

  const handleCancelOrDismissTask = (task: UploadTask) => {
    if (task.status === "uploading" && task.xhr) {
      task.xhr.abort();
    }
    if (task.previewBlobUrl) {
      URL.revokeObjectURL(task.previewBlobUrl);
    }
    setUploadTasks((prev) => prev.filter((t) => t.localId !== task.localId));
  };

  const handleTriggerReplace = (item: ExperienceMediaItem) => {
    const mediaId =
      item.mediaId ?? extractManagedMediaIdFromUrl(item.url) ?? null;
    setReplaceTarget({
      itemId: item.id,
      kind: item.kind,
      mediaId,
      caption: item.caption,
    });
    window.setTimeout(() => {
      replaceInputRef.current?.click();
    }, 0);
  };

  const handleReplaceFileSelected = (fileList: FileList | null) => {
    const target = replaceTarget;
    setReplaceTarget(null);
    if (!target || !fileList || fileList.length === 0) return;
    startUploadTask(fileList[0], target.kind, {
      caption: target.caption,
      replaceTargetItemId: target.itemId,
      replaceMediaId: target.mediaId,
    });
  };

  const handleAddExternalMedia = () => {
    const trimmedUrl = urlInput.trim();
    if (!isSafeStudioMediaUrl(trimmedUrl, false)) {
      setError(copy.invalidUrlError);
      return;
    }

    if (items.length >= DEFAULT_MAX_MEDIA_COUNT) {
      setError(copy.maxCountError(DEFAULT_MAX_MEDIA_COUNT));
      return;
    }

    const nextItem: ExperienceMediaItem = {
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      url: trimmedUrl,
      caption: sanitizePlainText(captionInput, 160) || undefined,
    };

    const next = [...items, nextItem];
    itemsRef.current = next;
    onChange(next);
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
      const chosen = pickSupportedRecorderMime();
      recorderFormatRef.current = {
        fileMime: chosen.fileMime,
        extension: chosen.extension,
      };
      const recorder = chosen.mimeType
        ? new MediaRecorder(stream, { mimeType: chosen.mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setIsRecording(false);
        const { fileMime, extension } = recorderFormatRef.current;
        const blob = new Blob(chunksRef.current, { type: fileMime });
        if (blob.size <= 0) return;

        const file = new File(
          [blob],
          `voice-note-${Date.now()}.${extension}`,
          { type: fileMime }
        );
        const previewBlobUrl = URL.createObjectURL(blob);
        startUploadTask(file, "audio", {
          caption: copy.recordedCaptionClean,
          previewBlobUrl,
        });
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

  const handleRemove = (item: ExperienceMediaItem) => {
    const next = items.filter((entry) => entry.id !== item.id);
    itemsRef.current = next;
    onChange(next);

    const mediaId =
      item.mediaId ?? extractManagedMediaIdFromUrl(item.url) ?? null;
    if (mediaId && typeof fetch === "function") {
      const params = new URLSearchParams({ id: mediaId });
      if (letterId) {
        params.set("letterId", letterId);
      }
      void fetch(`/api/letters/media?${params.toString()}`, {
        method: "DELETE",
        keepalive: true,
      }).catch(() => {
        // Ignore transient cleanup failure; draft save sweep will also clean orphans
      });
    }
  };

  const handleCaptionChange = (itemId: string, nextCaption: string) => {
    const next = items.map((entry) =>
      entry.id === itemId
        ? {
            ...entry,
            caption: sanitizePlainText(nextCaption, 160) || undefined,
          }
        : entry
    );
    itemsRef.current = next;
    onChange(next);
  };

  return (
    <div className="rounded-3xl border border-[#c8a26b]/35 bg-[#fffcf8] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]">
          {copy.heading}
        </span>

        {!isRecording ? (
          <button
            type="button"
            onClick={handleStartVoiceNote}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-[#fcf8f3] px-3.5 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
          >
            <Mic className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
            <span>{copy.recordVoice}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopVoiceNote}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#9b3b54] px-3.5 py-2 text-xs font-semibold text-[#fcf8f3]"
          >
            <Square className="h-3 w-3" fill="currentColor" aria-hidden="true" />
            <span>{copy.stopRecording}</span>
          </button>
        )}
      </div>

      {/* Hidden File Inputs for Real Private Storage Uploads */}
      <input
        ref={photoInputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE_BY_KIND.photo}
        multiple
        className="sr-only"
        aria-label={copy.uploadPhotoBtn}
        onChange={(e) => {
          handleFilesSelected(e.target.files, "photo");
          e.target.value = "";
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE_BY_KIND.video}
        className="sr-only"
        aria-label={copy.uploadVideoBtn}
        onChange={(e) => {
          handleFilesSelected(e.target.files, "video");
          e.target.value = "";
        }}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE_BY_KIND.audio}
        className="sr-only"
        aria-label={copy.uploadAudioBtn}
        onChange={(e) => {
          handleFilesSelected(e.target.files, "audio");
          e.target.value = "";
        }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept={
          replaceTarget
            ? ACCEPT_ATTRIBUTE_BY_KIND[replaceTarget.kind]
            : ACCEPT_ATTRIBUTE_BY_KIND.photo
        }
        className="sr-only"
        aria-label={copy.replaceMediaBtn}
        onChange={(e) => {
          handleReplaceFileSelected(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Real Device Upload Actions */}
      <div className="rounded-2xl border border-dashed border-[#c8a26b]/55 bg-[#fcf8f3] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#9b3b54]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:bg-[#fdf3f4]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.uploadPhotoBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
          >
            <Film className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
            <span>{copy.uploadVideoBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
          >
            <FileAudio className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
            <span>{copy.uploadAudioBtn}</span>
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-[#856f76]">
          {copy.supportedFormatsHint}
        </p>

        <p className="flex items-start gap-1.5 rounded-xl border border-[#c8a26b]/25 bg-[#f6efe6]/70 px-3 py-2 text-[11px] leading-relaxed text-[#5e4b51]">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6f836a]" aria-hidden="true" />
          <span>{copy.storageSummaryNote}</span>
        </p>
      </div>

      {/* Active & Failed Upload Tasks */}
      {uploadTasks.length > 0 && (
        <ul className="space-y-2" aria-live="polite">
          {uploadTasks.map((task) => (
            <li
              key={task.localId}
              className={`rounded-xl border p-3 text-xs ${
                task.status === "error"
                  ? "border-[#9b3b54]/40 bg-[#fdf3f4] text-[#7c2b41]"
                  : "border-[#c8a26b]/35 bg-[#fcf8f3] text-[#2d1f24]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{task.file.name}</p>
                  <p className="mt-0.5 text-[11px] opacity-85">
                    {task.status === "uploading"
                      ? task.previewBlobUrl
                        ? `${copy.voiceUploadingStatus} (${task.progress}%)`
                        : copy.uploadingStatus(task.progress)
                      : task.error || copy.uploadFailedError}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {task.status === "error" && (
                    <button
                      type="button"
                      onClick={() => handleRetryTask(task)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#9b3b54] px-3 py-1 text-[11px] font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                    >
                      <RotateCw className="h-3 w-3" aria-hidden="true" />
                      <span>{copy.retryUploadBtn}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCancelOrDismissTask(task)}
                    aria-label={copy.cancelUploadBtn}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c8a26b]/35 bg-white text-[#5e4b51] hover:text-[#2d1f24]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {task.status === "uploading" && (
                <div
                  role="progressbar"
                  aria-valuenow={task.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e8d9cb]"
                >
                  <div
                    className="h-full bg-[#9b3b54] transition-all duration-200"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>
              )}

              {task.status === "error" && task.previewBlobUrl && (
                <audio
                  controls
                  preload="metadata"
                  src={task.previewBlobUrl}
                  className="mt-2 w-full"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Optional HTTPS Link Fallback (Collapsible for cleaner UI) */}
      <div>
        <button
          type="button"
          onClick={() => setShowExternalUrlDrawer((prev) => !prev)}
          aria-expanded={showExternalUrlDrawer}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#6f5a60] hover:text-[#2d1f24]"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.externalLinkToggle}</span>
          {showExternalUrlDrawer ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        {showExternalUrlDrawer && (
          <div className="mt-2.5 space-y-2 rounded-xl border border-[#c8a26b]/30 bg-[#fcf8f3]/80 p-3">
            <div className="grid gap-2 sm:grid-cols-12">
              <select
                aria-label={copy.kindAria}
                value={kind}
                onChange={(e) => setKind(e.target.value as MediaAttachmentKind)}
                className="min-h-[44px] rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-xs text-[#2d1f24] sm:col-span-3"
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
                    handleAddExternalMedia();
                  }
                }}
                placeholder={
                  kind === "photo"
                    ? "https://example.com/photo.jpg"
                    : kind === "video"
                      ? "https://example.com/clip.mp4"
                      : "https://example.com/voice.mp3"
                }
                className="min-h-[44px] rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-xs text-[#2d1f24] sm:col-span-5"
              />

              <input
                type="text"
                aria-label={copy.captionAria}
                value={captionInput}
                onChange={(e) => setCaptionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddExternalMedia();
                  }
                }}
                maxLength={120}
                placeholder={copy.captionPlaceholder}
                className="min-h-[44px] rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-xs text-[#2d1f24] sm:col-span-4"
              />
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={handleAddExternalMedia}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#9b3b54]/45 bg-white px-4 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.addMediaBtn}</span>
              </button>
            </div>
          </div>
        )}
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

      {/* Attached Media List with Thumbnails, Caption Edit, Replace, and Safe Delete */}
      {items.length > 0 && (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const isPrivateUpload = Boolean(
              item.mediaId ?? extractManagedMediaIdFromUrl(item.url)
            );
            const itemLabel =
              item.caption ||
              item.fileName ||
              (item.kind === "photo"
                ? copy.kindPhoto
                : item.kind === "video"
                  ? copy.kindVideo
                  : copy.kindAudio);

            return (
              <li
                key={item.id}
                className="rounded-xl border border-[#c8a26b]/35 bg-[#fcf8f3] p-3 text-xs text-[#2d1f24] space-y-2"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    {item.kind === "photo" ? (
                      <img
                        src={item.url}
                        alt={itemLabel}
                        className="h-12 w-12 shrink-0 rounded-lg border border-[#c8a26b]/30 object-cover bg-[#f6efe6]"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#c8a26b]/30 bg-[#f6efe6] text-[#9b3b54]">
                        {item.kind === "video" ? (
                          <Video className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Mic className="h-4 w-4" aria-hidden="true" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 uppercase text-[10px] font-semibold tracking-[0.12em] text-[#6f836a]">
                          {item.kind === "photo" ? (
                            <ImageIcon className="h-3 w-3" aria-hidden="true" />
                          ) : item.kind === "video" ? (
                            <Video className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Mic className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>
                            {item.kind === "photo"
                              ? copy.kindPhoto
                              : item.kind === "video"
                                ? copy.kindVideo
                                : copy.kindAudio}
                          </span>
                        </span>
                        {isPrivateUpload && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#eef3ec] px-1.5 py-0.5 text-[10px] font-medium text-[#485a44]">
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>{copy.privateUploadBadge}</span>
                          </span>
                        )}
                        {item.byteSize ? (
                          <span className="text-[10px] text-[#856f76]">
                            {formatByteSize(item.byteSize)}
                          </span>
                        ) : null}
                      </div>

                      <input
                        type="text"
                        aria-label={copy.editCaptionAria(itemLabel)}
                        value={item.caption ?? ""}
                        onChange={(e) =>
                          handleCaptionChange(item.id, e.target.value)
                        }
                        maxLength={120}
                        placeholder={copy.captionPlaceholder}
                        className="min-h-[40px] w-full rounded-lg border border-[#c8a26b]/30 bg-white px-2.5 py-1 text-base sm:text-xs text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleTriggerReplace(item)}
                      aria-label={copy.replaceMediaAria(itemLabel)}
                      title={copy.replaceMediaBtn}
                      className="inline-flex h-11 items-center gap-1 rounded-xl border border-[#c8a26b]/35 bg-white px-3 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">
                        {copy.replaceMediaBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      aria-label={copy.deleteMediaAria(itemLabel)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#9b3b54] hover:bg-[#fdf3f4]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {item.kind === "audio" && (
                  <audio
                    controls
                    preload="metadata"
                    src={item.url}
                    className="w-full"
                  />
                )}
                {item.kind === "video" && (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={item.url}
                    className="max-h-40 w-full rounded-lg bg-black/80"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {onToggleAllowMediaDownloads && items.length > 0 && (
        <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#c8a26b]/30 bg-[#fcf8f3] px-3.5 py-2.5 text-xs text-[#2d1f24]">
          <span>
            <strong className="block font-semibold">
              {sendCopy.allowDownloadsTitle}
            </strong>
            <span className="text-[#5e4b51]">{sendCopy.allowDownloadsDesc}</span>
          </span>
          <input
            type="checkbox"
            checked={allowMediaDownloads}
            onChange={(e) => onToggleAllowMediaDownloads(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-[#9b3b54]"
          />
        </label>
      )}

      <p className="text-[11px] text-[#856f76]">{copy.playbackNote}</p>
    </div>
  );
}
