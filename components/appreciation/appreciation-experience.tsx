"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flower2,
  Heart,
  Layers,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { PortraitMedallion } from "@/components/appreciation/portrait-medallion";
import { SupporterProfileEditor } from "@/components/appreciation/supporter-profile-editor";
import {
  Garden3DCanvas,
  type GardenCameraMode,
} from "@/components/appreciation/three/garden-3d-canvas";
import {
  getFrameStyleMeta,
  type AppreciationPublicPortrait,
  type SupporterOwnProfile,
} from "@/lib/support/appreciation-types";

interface AppreciationExperienceProps {
  initialPortraits: AppreciationPublicPortrait[];
  initialOwnProfile?: SupporterOwnProfile | null;
  initialManageToken?: string | null;
  openEditorInitially?: boolean;
}

export function AppreciationExperience({
  initialPortraits,
  initialOwnProfile = null,
  initialManageToken = null,
  openEditorInitially = false,
}: AppreciationExperienceProps) {
  const [portraits, setPortraits] =
    useState<AppreciationPublicPortrait[]>(initialPortraits);
  const [ownProfile, setOwnProfile] = useState<SupporterOwnProfile | null>(
    initialOwnProfile
  );
  const [manageToken, setManageToken] = useState<string | null>(
    initialManageToken
  );
  const [selectedPortraitId, setSelectedPortraitId] = useState<string | null>(
    null
  );
  const [cameraMode, setCameraMode] = useState<GardenCameraMode>("overview");
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [editorOpen, setEditorOpen] = useState(
    openEditorInitially || Boolean(initialOwnProfile && initialManageToken)
  );
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const studioButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Coordinate with bottom-right DeveloperSupportWidget so overlays never collide on mobile
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasBottomOverlay = Boolean(
      selectedPortraitId || directoryOpen || editorOpen
    );
    window.dispatchEvent(
      new CustomEvent("everletter:overlay-visibility", {
        detail: { source: "appreciation-garden", hidden: hasBottomOverlay },
      })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("everletter:overlay-visibility", {
          detail: { source: "appreciation-garden", hidden: false },
        })
      );
    };
  }, [directoryOpen, editorOpen, selectedPortraitId]);

  // Escape dismissal for open portrait sheet or quick directory
  useEffect(() => {
    if (!selectedPortraitId && !directoryOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (directoryOpen) {
        setDirectoryOpen(false);
        return;
      }
      if (selectedPortraitId) {
        setSelectedPortraitId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [directoryOpen, selectedPortraitId]);

  // Read fragment-based invites only in the browser, then remove credentials
  // from the address bar and exchange them in a same-origin POST body.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const fragment = new URLSearchParams(url.hash.replace(/^#/, ""));
    const fragmentToken = fragment.get("invite") ?? fragment.get("token");
    if (fragmentToken) {
      setManageToken(fragmentToken);
      setEditorOpen(true);
      url.hash = "";
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}`
      );
      return;
    }

    const hadLegacyCredential =
      url.searchParams.has("invite") || url.searchParams.has("token");
    if (hadLegacyCredential) {
      url.searchParams.delete("invite");
      url.searchParams.delete("token");
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`
      );
    }
  }, []);

  // Exchange a new or legacy invite token for the scoped HttpOnly cookie.
  // Existing cookie-based access uses GET and never places credentials in URLs.
  useEffect(() => {
    if (initialOwnProfile !== null) return;
    let active = true;
    const profileRequest = manageToken
      ? fetch("/api/appreciation/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ manageToken }),
        })
      : fetch("/api/appreciation/profile");
    profileRequest
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { profile?: SupporterOwnProfile | null } | null) => {
        if (!active || !json?.profile) return;
        setOwnProfile(json.profile);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialOwnProfile, manageToken]);

  const selectedPortrait = useMemo(
    () => portraits.find((p) => p.id === selectedPortraitId) ?? null,
    [portraits, selectedPortraitId]
  );

  const selectedIndex = useMemo(
    () =>
      selectedPortrait
        ? portraits.findIndex((p) => p.id === selectedPortrait.id)
        : -1,
    [portraits, selectedPortrait]
  );

  const show2dWall = webglUnavailable || viewMode === "2d";

  const handleStepPortrait = (direction: -1 | 1) => {
    if (portraits.length === 0) return;
    if (selectedIndex < 0) {
      setSelectedPortraitId(portraits[0].id);
      return;
    }
    const nextIndex =
      (selectedIndex + direction + portraits.length) % portraits.length;
    setSelectedPortraitId(portraits[nextIndex].id);
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-[#f6ece4] via-[#fcf8f3] to-[#eef3ec] text-[#2d1f24]">
      {/* 3D Garden Stage or Graceful 2D Botanical Wall */}
      {!show2dWall ? (
        <div className="absolute inset-0">
          <Garden3DCanvas
            portraits={portraits}
            selectedPortraitId={selectedPortraitId}
            cameraMode={cameraMode}
            reducedMotion={reducedMotion}
            onSelectPortrait={(id) => {
              setSelectedPortraitId(id);
              setDirectoryOpen(false);
            }}
            onWebGLUnavailable={() => {
              setWebglUnavailable(true);
              setViewMode("2d");
            }}
          />
        </div>
      ) : (
        <div
          data-testid="garden-2d-fallback"
          className="paper-grain absolute inset-0 overflow-y-auto px-4 pb-28 pt-28 sm:px-6 sm:pt-24 lg:px-8"
        >
          <div className="mx-auto max-w-5xl">
            <div className="rounded-[2rem] border border-[#c8a26b]/40 bg-[#fcf8f3]/96 p-6 text-center shadow-lg sm:p-10">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#6f836a]">
                <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Appreciation Wall</span>
              </p>
              <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-5xl">
                Garden of Appreciation
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#5e4b51] sm:text-base">
                A serene botanical tribute honoring verified EVERLETTER supporters who chose to share a frame or bloom here. Amounts and private payment details never appear.
              </p>

              {portraits.length === 0 ? (
                <div className="mt-8 rounded-3xl border border-dashed border-[#c8a26b]/45 bg-[#f6efe6]/60 p-8 sm:p-10">
                  <Flower2
                    className="mx-auto h-8 w-8 text-[#8fa189]"
                    aria-hidden="true"
                  />
                  <p className="font-display mt-3 text-2xl italic text-[#5e4b51]">
                    The garden awaits its first verified blooms—and honors those who give quietly in private.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("everletter:open-support-modal")
                      )
                    }
                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/55 bg-white px-5 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:bg-[#fdf3f4]"
                  >
                    <Heart className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                    <span>Support the Developer</span>
                  </button>
                </div>
              ) : (
                <ul
                  aria-label="Garden of Appreciation supporter portraits"
                  className="mt-8 grid justify-items-center gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                >
                  {portraits.map((portrait) => (
                    <li key={portrait.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedPortraitId(portrait.id)}
                        className="group rounded-3xl p-1 transition-transform hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
                      >
                        <PortraitMedallion
                          displayName={portrait.displayName}
                          isAnonymous={portrait.isAnonymous}
                          avatarType={portrait.avatarType}
                          avatarPreset={portrait.avatarPreset}
                          avatarSymbol={portrait.avatarSymbol}
                          monogramText={portrait.monogramText}
                          avatarImageUrl={portrait.avatarImageUrl}
                          frameStyle={portrait.frameStyle}
                          size="md"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Minimal Top Floating Navigation Bar (Crisp non-blur surfaces over WebGL) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3]/96 px-3.5 py-2 text-xs font-semibold text-[#2d1f24] shadow-md transition-colors hover:border-[#9b3b54]/55 hover:bg-white sm:px-4"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
            <span>Return to main website</span>
          </Link>

          <div className="hidden items-center gap-2 rounded-full border border-[#c8a26b]/35 bg-[#fcf8f3]/95 px-4 py-2 shadow-sm md:inline-flex">
            <Flower2 className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
            <span className="font-display text-base font-semibold text-[#2d1f24]">
              Garden of Appreciation
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {!webglUnavailable && (
            <div
              role="group"
              aria-label="Garden camera and view mode"
              className="inline-flex items-center gap-1 rounded-full border border-[#c8a26b]/40 bg-[#fcf8f3]/96 p-1 shadow-md"
            >
              <button
                type="button"
                aria-pressed={viewMode === "3d" && cameraMode === "overview" && !selectedPortraitId}
                onClick={() => {
                  setViewMode("3d");
                  setCameraMode("overview");
                  setSelectedPortraitId(null);
                }}
                className={`min-h-[40px] rounded-full px-3 py-1 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                  viewMode === "3d" && cameraMode === "overview" && !selectedPortraitId
                    ? "bg-[#9b3b54] text-[#fcf8f3]"
                    : "text-[#5e4b51] hover:text-[#2d1f24]"
                }`}
              >
                Garden
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "3d" && cameraMode === "wall" && !selectedPortraitId}
                onClick={() => {
                  setViewMode("3d");
                  setCameraMode("wall");
                  setSelectedPortraitId(null);
                }}
                className={`min-h-[40px] rounded-full px-3 py-1 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                  viewMode === "3d" && cameraMode === "wall" && !selectedPortraitId
                    ? "bg-[#9b3b54] text-[#fcf8f3]"
                    : "text-[#5e4b51] hover:text-[#2d1f24]"
                }`}
              >
                Wall
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "2d"}
                onClick={() => setViewMode("2d")}
                className={`min-h-[40px] rounded-full px-3 py-1 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                  viewMode === "2d"
                    ? "bg-[#9b3b54] text-[#fcf8f3]"
                    : "text-[#5e4b51] hover:text-[#2d1f24]"
                }`}
              >
                Gallery
              </button>
            </div>
          )}

          {portraits.length > 0 && (
            <button
              type="button"
              onClick={() => setDirectoryOpen((prev) => !prev)}
              aria-expanded={directoryOpen}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3]/96 px-3.5 py-2 text-xs font-semibold text-[#2d1f24] shadow-md hover:border-[#9b3b54]/55"
            >
              <Layers className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
              <span className="tabular-nums">Portraits ({portraits.length})</span>
            </button>
          )}

          <button
            ref={studioButtonRef}
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-2 text-xs font-semibold text-[#fcf8f3] shadow-md transition-colors hover:bg-[#7c2b41]"
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {ownProfile ? "Customize Portrait" : "Supporter Studio"}
            </span>
          </button>
        </div>
      </header>

      {/* Quiet Empty-Garden Floating Message inside 3D view */}
      {!show2dWall && portraits.length === 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 flex justify-center px-4 sm:bottom-6">
          <div className="pointer-events-auto max-w-md rounded-3xl border border-[#c8a26b]/40 bg-[#fcf8f3]/96 px-6 py-4 text-center shadow-xl">
            <p className="font-display text-xl font-semibold text-[#2d1f24]">
              A quiet sanctuary for verified supporters
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5e4b51]">
              Only manually verified contributions with explicit publication consent bloom here. All support stays private by default.
            </p>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent("everletter:open-support-modal"))
              }
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/55 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
            >
              <Heart className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
              <span>Support the Developer</span>
            </button>
          </div>
        </div>
      )}

      {/* Portrait Quick Directory Drawer (Accessible / Mobile-Friendly Selector) */}
      {directoryOpen && portraits.length > 0 && (
        <aside
          aria-label="Garden portrait directory"
          className="fixed right-4 top-28 z-30 max-h-[62dvh] w-[min(calc(100vw-2rem),20rem)] overflow-y-auto rounded-3xl border border-[#c8a26b]/45 bg-[#fcf8f3]/98 p-4 shadow-2xl sm:top-20"
        >
          <div className="flex items-center justify-between border-b border-[#c8a26b]/20 pb-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6f836a] tabular-nums">
              Verified Blooms ({portraits.length})
            </p>
            <button
              type="button"
              onClick={() => setDirectoryOpen(false)}
              aria-label="Close portrait directory"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#5e4b51] hover:bg-[#f6efe6]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-3 space-y-1.5">
            {portraits.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPortraitId(p.id);
                    setDirectoryOpen(false);
                  }}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    selectedPortraitId === p.id
                      ? "border-[#9b3b54] bg-[#fdf3f4] font-semibold text-[#7c2b41]"
                      : "border-[#c8a26b]/25 bg-white text-[#2d1f24] hover:border-[#9b3b54]/45"
                  }`}
                >
                  <span className="truncate">{p.displayName}</span>
                  <span className="ml-2 shrink-0 text-[11px] text-[#856f76]">
                    {getFrameStyleMeta(p.frameStyle).label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {/* Tapped / Selected Portrait Overlay Card (Crisp HTML5/CSS3 Overlay) */}
      {selectedPortrait && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={`Portrait details for ${selectedPortrait.displayName}`}
          style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom, 1.25rem))" }}
          className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-md rounded-3xl border border-[#c8a26b]/50 bg-[#fcf8f3]/98 p-5 shadow-2xl sm:left-6 sm:right-auto sm:mx-0"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-4">
              <PortraitMedallion
                displayName={selectedPortrait.displayName}
                isAnonymous={selectedPortrait.isAnonymous}
                avatarType={selectedPortrait.avatarType}
                avatarPreset={selectedPortrait.avatarPreset}
                avatarSymbol={selectedPortrait.avatarSymbol}
                monogramText={selectedPortrait.monogramText}
                avatarImageUrl={selectedPortrait.avatarImageUrl}
                frameStyle={selectedPortrait.frameStyle}
                size="sm"
              />
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#53674f]">
                  <Sparkles className="h-3 w-3 text-[#c8a26b]" aria-hidden="true" />
                  <span>
                    {selectedPortrait.isAnonymous
                      ? "Anonymous Supporter"
                      : "Verified Supporter"}
                  </span>
                </p>
                <h2 className="font-display mt-1 text-2xl font-semibold text-[#2d1f24]">
                  {selectedPortrait.displayName}
                </h2>
                <p className="mt-1 text-xs text-[#5e4b51]">
                  Frame: {getFrameStyleMeta(selectedPortrait.frameStyle).label}
                </p>
                <p className="mt-1 text-[11px] text-[#856f76] tabular-nums">
                  Verified{" "}
                  {new Date(selectedPortrait.verifiedAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedPortraitId(null)}
              aria-label="Close portrait details"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#c8a26b]/35 bg-white text-[#5e4b51] hover:text-[#2d1f24]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#c8a26b]/20 pt-3">
            {portraits.length > 1 ? (
              <div className="flex flex-1 items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleStepPortrait(-1)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#c8a26b]/35 bg-white px-4 py-1.5 text-xs font-semibold text-[#2d1f24] hover:border-[#9b3b54]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>

                <span className="text-xs text-[#856f76] tabular-nums">
                  {selectedIndex + 1} of {portraits.length}
                </span>

                <button
                  type="button"
                  onClick={() => handleStepPortrait(1)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#c8a26b]/35 bg-white px-4 py-1.5 text-xs font-semibold text-[#2d1f24] hover:border-[#9b3b54]"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <span className="text-xs text-[#856f76]">
                Selected garden keepsake
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedPortraitId(null);
                setCameraMode("overview");
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#8fa189]/45 bg-[#eef3ec] px-3.5 py-1.5 text-xs font-semibold text-[#3f503c] hover:bg-[#dfe9dc]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to overview</span>
            </button>
          </div>
        </section>
      )}

      {/* Subtle 3D interaction hint */}
      {!show2dWall && portraits.length > 0 && !selectedPortrait && (
        <div className="pointer-events-none fixed bottom-4 left-4 z-20 hidden items-center gap-2 rounded-full border border-[#c8a26b]/35 bg-[#fcf8f3]/95 px-4 py-2 text-xs text-[#5e4b51] shadow-sm sm:inline-flex">
          <Eye className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
          <span>Drag to look around · Tap any portrait frame to inspect</span>
        </div>
      )}

      {/* Supporter Identity & Profile Customization Drawer */}
      <SupporterProfileEditor
        open={editorOpen}
        initialProfile={ownProfile}
        manageToken={manageToken}
        onClose={() => {
          setEditorOpen(false);
          studioButtonRef.current?.focus();
        }}
        onProfileUpdated={(nextProfile, nextPortraits) => {
          setOwnProfile(nextProfile);
          if (nextPortraits) {
            setPortraits(nextPortraits);
          }
        }}
      />
    </div>
  );
}
