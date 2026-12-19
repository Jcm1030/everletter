"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Flower2,
  Gift,
  HelpCircle,
  MailOpen,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { TapToBloomRose } from "@/components/letter/tap-to-bloom-rose";
import { ROSE_COLOR_OPTIONS } from "@/lib/experiences/rose-palettes";
import {
  createDefaultElement,
  type InteractiveElement,
  type InteractiveElementType,
  type RoseColorTheme,
  type RoseInteractionMode,
  type RosePlacement,
  type RoseSoundEffect,
} from "@/lib/experiences/types";
import { getRecipientCopy, getStudioCopy } from "@/lib/i18n-copy";

interface InteractiveElementsBuilderProps {
  elements: InteractiveElement[];
  onChange: (next: InteractiveElement[]) => void;
}

const ELEMENT_GROUPS: Array<{
  id: "notes" | "reveals" | "gifts";
  types: InteractiveElementType[];
}> = [
  { id: "notes", types: ["interactive_message", "question"] },
  { id: "reveals", types: ["scratch_card", "flip_card", "blooming_flower"] },
  { id: "gifts", types: ["gift", "treasure_hunt"] },
];

function ElementTypeIcon({ type }: { type: InteractiveElementType }) {
  switch (type) {
    case "interactive_message":
      return <MailOpen className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />;
    case "question":
      return <HelpCircle className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />;
    case "scratch_card":
      return <Sparkles className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />;
    case "flip_card":
      return <RotateCw className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />;
    case "blooming_flower":
      return <Flower2 className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />;
    case "gift":
      return <Gift className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />;
    case "treasure_hunt":
      return <Compass className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />;
  }
}

export function InteractiveElementsBuilder({
  elements,
  onChange,
}: InteractiveElementsBuilderProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).elementsBuilder;
  const recipientCopy = getRecipientCopy(locale);
  const [previewRoseIds, setPreviewRoseIds] = useState<Record<string, boolean>>({});

  const handleAdd = (type: InteractiveElementType) => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onChange([...elements, createDefaultElement(type, suffix, locale)]);
  };

  const handleUpdate = (index: number, updated: InteractiveElement) => {
    const next = [...elements];
    next[index] = updated;
    onChange(next);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= elements.length) {
      return;
    }
    const next = [...elements];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const handleDuplicate = (index: number) => {
    const source = elements[index];
    const copyTag = locale === "fil" ? "Kopya" : "Copy";
    const clone: InteractiveElement = {
      ...source,
      id: `${source.type}-copy-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${source.title} (${copyTag})`,
      ...(source.type === "treasure_hunt"
        ? {
            clues: source.clues.map((clue, idx) => ({
              ...clue,
              id: `${source.id}-copy-clue-${idx}-${Date.now()}`,
            })),
          }
        : {}),
      ...(source.type === "question" ? { options: [...source.options] } : {}),
    };
    const next = [...elements];
    next.splice(index + 1, 0, clone);
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(elements.filter((_, idx) => idx !== index));
  };

  return (
    <div className="rounded-3xl border border-[#c8a26b]/35 bg-[#fffcf8] p-4 sm:p-5 space-y-5">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]">
          {copy.heading}
        </span>
        <p className="mt-1 text-xs text-[#856f76]">{copy.subtitle}</p>
      </div>

      {/* Categorized Add Element Palette */}
      <div className="space-y-4">
        {ELEMENT_GROUPS.map((group) => (
          <div key={group.id} className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7c2b41]">
              {copy.categories[group.id]}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {group.types.map((type) => (
                <div
                  key={type}
                  className="flex flex-col justify-between rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-3"
                >
                  <button
                    type="button"
                    onClick={() => handleAdd(type)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-white px-3 py-2 text-xs font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                    <span>{copy.palette[type]}</span>
                  </button>
                  <p className="mt-2 text-[11px] leading-snug text-[#5e4b51]">
                    {copy.categoryDescriptions[type]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Element List */}
      {elements.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#c8a26b]/40 bg-[#fcf8f3]/70 p-4 text-xs text-[#856f76]">
          {copy.emptyState}
        </p>
      ) : (
        <div className="space-y-3">
          {elements.map((element, index) => (
            <div
              key={element.id}
              className="rounded-2xl border border-[#c8a26b]/35 bg-[#fcf8f3] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c8a26b]/20 pb-2.5">
                <div className="flex items-center gap-2">
                  <ElementTypeIcon type={element.type} />
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6f836a]">
                    {index + 1}. {element.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => handleMove(index, -1)}
                    aria-label={copy.moveUpAria(element.title)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#c8a26b]/30 bg-white text-[#5e4b51] hover:bg-[#f6efe6] disabled:opacity-40"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={index === elements.length - 1}
                    onClick={() => handleMove(index, 1)}
                    aria-label={copy.moveDownAria(element.title)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#c8a26b]/30 bg-white text-[#5e4b51] hover:bg-[#f6efe6] disabled:opacity-40"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(index)}
                    aria-label={copy.duplicateAria(element.title)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#c8a26b]/30 bg-white text-[#5e4b51] hover:bg-[#f6efe6]"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    aria-label={copy.deleteAria(element.title)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#9b3b54]/30 bg-white text-[#9b3b54] hover:bg-[#fdf3f4]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#c8a26b]/25 bg-[#fffcf8] px-3 py-2 text-[11px] leading-relaxed text-[#5e4b51]">
                <strong className="font-semibold text-[#7c2b41]">
                  {copy.recipientDoesPrefix}
                </strong>{" "}
                {copy.categoryDescriptions[element.type]}
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                  {copy.cardTitle}
                </label>
                <input
                  type="text"
                  value={element.title}
                  onChange={(e) =>
                    handleUpdate(index, { ...element, title: e.target.value })
                  }
                  maxLength={90}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                />
              </div>

              {element.type === "interactive_message" && (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.buttonLabel}
                    </label>
                    <input
                      type="text"
                      value={element.prompt}
                      onChange={(e) =>
                        handleUpdate(index, { ...element, prompt: e.target.value })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.hiddenMessage}
                    </label>
                    <textarea
                      rows={2}
                      value={element.message}
                      onChange={(e) =>
                        handleUpdate(index, { ...element, message: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                  </div>
                </div>
              )}

              {element.type === "question" && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.questionPrompt}
                    </label>
                    <input
                      type="text"
                      value={element.question}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          question: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.answerChoices}
                    </label>
                    <input
                      type="text"
                      value={element.options.join(", ")}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          options: e.target.value
                            .split(",")
                            .map((part) => part.trim())
                            .filter(Boolean),
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                    {element.options.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {element.options.map((opt, optIdx) => (
                          <span
                            key={`${opt}-${optIdx}`}
                            className="rounded-lg border border-[#c8a26b]/30 bg-[#f6efe6] px-2 py-0.5 text-[11px] text-[#5e4b51]"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-xs text-[#5e4b51]">
                    <input
                      type="checkbox"
                      checked={element.allowCustomReply}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          allowCustomReply: e.target.checked,
                        })
                      }
                      className="h-5 w-5 accent-[#9b3b54]"
                    />
                    <span>{copy.allowCustomReply}</span>
                  </label>
                </div>
              )}

              {element.type === "scratch_card" && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.foilPrompt}
                    </label>
                    <input
                      type="text"
                      value={element.prompt}
                      onChange={(e) =>
                        handleUpdate(index, { ...element, prompt: e.target.value })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.hiddenScratchReveal}
                    </label>
                    <input
                      type="text"
                      value={element.hiddenReveal}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          hiddenReveal: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                  </div>
                </div>
              )}

              {element.type === "flip_card" && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.cardFrontLabel}
                    </label>
                    <input
                      type="text"
                      value={element.frontLabel}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          frontLabel: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.backMessage}
                    </label>
                    <textarea
                      rows={2}
                      value={element.backMessage}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          backMessage: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                    />
                  </div>
                </div>
              )}

              {element.type === "blooming_flower" && (() => {
                const activeColor: RoseColorTheme = element.roseColor ?? "blush-pink";
                const activeMode: RoseInteractionMode = element.interactionMode ?? "tap";
                const activePlacement: RosePlacement = element.placement ?? "before-letter";
                const activeSound: RoseSoundEffect = element.soundEffect ?? "none";
                const durationMs = element.bloomDurationMs ?? 2200;
                const isPreviewOpen = Boolean(previewRoseIds[element.id]);

                return (
                  <div className="space-y-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                          {copy.bloomButtonLabel}
                        </label>
                        <input
                          type="text"
                          value={element.flowerLabel}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              flowerLabel: e.target.value,
                            })
                          }
                          maxLength={120}
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                          {copy.bloomDurationLabel} ({(durationMs / 1000).toFixed(1)}s)
                        </label>
                        <input
                          type="range"
                          min={1200}
                          max={4000}
                          step={200}
                          value={durationMs}
                          aria-label={copy.bloomDurationLabel}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              bloomDurationMs: Number(e.target.value),
                            })
                          }
                          className="mt-2.5 w-full accent-[#9b3b54]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                        {copy.noteInsidePetals}
                      </label>
                      <textarea
                        rows={2}
                        value={element.petalNote}
                        onChange={(e) =>
                          handleUpdate(index, {
                            ...element,
                            petalNote: e.target.value,
                          })
                        }
                        maxLength={500}
                        className="mt-1 w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                      />
                    </div>

                    {/* Rose Color Swatches + Custom Color */}
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                        {copy.roseColorLabel}
                      </span>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {ROSE_COLOR_OPTIONS.map((opt) => {
                          const selected = activeColor === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() =>
                                handleUpdate(index, {
                                  ...element,
                                  roseColor: opt.id,
                                })
                              }
                              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                selected
                                  ? "border-[#9b3b54] bg-[#fdf3f4] text-[#7c2b41]"
                                  : "border-[#c8a26b]/35 bg-white text-[#5e4b51] hover:border-[#9b3b54]/45"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="h-3.5 w-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: opt.swatch }}
                              />
                              <span>{copy.roseColors[opt.id]}</span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          aria-pressed={activeColor === "custom"}
                          onClick={() =>
                            handleUpdate(index, {
                              ...element,
                              roseColor: "custom",
                              customRoseHex: element.customRoseHex || "#c95b76",
                            })
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            activeColor === "custom"
                              ? "border-[#9b3b54] bg-[#fdf3f4] text-[#7c2b41]"
                              : "border-[#c8a26b]/35 bg-white text-[#5e4b51] hover:border-[#9b3b54]/45"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{
                              backgroundColor: element.customRoseHex || "#c95b76",
                            }}
                          />
                          <span>{copy.roseColors.custom}</span>
                        </button>

                        {activeColor === "custom" && (
                          <input
                            type="color"
                            aria-label={copy.customColorLabel}
                            value={element.customRoseHex || "#c95b76"}
                            onChange={(e) =>
                              handleUpdate(index, {
                                ...element,
                                roseColor: "custom",
                                customRoseHex: e.target.value,
                              })
                            }
                            className="h-9 w-12 cursor-pointer rounded-lg border border-[#c8a26b]/40 bg-white p-0.5"
                          />
                        )}
                      </div>
                    </div>

                    {/* Interaction Mode, Placement & Sound */}
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                          {copy.interactionModeLabel}
                        </label>
                        <select
                          aria-label={copy.interactionModeLabel}
                          value={activeMode}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              interactionMode: e.target.value as RoseInteractionMode,
                            })
                          }
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-2.5 py-1.5 text-xs font-medium text-[#2d1f24]"
                        >
                          <option value="tap">{copy.modeTap}</option>
                          <option value="hold">{copy.modeHold}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                          {copy.placementLabel}
                        </label>
                        <select
                          aria-label={copy.placementLabel}
                          value={activePlacement}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              placement: e.target.value as RosePlacement,
                            })
                          }
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-2.5 py-1.5 text-xs font-medium text-[#2d1f24]"
                        >
                          <option value="before-letter">{copy.placementBeforeLetter}</option>
                          <option value="inside-letter">{copy.placementInsideLetter}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                          {copy.soundEffectLabel}
                        </label>
                        <select
                          aria-label={copy.soundEffectLabel}
                          value={activeSound}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              soundEffect: e.target.value as RoseSoundEffect,
                            })
                          }
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-2.5 py-1.5 text-xs font-medium text-[#2d1f24]"
                        >
                          <option value="none">{copy.soundNone}</option>
                          <option value="soft-chime">{copy.soundChime}</option>
                          <option value="harp-bloom">{copy.soundHarp}</option>
                        </select>
                      </div>
                    </div>

                    {/* Optional Dedication, Signature & Second-Tap Note */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                          {copy.dedicationLabel}
                        </label>
                        <input
                          type="text"
                          value={element.dedication ?? ""}
                          placeholder={copy.dedicationPlaceholder}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              dedication: e.target.value || undefined,
                            })
                          }
                          maxLength={120}
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                          {copy.closingSignatureLabel}
                        </label>
                        <input
                          type="text"
                          value={element.closingSignature ?? ""}
                          placeholder={copy.closingSignaturePlaceholder}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              closingSignature: e.target.value || undefined,
                            })
                          }
                          maxLength={100}
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                        {copy.secondMessageLabel}
                      </label>
                      <input
                        type="text"
                        value={element.secondMessage ?? ""}
                        placeholder={copy.secondMessagePlaceholder}
                        onChange={(e) =>
                          handleUpdate(index, {
                            ...element,
                            secondMessage: e.target.value || undefined,
                          })
                        }
                        maxLength={400}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-[#5e4b51]">
                        <input
                          type="checkbox"
                          checked={element.showDewDrops !== false}
                          onChange={(e) =>
                            handleUpdate(index, {
                              ...element,
                              showDewDrops: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#9b3b54]"
                        />
                        <span>{copy.showDewDropsLabel}</span>
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          setPreviewRoseIds((prev) => ({
                            ...prev,
                            [element.id]: !isPreviewOpen,
                          }))
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#9b3b54]/40 bg-[#fdf3f4] px-4 py-1.5 text-xs font-semibold text-[#7c2b41] transition-colors hover:bg-[#f7dfe3]"
                      >
                        {isPreviewOpen ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copy.hidePreviewRoseBtn}</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copy.previewRoseBtn}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {isPreviewOpen && (
                      <div className="pt-2">
                        <TapToBloomRose
                          element={element}
                          copy={recipientCopy}
                          isDark={false}
                          accentColor="#9b3b54"
                          compact
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              {element.type === "gift" && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.unwrapButtonLabel}
                    </label>
                    <input
                      type="text"
                      value={element.giftTitle}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          giftTitle: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.giftMessage}
                    </label>
                    <textarea
                      rows={2}
                      value={element.giftMessage}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          giftMessage: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.optionalGiftLink}
                    </label>
                    <input
                      type="url"
                      value={element.giftLinkUrl ?? ""}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          giftLinkUrl: e.target.value || undefined,
                        })
                      }
                      placeholder="https://..."
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                    />
                  </div>
                </div>
              )}

              {element.type === "treasure_hunt" && (
                <div className="space-y-2.5">
                  {element.clues.map((clue, clueIdx) => (
                    <div
                      key={clue.id}
                      className="flex flex-col gap-2 rounded-xl border border-[#c8a26b]/25 bg-[#f6efe6]/50 p-2.5 sm:flex-row sm:items-center"
                    >
                      <input
                        type="text"
                        aria-label={
                          locale === "fil"
                            ? `Pahiwatig ${clueIdx + 1}`
                            : `Clue ${clueIdx + 1} hint`
                        }
                        value={clue.hint}
                        onChange={(e) => {
                          const nextClues = [...element.clues];
                          nextClues[clueIdx] = { ...clue, hint: e.target.value };
                          handleUpdate(index, { ...element, clues: nextClues });
                        }}
                        placeholder={copy.clueHintPlaceholder}
                        className="min-h-[38px] flex-1 rounded-lg border border-[#c8a26b]/35 bg-white px-2.5 py-1 text-xs text-[#2d1f24]"
                      />
                      <input
                        type="text"
                        aria-label={
                          locale === "fil"
                            ? `Sagot sa pahiwatig ${clueIdx + 1}`
                            : `Clue ${clueIdx + 1} answer`
                        }
                        value={clue.answer}
                        onChange={(e) => {
                          const nextClues = [...element.clues];
                          nextClues[clueIdx] = {
                            ...clue,
                            answer: e.target.value,
                          };
                          handleUpdate(index, { ...element, clues: nextClues });
                        }}
                        placeholder={copy.clueAnswerPlaceholder}
                        className="min-h-[38px] sm:w-36 rounded-lg border border-[#c8a26b]/35 bg-white px-2.5 py-1 text-xs text-[#2d1f24]"
                      />
                      {element.clues.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextClues = element.clues.filter(
                              (_, cIdx) => cIdx !== clueIdx
                            );
                            handleUpdate(index, { ...element, clues: nextClues });
                          }}
                          aria-label={copy.removeClueAria(clueIdx + 1)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#9b3b54] hover:bg-[#fdf3f4]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                  {element.clues.length < 6 && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextClues = [
                          ...element.clues,
                          {
                            id: `${element.id}-clue-${Date.now()}`,
                            hint: "",
                            answer: "",
                          },
                        ];
                        handleUpdate(index, { ...element, clues: nextClues });
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3 py-1 text-xs font-semibold text-[#7c2b41] hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.addClueBtn}</span>
                    </button>
                  )}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]">
                      {copy.finalTreasureReward}
                    </label>
                    <input
                      type="text"
                      value={element.finalReward}
                      onChange={(e) =>
                        handleUpdate(index, {
                          ...element,
                          finalReward: e.target.value,
                        })
                      }
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-sm text-[#2d1f24]"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
