import type { ExperienceTheme } from "@/lib/experiences/types";
import type {
  LetterCornerIllustration,
  LetterSmallDecoration,
  EnvelopeBotanicalAccent,
  LetterBorderStyle,
} from "@/lib/experiences/artifact";

export type WritingRoomEnvironment =
  | "morning-garden"
  | "rainy-afternoon"
  | "sunset-garden"
  | "moonlit-garden";

export type WritingRoomCameraView =
  | "room"
  | "desk"
  | "envelope"
  | "letter"
  | "design";

export type DeskInteractiveObjectId =
  | "letter"
  | "envelope"
  | "pen"
  | "wax-stamp"
  | "ribbon"
  | "postal-stamp";

export interface DeskObjectTransform {
  x: number;
  z: number;
  rotationY: number;
}

export type DeskMovableObjectId =
  | "envelope"
  | "pen"
  | "wax-stamp"
  | "ribbon"
  | "postal-stamp";

export const WRITING_ROOM_ENVIRONMENT_IDS: WritingRoomEnvironment[] = [
  "morning-garden",
  "rainy-afternoon",
  "sunset-garden",
  "moonlit-garden",
];

export const DESK_MOVABLE_OBJECT_IDS: DeskMovableObjectId[] = [
  "envelope",
  "pen",
  "wax-stamp",
  "ribbon",
  "postal-stamp",
];

export const DEFAULT_WRITING_ROOM_ENVIRONMENT: WritingRoomEnvironment =
  "morning-garden";

export const DEFAULT_DESK_OBJECT_TRANSFORMS: Record<
  DeskMovableObjectId,
  DeskObjectTransform
> = {
  envelope: { x: 0.44, z: -0.02, rotationY: -0.24 },
  pen: { x: 0.25, z: 0.24, rotationY: -0.52 },
  "wax-stamp": { x: 0.62, z: 0.22, rotationY: 0.22 },
  ribbon: { x: -0.52, z: 0.19, rotationY: 0.32 },
  "postal-stamp": { x: -0.54, z: -0.14, rotationY: -0.18 },
};

export interface RoomEnvironmentSpec {
  id: WritingRoomEnvironment;
  sceneryImage: string;
  skyTop: string;
  skyHorizon: string;
  skyGlow: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  lampColor: string;
  lampIntensity: number;
  candleIntensity: number;
  wallTint: string;
  trimTint: string;
  foliageTint: string;
  blossomTint: string;
  particleMode: "pollen" | "rain" | "petals" | "fireflies";
  exposure: number;
  isNight: boolean;
}

export const ROOM_ENVIRONMENT_SPECS: Record<
  WritingRoomEnvironment,
  RoomEnvironmentSpec
> = {
  "morning-garden": {
    id: "morning-garden",
    sceneryImage: "/images/writing-room/morning-garden.jpg",
    skyTop: "#b8d7eb",
    skyHorizon: "#fbf3df",
    skyGlow: "#fff4cf",
    fogColor: "#efe7d6",
    fogDensity: 0.022,
    sunColor: "#fff1d4",
    sunIntensity: 2.4,
    sunPosition: [1.6, 3.8, -5.2],
    hemiSky: "#e6f2ff",
    hemiGround: "#937c63",
    hemiIntensity: 1.08,
    lampColor: "#ffdca8",
    lampIntensity: 0.65,
    candleIntensity: 0.45,
    wallTint: "#f2ebe0",
    trimTint: "#d9ccb8",
    foliageTint: "#5f8158",
    blossomTint: "#e2889b",
    particleMode: "pollen",
    exposure: 1.08,
    isNight: false,
  },
  "rainy-afternoon": {
    id: "rainy-afternoon",
    sceneryImage: "/images/writing-room/rainy-garden.jpg",
    skyTop: "#5f7083",
    skyHorizon: "#a8b6c2",
    skyGlow: "#c8d3dc",
    fogColor: "#8c9aa7",
    fogDensity: 0.032,
    sunColor: "#cbd9e8",
    sunIntensity: 1.25,
    sunPosition: [0.6, 3.5, -4.8],
    hemiSky: "#9eb3c9",
    hemiGround: "#4f4642",
    hemiIntensity: 0.88,
    lampColor: "#ffc478",
    lampIntensity: 2.4,
    candleIntensity: 1.2,
    wallTint: "#dcd6cf",
    trimTint: "#bdb5ab",
    foliageTint: "#3e5f47",
    blossomTint: "#cc7188",
    particleMode: "rain",
    exposure: 1.02,
    isNight: false,
  },
  "sunset-garden": {
    id: "sunset-garden",
    sceneryImage: "/images/writing-room/sunset-garden.jpg",
    skyTop: "#644b6d",
    skyHorizon: "#f2a97e",
    skyGlow: "#ffd49c",
    fogColor: "#d99d81",
    fogDensity: 0.024,
    sunColor: "#ffb87d",
    sunIntensity: 2.45,
    sunPosition: [-1.4, 2.2, -5.6],
    hemiSky: "#f4b99b",
    hemiGround: "#6d4d44",
    hemiIntensity: 0.96,
    lampColor: "#ffc882",
    lampIntensity: 1.7,
    candleIntensity: 1.0,
    wallTint: "#ecd9cd",
    trimTint: "#cfb3a3",
    foliageTint: "#4a6544",
    blossomTint: "#ea7f90",
    particleMode: "petals",
    exposure: 1.06,
    isNight: false,
  },
  "moonlit-garden": {
    id: "moonlit-garden",
    sceneryImage: "/images/writing-room/moonlit-garden.jpg",
    skyTop: "#11172a",
    skyHorizon: "#2a385b",
    skyGlow: "#a9c0ec",
    fogColor: "#1b243c",
    fogDensity: 0.028,
    sunColor: "#a8c1f0",
    sunIntensity: 1.2,
    sunPosition: [1.5, 3.6, -5.4],
    hemiSky: "#4f6593",
    hemiGround: "#2c221d",
    hemiIntensity: 0.68,
    lampColor: "#ffbf73",
    lampIntensity: 2.85,
    candleIntensity: 1.55,
    wallTint: "#9a959a",
    trimTint: "#6e6972",
    foliageTint: "#2d443c",
    blossomTint: "#bf748d",
    particleMode: "fireflies",
    exposure: 1.05,
    isNight: true,
  },
};

export interface CameraViewPreset {
  id: WritingRoomCameraView;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const CAMERA_PRESETS: Record<WritingRoomCameraView, CameraViewPreset> = {
  room: {
    id: "room",
    position: [0.04, 1.48, 2.38],
    target: [0, 1.02, -0.85],
    fov: 46,
  },
  desk: {
    id: "desk",
    position: [0.02, 1.18, 1.48],
    target: [0.02, 1.0, -0.68],
    fov: 46,
  },
  envelope: {
    id: "envelope",
    position: [0.45, 1.04, 0.44],
    target: [0.42, 0.76, -0.02],
    fov: 35,
  },
  letter: {
    id: "letter",
    position: [-0.14, 1.24, 0.34],
    target: [-0.15, 0.75, 0.02],
    fov: 38,
  },
  design: {
    id: "design",
    position: [0.14, 1.14, 0.98],
    target: [0.1, 0.78, -0.04],
    fov: 40,
  },
};

export interface DraggableDecorationOption {
  id: string;
  kind: "corner" | "flourish" | "botanical" | "border";
  value:
    | LetterCornerIllustration
    | LetterSmallDecoration
    | EnvelopeBotanicalAccent
    | LetterBorderStyle;
  accentHex: string;
}

export const DRAGGABLE_LETTER_DECORATIONS: DraggableDecorationOption[] = [
  {
    id: "corner-roses",
    kind: "corner",
    value: "roses",
    accentHex: "#c96a7e",
  },
  {
    id: "corner-leaves",
    kind: "corner",
    value: "leaves",
    accentHex: "#6f836a",
  },
  {
    id: "corner-stars",
    kind: "corner",
    value: "stars",
    accentHex: "#c8a26b",
  },
  {
    id: "corner-hearts",
    kind: "corner",
    value: "hearts",
    accentHex: "#b8536b",
  },
  {
    id: "flourish-botanical",
    kind: "flourish",
    value: "botanical-sprig",
    accentHex: "#6f836a",
  },
  {
    id: "flourish-gold",
    kind: "flourish",
    value: "gold-flourish",
    accentHex: "#c8a26b",
  },
  {
    id: "flourish-hearts",
    kind: "flourish",
    value: "tiny-hearts",
    accentHex: "#9b3b54",
  },
  {
    id: "border-double",
    kind: "border",
    value: "double-atelier",
    accentHex: "#a8824c",
  },
];

export function resolveWritingRoomEnvironment(
  theme?: Partial<ExperienceTheme> | null
): WritingRoomEnvironment {
  if (
    theme?.roomEnvironment &&
    WRITING_ROOM_ENVIRONMENT_IDS.includes(theme.roomEnvironment)
  ) {
    return theme.roomEnvironment;
  }
  if (theme?.backgroundStyle === "starry-dusk") {
    return "moonlit-garden";
  }
  if (theme?.backgroundStyle === "botanical-mist") {
    return "rainy-afternoon";
  }
  if (theme?.backgroundStyle === "warm-parchment") {
    return "sunset-garden";
  }
  return DEFAULT_WRITING_ROOM_ENVIRONMENT;
}

export function clampDeskObjectTransform(
  input: Partial<DeskObjectTransform> | undefined,
  fallback: DeskObjectTransform
): DeskObjectTransform {
  const x =
    typeof input?.x === "number" && Number.isFinite(input.x)
      ? Math.max(-0.76, Math.min(0.76, input.x))
      : fallback.x;
  const z =
    typeof input?.z === "number" && Number.isFinite(input.z)
      ? Math.max(-0.36, Math.min(0.4, input.z))
      : fallback.z;
  const rotationY =
    typeof input?.rotationY === "number" && Number.isFinite(input.rotationY)
      ? Math.max(-Math.PI, Math.min(Math.PI, input.rotationY))
      : fallback.rotationY;
  return { x, z, rotationY };
}

export function resolveDeskObjectTransforms(
  theme?: Partial<ExperienceTheme> | null
): Record<DeskMovableObjectId, DeskObjectTransform> {
  const overrides = theme?.deskObjects;
  return {
    envelope: clampDeskObjectTransform(
      overrides?.envelope,
      DEFAULT_DESK_OBJECT_TRANSFORMS.envelope
    ),
    pen: clampDeskObjectTransform(
      overrides?.pen,
      DEFAULT_DESK_OBJECT_TRANSFORMS.pen
    ),
    "wax-stamp": clampDeskObjectTransform(
      overrides?.["wax-stamp"],
      DEFAULT_DESK_OBJECT_TRANSFORMS["wax-stamp"]
    ),
    ribbon: clampDeskObjectTransform(
      overrides?.ribbon,
      DEFAULT_DESK_OBJECT_TRANSFORMS.ribbon
    ),
    "postal-stamp": clampDeskObjectTransform(
      overrides?.["postal-stamp"],
      DEFAULT_DESK_OBJECT_TRANSFORMS["postal-stamp"]
    ),
  };
}
