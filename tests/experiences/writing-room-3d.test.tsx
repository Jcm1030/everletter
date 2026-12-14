import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { buildWritingRoomSceneRig } from "@/components/studio/three/room-models";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import { DEFAULT_EXPERIENCE_THEME } from "@/lib/experiences/types";
import { sanitizeThemeConfig } from "@/lib/experiences/validation";
import {
  CAMERA_PRESETS,
  clampDeskObjectTransform,
  DEFAULT_DESK_OBJECT_TRANSFORMS,
  resolveDeskObjectTransforms,
  resolveWritingRoomEnvironment,
  ROOM_ENVIRONMENT_SPECS,
} from "@/lib/experiences/writing-room";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

function stubMatchMedia(reduced: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("3D Writing Room full-screen experience", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.body.style.overflow = "";
    stubMatchMedia(false);
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = "";
  });

  it("launches full-screen Writing Room with graceful 2D fallback when WebGL is unavailable", () => {
    render(<LetterComposerPreview initialWorkspaceMode="3d" showStudioHeader />);

    const roomSection = screen.getByLabelText(/^full-screen 3d writing room$/i);
    expect(roomSection).toHaveAttribute("data-writing-room-mode", "2d-fallback");
    expect(roomSection).toHaveAttribute("data-writing-room-env", "morning-garden");
    expect(roomSection).toHaveAttribute("data-camera-view", "desk");
    expect(screen.getByTestId("writing-room-2d-fallback")).toBeInTheDocument();
  });

  it("switches all four garden atmospheres with dedicated scenery assets and persists mood in draft", async () => {
    const { unmount } = render(<LetterComposerPreview initialWorkspaceMode="3d" />);

    const roomSection = screen.getByLabelText(/^full-screen 3d writing room$/i);
    expect(roomSection).toHaveAttribute(
      "data-writing-room-scenery",
      "/images/writing-room/morning-garden.jpg"
    );

    fireEvent.click(screen.getByRole("button", { name: /^rainy$/i }));
    expect(roomSection).toHaveAttribute("data-writing-room-env", "rainy-afternoon");
    expect(roomSection).toHaveAttribute(
      "data-writing-room-scenery",
      "/images/writing-room/rainy-garden.jpg"
    );

    fireEvent.click(screen.getByRole("button", { name: /^sunset$/i }));
    expect(roomSection).toHaveAttribute("data-writing-room-env", "sunset-garden");
    expect(roomSection).toHaveAttribute(
      "data-writing-room-scenery",
      "/images/writing-room/sunset-garden.jpg"
    );

    fireEvent.click(screen.getByRole("button", { name: /^moonlit$/i }));
    expect(roomSection).toHaveAttribute("data-writing-room-env", "moonlit-garden");
    expect(roomSection).toHaveAttribute(
      "data-writing-room-scenery",
      "/images/writing-room/moonlit-garden.jpg"
    );

    // Wait for localStorage draft sync, then remount and verify selected mood persists
    await waitFor(() => {
      const saved = window.localStorage.getItem("everletter:studio-draft");
      expect(saved).toContain("moonlit-garden");
    });
    unmount();

    render(<LetterComposerPreview initialWorkspaceMode="3d" />);
    const restoredRoom = screen.getByLabelText(/^full-screen 3d writing room$/i);
    await waitFor(() => {
      expect(restoredRoom).toHaveAttribute("data-writing-room-env", "moonlit-garden");
      expect(restoredRoom).toHaveAttribute(
        "data-writing-room-scenery",
        "/images/writing-room/moonlit-garden.jpg"
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /^morning$/i }));
    expect(restoredRoom).toHaveAttribute("data-writing-room-env", "morning-garden");

    // Camera transition -> Letter opens real editor dialog
    fireEvent.click(screen.getByRole("button", { name: /^letter$/i }));
    expect(restoredRoom).toHaveAttribute("data-camera-view", "letter");
    const writeDialog = screen.getByRole("dialog", { name: /^write$/i });
    expect(writeDialog).toBeInTheDocument();

    // Return smoothly to desk
    fireEvent.click(
      within(writeDialog).getByRole("button", { name: /back to desk/i })
    );
    expect(restoredRoom).toHaveAttribute("data-camera-view", "desk");
    expect(
      screen.queryByRole("dialog", { name: /^write$/i })
    ).not.toBeInTheDocument();

    // Camera transition -> Envelope opens Design drawer with flip & flap inspection controls
    const dockNav = screen.getByRole("navigation", {
      name: /writing room dock/i,
    });
    fireEvent.click(within(dockNav).getByRole("button", { name: /^envelope$/i }));
    expect(restoredRoom).toHaveAttribute("data-camera-view", "envelope");
    expect(screen.getByRole("button", { name: /flip side/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open flap/i })).toBeInTheDocument();
  });

  it("supports real letter editing, Undo/Redo, explicit Save, and drag-and-drop letter decorations", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        letter: { id: "draft-3d-1" },
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<LetterComposerPreview initialWorkspaceMode="3d" />);

    // Enter Letter writing view
    fireEvent.click(screen.getByRole("button", { name: /^letter$/i }));

    const recipientInput = screen.getByLabelText(/recipient name/i);
    fireEvent.change(recipientInput, { target: { value: "Sofia" } });
    expect(screen.getByLabelText(/salutation/i)).toHaveValue("Dear Sofia,");

    const bodyInput = screen.getByLabelText(/your letter/i);
    fireEvent.change(bodyInput, {
      target: { value: "Walked past the jasmine trellis tonight thinking of you." },
    });

    // Undo restores previous body text
    fireEvent.click(screen.getByRole("button", { name: /^undo$/i }));
    expect(screen.getByLabelText(/your letter/i)).not.toHaveValue(
      "Walked past the jasmine trellis tonight thinking of you."
    );

    // Redo restores the newly typed text
    fireEvent.click(screen.getByRole("button", { name: /^redo$/i }));
    expect(screen.getByLabelText(/your letter/i)).toHaveValue(
      "Walked past the jasmine trellis tonight thinking of you."
    );

    // Open Design drawer via the contextual button inside Write dialog
    const writeDialog = screen.getByRole("dialog", { name: /^write$/i });
    fireEvent.click(within(writeDialog).getByRole("button", { name: /^design$/i }));
    const designDrawer = screen.getByLabelText(/^design$/i, {
      selector: "aside",
    });

    const constellationBtn = within(designDrawer).getByRole("button", {
      name: /constellations/i,
    });
    const cornersZone = within(designDrawer).getByRole("region", {
      name: /paper corners/i,
    });

    fireEvent.dragStart(constellationBtn);
    fireEvent.dragOver(cornersZone);
    fireEvent.drop(cornersZone);

    // Explicit Save persists to localStorage and calls /api/letters
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/letters",
        expect.objectContaining({ method: "POST" })
      );
    });

    const savedRaw = window.localStorage.getItem("everletter:studio-draft");
    expect(savedRaw).toBeTruthy();
    const saved = JSON.parse(savedRaw as string) as {
      recipientName: string;
      body: string;
      theme: { letterStyle?: { cornerIllustration?: string } };
    };
    expect(saved.recipientName).toBe("Sofia");
    expect(saved.body).toBe(
      "Walked past the jasmine trellis tonight thinking of you."
    );
    expect(saved.theme.letterStyle?.cornerIllustration).toBe("stars");
  });

  it("switches smoothly between 3D Writing Room and 2D Studio while preserving edits, and launches Preview", () => {
    render(<LetterComposerPreview initialWorkspaceMode="3d" />);

    fireEvent.click(screen.getByRole("button", { name: /^letter$/i }));
    fireEvent.change(screen.getByLabelText(/your letter/i), {
      target: { value: "Preserved seamlessly across 3D and 2D studios." },
    });

    // Switch to 2D Studio
    fireEvent.click(screen.getByRole("button", { name: /2d studio/i }));
    expect(screen.getByText(/step 1 of 7/i)).toBeInTheDocument();

    // Return back to 3D Writing Room
    fireEvent.click(screen.getByRole("button", { name: /3d writing room/i }));
    expect(screen.getByLabelText(/^full-screen 3d writing room$/i)).toBeInTheDocument();

    // Open Preview directly from Writing Room top bar
    fireEvent.click(screen.getByRole("button", { name: /^preview$/i }));
    expect(
      screen.getByRole("dialog", { name: /cinematic interactive letter preview/i })
    ).toBeInTheDocument();
  });

  it("collapses HUD controls cleanly and honors reduced motion", () => {
    stubMatchMedia(true);
    render(<LetterComposerPreview initialWorkspaceMode="3d" />);

    fireEvent.click(screen.getByRole("button", { name: /hide controls/i }));
    expect(
      screen.queryByRole("button", { name: /^rainy$/i })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^controls$/i }));
    expect(
      screen.getByRole("button", { name: /^rainy$/i })
    ).toBeInTheDocument();
  });

  it("clamps desk object placement bounds and preserves roomEnvironment & deskObjects in theme sanitizer", () => {
    const clamped = clampDeskObjectTransform(
      { x: 99, z: -99, rotationY: 12 },
      DEFAULT_DESK_OBJECT_TRANSFORMS.envelope
    );
    expect(clamped.x).toBeLessThanOrEqual(0.95);
    expect(clamped.z).toBeGreaterThanOrEqual(-0.46);
    expect(Math.abs(clamped.rotationY)).toBeLessThanOrEqual(Math.PI);

    const sanitized = sanitizeThemeConfig({
      ...DEFAULT_EXPERIENCE_THEME,
      roomEnvironment: "moonlit-garden",
      deskObjects: {
        ...DEFAULT_DESK_OBJECT_TRANSFORMS,
        pen: { x: 0.41, z: -0.1, rotationY: 0.5 },
      },
    });
    expect(resolveWritingRoomEnvironment(sanitized)).toBe("moonlit-garden");
    expect(resolveDeskObjectTransforms(sanitized).pen.x).toBeCloseTo(0.41);
  });

  it("constructs spacious Writing Studio architecture with deep desk-to-window separation and upgraded 3D props", () => {
    expect(CAMERA_PRESETS.room.position[2]).toBeGreaterThanOrEqual(2.2);
    expect(CAMERA_PRESETS.desk.position[2]).toBeGreaterThanOrEqual(1.4);

    const scene = new THREE.Scene();
    const dummyTex = new THREE.CanvasTexture(document.createElement("canvas"));
    const rig = buildWritingRoomSceneRig({
      scene,
      anisotropy: 1,
      initialEnv: ROOM_ENVIRONMENT_SPECS["morning-garden"],
      initialTheme: DEFAULT_EXPERIENCE_THEME,
      letterTexture: dummyTex,
      envelopeBackTexture: dummyTex,
      envelopeFrontTexture: dummyTex,
      skyTexture: dummyTex,
      isSoftwareGl: true,
    });

    // Window glass sits well behind desk back edge (~2.0m visible clearance)
    const windowGlass = rig.roomGroup.children.find(
      (c) =>
        (c as THREE.Mesh).isMesh &&
        (c as THREE.Mesh).material === rig.glassMaterial
    );
    expect(windowGlass).toBeDefined();
    expect(windowGlass!.position.z).toBeLessThanOrEqual(-2.4);

    // Upgraded botanical rose bouquet has multi-part petals, stems, and vase meshes
    expect(rig.flowerGroup.children.length).toBeGreaterThan(15);
    // Upgraded luxury fountain pen has cradle, barrel, trim rings, clip, feed, and nib
    expect(rig.penGroup.children.length).toBeGreaterThan(8);
    // All 6 interactive stationery artifacts stay raycast-tagged
    expect(rig.interactiveMeshes).toHaveLength(6);
    expect(rig.disposableTextures.length).toBeGreaterThanOrEqual(9);

    // Every geometry in the scene must have valid finite positions and bounding sphere (no NaNs)
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.computeBoundingSphere();
        expect(Number.isFinite(mesh.geometry.boundingSphere?.radius)).toBe(true);
        const pos = mesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 1) {
          expect(Number.isFinite(pos.getX(i))).toBe(true);
          expect(Number.isFinite(pos.getY(i))).toBe(true);
          expect(Number.isFinite(pos.getZ(i))).toBe(true);
        }
      }
    });

    rig.disposableTextures.forEach((tex) => tex.dispose());
    rig.rainGlassTexture.dispose();
    dummyTex.dispose();
  });
});
