"use client";

import { useEffect, useState } from "react";
import { BookmarkPlus, FolderOpen, Lock, Trash2 } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import type {
  CustomLetterDraft,
  PersonalTemplateRecord,
} from "@/lib/experiences/types";
import { sanitizePlainText } from "@/lib/experiences/validation";
import { getStudioCopy } from "@/lib/i18n-copy";
import { getOccasionNameBySlugOrName } from "@/lib/occasions";

const LOCAL_TEMPLATES_KEY = "everletter:personal-templates";

interface PersonalTemplatesDrawerProps {
  draft: CustomLetterDraft;
  onApplyTemplate: (template: PersonalTemplateRecord) => void;
}

export function PersonalTemplatesDrawer({
  draft,
  onApplyTemplate,
}: PersonalTemplatesDrawerProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).templatesDrawer;
  const [templateName, setTemplateName] = useState("");
  const [templates, setTemplates] = useState<PersonalTemplateRecord[]>([]);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadTemplates = async () => {
      try {
        const res = await fetch("/api/templates");
        if (res.ok) {
          const data = (await res.json()) as {
            templates?: PersonalTemplateRecord[];
          };
          if (active && Array.isArray(data.templates)) {
            setTemplates(data.templates);
            return;
          }
        }
      } catch {
        // Fall back to private browser storage when offline or unauthenticated
      }

      try {
        const raw = window.localStorage.getItem(LOCAL_TEMPLATES_KEY);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw) as PersonalTemplateRecord[];
        if (active && Array.isArray(parsed)) {
          setTemplates(parsed);
        }
      } catch {
        // Ignore malformed cache
      }
    };

    void loadTemplates();
    return () => {
      active = false;
    };
  }, []);

  const persistLocal = (next: PersonalTemplateRecord[]) => {
    try {
      window.localStorage.setItem(LOCAL_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  const handleSaveTemplate = async () => {
    const cleanName = sanitizePlainText(templateName, 100);
    if (!cleanName) {
      setStatusNote(copy.emptyNameError);
      return;
    }

    const payload = {
      name: cleanName,
      occasion: draft.occasion,
      creationMode: draft.creationMode,
      presetSlug: draft.presetSlug,
      theme: draft.theme,
      recipient: draft.recipient,
      body: draft.body,
      closing: draft.closing,
      sender: draft.sender,
      interactiveElements: draft.interactiveElements,
      mediaItems: draft.mediaItems.filter((item) => !item.url.startsWith("blob:")),
      musicProvider: draft.music?.provider ?? null,
      musicUrl: draft.music?.originalUrl ?? null,
      trackInteractions: draft.trackInteractions,
    };

    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = (await res.json()) as { template: PersonalTemplateRecord };
        const next = [data.template, ...templates];
        setTemplates(next);
        persistLocal(next);
        setTemplateName("");
        setStatusNote(copy.savedCloud(data.template.name));
        return;
      }
    } catch {
      // Fall back to local private template storage
    }

    const localRecord: PersonalTemplateRecord = {
      ...payload,
      id: `local-tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    const next = [localRecord, ...templates];
    setTemplates(next);
    persistLocal(next);
    setTemplateName("");
    setStatusNote(copy.savedLocal(localRecord.name));
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!id.startsWith("local-tpl-")) {
      try {
        await fetch(`/api/templates?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      } catch {
        // Continue local removal
      }
    }
    const next = templates.filter((item) => item.id !== id);
    setTemplates(next);
    persistLocal(next);
  };

  return (
    <div className="rounded-2xl border border-[#c8a26b]/35 bg-[#f6efe6]/55 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]">
          <Lock className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
          <span>{copy.heading}</span>
        </span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={templateName}
          onChange={(e) => {
            setTemplateName(e.target.value);
            setStatusNote(null);
          }}
          maxLength={100}
          aria-label={copy.ariaName}
          placeholder={copy.placeholder}
          className="min-h-[44px] flex-1 rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3.5 py-2 text-base sm:text-sm text-[#2d1f24]"
        />
        <button
          type="button"
          onClick={handleSaveTemplate}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-2 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41]"
        >
          <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.saveBtn}</span>
        </button>
      </div>

      {statusNote && (
        <p className="text-xs text-[#6f836a]">{statusNote}</p>
      )}

      {templates.length > 0 && (
        <ul className="space-y-2">
          {templates.map((tpl) => (
            <li
              key={tpl.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c8a26b]/30 bg-[#fcf8f3] px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#2d1f24]">
                  {tpl.name}
                </p>
                <p className="text-[11px] text-[#856f76]">
                  {getOccasionNameBySlugOrName(tpl.occasion, locale)} ·{" "}
                  {copy.elementsCount(tpl.interactiveElements.length)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApplyTemplate(tpl)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#c8a26b]/45 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                >
                  <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.loadBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(tpl.id)}
                  aria-label={copy.deleteAria(tpl.name)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#9b3b54] hover:bg-[#fdf3f4]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
