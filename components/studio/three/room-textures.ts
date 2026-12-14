"use client";

import * as THREE from "three";
import {
  ENVELOPE_PALETTES,
  LETTER_PAPER_PALETTES,
  resolveEnvelopeStyle,
  resolveLetterInkColor,
  resolveLetterSheetStyle,
} from "@/lib/experiences/artifact";
import type { ExperienceTheme } from "@/lib/experiences/types";
import type { RoomEnvironmentSpec } from "@/lib/experiences/writing-room";

function resolveCanvasFontFamily(
  typography: ExperienceTheme["typography"] | undefined
): string {
  switch (typography) {
    case "sans":
    case "editorial":
      return "system-ui, -apple-system, 'Segoe UI', sans-serif";
    case "typewriter":
      return "'Courier New', Courier, monospace";
    case "script":
    case "handwritten":
      return "Georgia, 'Brush Script MT', cursive, serif";
    case "literary":
    case "poetic":
    case "serif":
    default:
      return "Georgia, 'Times New Roman', serif";
  }
}

/**
 * Rich polished mahogany / walnut wood albedo texture with organic cathedral
 * grain figure, warm undertones, and subtle medullary rays.
 */
export function createWoodGrainTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 512, 512);
    base.addColorStop(0, "#4e2d20");
    base.addColorStop(0.28, "#5d3727");
    base.addColorStop(0.55, "#49291d");
    base.addColorStop(0.82, "#593424");
    base.addColorStop(1, "#4a2a1e");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle warm heartwood bands
    for (let b = 0; b < 14; b += 1) {
      const yCenter = (b / 14) * 512;
      const bandGrad = ctx.createLinearGradient(0, yCenter - 22, 0, yCenter + 22);
      bandGrad.addColorStop(0, "rgba(62, 32, 22, 0)");
      bandGrad.addColorStop(0.5, b % 2 === 0 ? "rgba(115, 68, 46, 0.16)" : "rgba(38, 18, 12, 0.18)");
      bandGrad.addColorStop(1, "rgba(62, 32, 22, 0)");
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, yCenter - 22, 512, 44);
    }

    // Fine flowing grain fibers & cathedral waves
    for (let i = 0; i < 240; i += 1) {
      const y = (i / 240) * 512;
      const alpha = 0.04 + ((i * 17) % 9) * 0.014;
      ctx.strokeStyle =
        i % 3 === 0
          ? `rgba(26, 12, 8, ${alpha})`
          : i % 3 === 1
            ? `rgba(132, 82, 56, ${alpha * 0.6})`
            : `rgba(46, 23, 15, ${alpha * 0.85})`;
      ctx.lineWidth = 0.8 + (i % 3) * 0.7;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 16; x <= 512; x += 16) {
        const wave =
          Math.sin(x * 0.018 + i * 0.35) * 4.2 +
          Math.cos(x * 0.045 - i * 0.17) * 1.4;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    // Delicate open wood pores for tactile depth
    ctx.fillStyle = "rgba(24, 11, 8, 0.16)";
    for (let i = 0; i < 420; i += 1) {
      const px = (i * 137) % 512;
      const py = (i * 89) % 512;
      const len = 4 + (i % 9);
      ctx.fillRect(px, py, len, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1.5);
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * Linear grayscale roughness map matching wood grain figure so polished
 * mahogany catches nuanced specular highlights rather than uniform plastic gloss.
 */
export function createWoodRoughnessTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "rgb(82, 82, 82)";
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 140; i += 1) {
      const y = (i / 140) * 256;
      const tone = 68 + ((i * 23) % 48);
      ctx.strokeStyle = `rgb(${tone}, ${tone}, ${tone})`;
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 16; x <= 256; x += 16) {
        const wave = Math.sin(x * 0.036 + i * 0.35) * 2.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1.5);
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * Wide-plank aged French oak / walnut floor texture with subtle plank joints.
 */
export function createHardwoodFloorTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#523526";
    ctx.fillRect(0, 0, 512, 512);

    const plankRows = 8;
    const plankH = 512 / plankRows;
    const tones = ["#4c3022", "#583929", "#462b1e", "#5d3e2d", "#513325"];

    for (let row = 0; row < plankRows; row += 1) {
      const y = row * plankH;
      const offset = (row % 2) * 180 + (row % 3) * 64;
      const segs = [0, (offset % 256) + 96, 512];
      for (let s = 0; s < segs.length - 1; s += 1) {
        const x0 = segs[s];
        const x1 = segs[s + 1];
        ctx.fillStyle = tones[(row * 3 + s) % tones.length];
        ctx.fillRect(x0, y, x1 - x0, plankH);

        // Subtle longitudinal wood streaks per plank
        for (let g = 0; g < 10; g += 1) {
          const gy = y + 4 + (g / 10) * (plankH - 8);
          ctx.strokeStyle =
            g % 2 === 0 ? "rgba(25, 13, 8, 0.14)" : "rgba(130, 88, 62, 0.08)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x0, gy);
          ctx.lineTo(x1, gy + Math.sin(row + g) * 2);
          ctx.stroke();
        }
      }

      // Plank horizontal bevel seam
      ctx.fillStyle = "rgba(22, 12, 8, 0.55)";
      ctx.fillRect(0, y, 512, 2);
      ctx.fillStyle = "rgba(128, 92, 68, 0.12)";
      ctx.fillRect(0, y + 2, 512, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 4);
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * Vintage muted ivory, blush, and sage French Aubusson area rug beneath the desk.
 */
export function createWovenRugTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#dfd2c0";
    ctx.fillRect(0, 0, 512, 512);

    // Outer frame border
    ctx.strokeStyle = "#b5967a";
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, 464, 464);

    ctx.strokeStyle = "#8d5863";
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 42, 428, 428);

    ctx.strokeStyle = "#98a088";
    ctx.lineWidth = 3;
    ctx.strokeRect(58, 58, 396, 396);

    // Soft center medallion motif
    const medGrad = ctx.createRadialGradient(256, 256, 16, 256, 256, 155);
    medGrad.addColorStop(0, "rgba(166, 114, 122, 0.28)");
    medGrad.addColorStop(0.55, "rgba(181, 150, 122, 0.16)");
    medGrad.addColorStop(1, "rgba(223, 210, 192, 0)");
    ctx.fillStyle = medGrad;
    ctx.beginPath();
    ctx.arc(256, 256, 155, 0, Math.PI * 2);
    ctx.fill();

    // Subtle woven textile crosshatch
    ctx.fillStyle = "rgba(85, 65, 52, 0.05)";
    for (let y = 0; y < 512; y += 4) {
      ctx.fillRect(0, y, 512, 1);
    }
    for (let x = 0; x < 512; x += 4) {
      ctx.fillRect(x, 0, 1, 512);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * Pleated warm silk/linen lampshade texture with soft vertical rib shading.
 */
export function createPleatedShadeTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#f4e9d6";
    ctx.fillRect(0, 0, 512, 256);

    const pleats = 36;
    const step = 512 / pleats;
    for (let i = 0; i < pleats; i += 1) {
      const x = i * step;
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, "rgba(176, 146, 112, 0.24)");
      g.addColorStop(0.35, "rgba(255, 250, 240, 0.34)");
      g.addColorStop(0.75, "rgba(232, 214, 188, 0.15)");
      g.addColorStop(1, "rgba(176, 146, 112, 0.26)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, step + 1, 256);
    }

    // Subtle horizontal linen weave slubs
    ctx.fillStyle = "rgba(160, 134, 106, 0.06)";
    for (let y = 0; y < 256; y += 3) {
      ctx.fillRect(0, y, 512, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * Soft woven curtain linen texture.
 */
export function createCurtainLinenTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, "#ede2d4");
    grad.addColorStop(0.5, "#f7efe4");
    grad.addColorStop(1, "#e9dccb");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = "rgba(138, 116, 94, 0.06)";
    for (let y = 0; y < 256; y += 3) {
      ctx.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 4) {
      ctx.fillRect(x, 0, 1, 256);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 4);
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * Champagne-gold engraved fountain pen nib detail (slit, breather hole, scrollwork).
 */
export function createGoldNibDetailTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "#b89056");
    g.addColorStop(0.35, "#ecd19a");
    g.addColorStop(0.5, "#f7e3b6");
    g.addColorStop(0.65, "#ecd19a");
    g.addColorStop(1, "#b89056");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);

    // Center ink slit
    ctx.strokeStyle = "#3a2818";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(64, 18);
    ctx.lineTo(64, 152);
    ctx.stroke();

    // Breather hole
    ctx.fillStyle = "#2b1c12";
    ctx.beginPath();
    ctx.arc(64, 154, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle filigree engraving
    ctx.strokeStyle = "rgba(116, 82, 38, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(32, 200);
    ctx.quadraticCurveTo(44, 165, 58, 170);
    ctx.moveTo(96, 200);
    ctx.quadraticCurveTo(84, 165, 70, 170);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

export function createLinenBlotterTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#e6dbcd";
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = "rgba(130, 108, 86, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255, 250, 244, 0.2)";
    for (let y = 0; y < 320; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Refined perimeter blind-debossed & stitched border
    ctx.strokeStyle = "rgba(148, 120, 92, 0.34)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(14, 14, 484, 292);
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(182, 148, 106, 0.24)";
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, 472, 280);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(25, 16, 18, 0.48)");
    grad.addColorStop(0.55, "rgba(25, 16, 18, 0.19)");
    grad.addColorStop(1, "rgba(25, 16, 18, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSkyBackdropTexture(
  env: RoomEnvironmentSpec
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, env.skyTop);
    sky.addColorStop(0.62, env.skyHorizon);
    sky.addColorStop(1, env.skyGlow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 512);

    const glow = ctx.createRadialGradient(256, 260, 12, 256, 260, 210);
    glow.addColorStop(
      0,
      env.isNight ? "rgba(220,235,255,0.45)" : "rgba(255,248,225,0.65)"
    );
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);

    if (env.isNight) {
      ctx.fillStyle = "rgba(255, 250, 236, 0.78)";
      for (let i = 0; i < 55; i += 1) {
        const sx = ((i * 97) % 480) + 16;
        const sy = ((i * 53) % 240) + 18;
        const r = i % 5 === 0 ? 1.8 : 1.05;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f4f7ff";
      ctx.beginPath();
      ctx.arc(365, 118, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function paintLetterSheetCanvas(
  canvas: HTMLCanvasElement,
  params: {
    theme: ExperienceTheme;
    salutation: string;
    body: string;
    closing: string;
    sender: string;
    occasionLabel: string;
  }
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const sheet = resolveLetterSheetStyle(params.theme);
  const palette =
    LETTER_PAPER_PALETTES[sheet.paperColor] ?? LETTER_PAPER_PALETTES.ivory;
  const inkColor = resolveLetterInkColor(sheet.textColor, palette);

  // Paper base
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  // Paper grain / ruled lines
  if (sheet.texture === "ruled-stationery") {
    ctx.strokeStyle = palette.isDark
      ? "rgba(222, 196, 154, 0.14)"
      : "rgba(180, 146, 118, 0.2)";
    ctx.lineWidth = 1;
    for (let y = 135; y < h - 75; y += 30) {
      ctx.beginPath();
      ctx.moveTo(46, y);
      ctx.lineTo(w - 46, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = palette.isDark
      ? "rgba(255,255,255,0.025)"
      : "rgba(155, 128, 102, 0.035)";
    for (let i = 0; i < 140; i += 1) {
      const px = (i * 79) % w;
      const py = (i * 113) % h;
      ctx.fillRect(px, py, 2, 2);
    }
  }

  // Border decoration
  if (sheet.borderStyle !== "none") {
    ctx.save();
    ctx.strokeStyle = palette.accentGold;
    ctx.globalAlpha = sheet.borderStyle === "double-atelier" ? 0.55 : 0.36;
    ctx.lineWidth = 2;
    if (sheet.borderStyle === "botanical-rule") {
      ctx.setLineDash([7, 5]);
    }
    ctx.strokeRect(20, 20, w - 40, h - 40);
    if (sheet.borderStyle === "double-atelier") {
      ctx.globalAlpha = 0.28;
      ctx.strokeRect(30, 30, w - 60, h - 60);
    }
    ctx.restore();
  }

  // Corner illustration hint
  if (sheet.cornerIllustration !== "none") {
    ctx.save();
    const cornerHex =
      sheet.cornerIllustration === "leaves"
        ? "#6f836a"
        : sheet.cornerIllustration === "stars"
          ? palette.accentGold
          : "#cf7286";
    ctx.fillStyle = cornerHex;
    ctx.strokeStyle = cornerHex;
    ctx.globalAlpha = 0.42;

    if (sheet.cornerIllustration === "roses") {
      ctx.beginPath();
      ctx.arc(w - 46, 46, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(46, h - 46, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (sheet.cornerIllustration === "leaves") {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w - 30, 28);
      ctx.quadraticCurveTo(w - 58, 44, w - 74, 72);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(w - 52, 42, 10, 4.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (sheet.cornerIllustration === "stars") {
      ctx.beginPath();
      ctx.arc(w - 46, 46, 5, 0, Math.PI * 2);
      ctx.arc(w - 64, 58, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (sheet.cornerIllustration === "hearts") {
      ctx.font = "22px Georgia, serif";
      ctx.fillText("♡", w - 58, 56);
    }
    ctx.restore();
  }

  // Margin + Alignment setup
  const padX =
    sheet.marginSize === "cozy"
      ? 44
      : sheet.marginSize === "generous"
        ? 72
        : 58;
  const maxTextW = w - padX * 2;
  const isCentered = sheet.textAlign === "center";
  const anchorX = isCentered ? w / 2 : padX;
  const fontFamily = resolveCanvasFontFamily(params.theme.typography);

  ctx.textAlign = isCentered ? "center" : "left";

  // Small top flourish
  if (sheet.smallDecoration !== "none") {
    ctx.save();
    ctx.fillStyle = palette.accentGold;
    ctx.font = `14px ${fontFamily}`;
    ctx.fillText(
      sheet.smallDecoration === "tiny-hearts" ? "♡  ·  ♡" : "✦  ·  ✦",
      isCentered ? w / 2 : padX + 20,
      62
    );
    ctx.restore();
  }

  // Occasion kicker
  ctx.fillStyle = palette.muted;
  ctx.font = `600 13px system-ui, sans-serif`;
  ctx.fillText(params.occasionLabel.toUpperCase(), anchorX, 88);

  // Salutation
  ctx.fillStyle = palette.heading;
  ctx.font = `italic 600 24px ${fontFamily}`;
  ctx.fillText(params.salutation || "Dear friend,", anchorX, 128, maxTextW);

  // Body lines wrapped cleanly
  const fontSizePx =
    sheet.fontSize === "sm" ? 16 : sheet.fontSize === "lg" ? 21 : 18;
  const lineHeight =
    sheet.lineSpacing === "compact"
      ? fontSizePx * 1.45
      : sheet.lineSpacing === "airy"
        ? fontSizePx * 1.9
        : fontSizePx * 1.65;
  const weightToken =
    sheet.fontWeight === "semibold"
      ? "600"
      : sheet.fontWeight === "medium"
        ? "500"
        : "400";

  ctx.fillStyle = inkColor;
  ctx.font = `${weightToken} ${fontSizePx}px ${fontFamily}`;

  const rawText = (params.body || "Write your heartfelt words here...").trim();
  const paragraphs = rawText.split(/\n+/).slice(0, 8);
  let cursorY = 172;
  const maxCursorY = h - 125;

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let line = "";
    for (let i = 0; i < words.length; i += 1) {
      const candidate = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(candidate).width > maxTextW && line) {
        ctx.fillText(line, anchorX, cursorY);
        cursorY += lineHeight;
        line = words[i];
        if (cursorY > maxCursorY) break;
      } else {
        line = candidate;
      }
    }
    if (line && cursorY <= maxCursorY) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += lineHeight * 1.35;
    }
    if (cursorY > maxCursorY) break;
  }

  // Closing & Signature
  const sigX =
    sheet.signatureAlign === "right"
      ? w - padX
      : sheet.signatureAlign === "center"
        ? w / 2
        : padX;
  ctx.textAlign = sheet.signatureAlign;
  ctx.fillStyle = palette.muted;
  ctx.font = `italic 17px ${fontFamily}`;
  ctx.fillText(params.closing || "With warmth,", sigX, h - 86, maxTextW);

  ctx.fillStyle = palette.heading;
  ctx.font = `600 22px ${fontFamily}`;
  ctx.fillText(params.sender || "Always yours", sigX, h - 54, maxTextW);
}

export function paintEnvelopeCanvas(
  canvas: HTMLCanvasElement,
  params: {
    theme: ExperienceTheme;
    recipientLabel: string;
    senderLabel: string;
    occasionLabel: string;
    side: "front" | "back";
  }
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const env = resolveEnvelopeStyle(params.theme);
  const palette = ENVELOPE_PALETTES[env.bodyColor] ?? ENVELOPE_PALETTES.ivory;

  ctx.fillStyle = palette.swatch;
  ctx.fillRect(0, 0, w, h);

  // Subtle paper weave
  ctx.strokeStyle = palette.isDark
    ? "rgba(255, 255, 255, 0.03)"
    : "rgba(130, 108, 86, 0.05)";
  ctx.lineWidth = 1;
  if (env.texture === "linen-cotton" || env.texture === "deckled-paper") {
    for (let y = 0; y < h; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  // Border frame
  if (env.borderStyle !== "none") {
    ctx.save();
    ctx.strokeStyle = palette.goldAccent;
    ctx.globalAlpha = env.borderStyle === "double-filigree" ? 0.62 : 0.4;
    ctx.lineWidth = 2;
    if (env.borderStyle === "pressed-frame") {
      ctx.setLineDash([8, 6]);
    }
    ctx.strokeRect(18, 18, w - 36, h - 36);
    if (env.borderStyle === "double-filigree") {
      ctx.strokeRect(28, 28, w - 56, h - 56);
    }
    ctx.restore();
  }

  // Subtle botanical illustration
  if (env.botanicalAccent !== "none") {
    ctx.save();
    ctx.globalAlpha = 0.35;
    if (env.botanicalAccent === "watercolor-roses") {
      ctx.fillStyle = "#cf7286";
      ctx.beginPath();
      ctx.arc(64, h - 62, 18, 0, Math.PI * 2);
      ctx.arc(w - 64, h - 62, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7e9678";
      ctx.beginPath();
      ctx.ellipse(92, h - 52, 14, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (env.botanicalAccent === "pressed-leaves") {
      ctx.fillStyle = "#6f836a";
      ctx.beginPath();
      ctx.ellipse(66, h - 56, 18, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(w - 66, h - 56, 18, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = palette.goldAccent;
      ctx.beginPath();
      ctx.arc(60, h - 56, 5, 0, Math.PI * 2);
      ctx.arc(w - 60, h - 56, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (params.side === "front") {
    ctx.textAlign = "center";
    ctx.fillStyle = palette.goldAccent;
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText(params.occasionLabel.toUpperCase(), w / 2, h * 0.36);

    ctx.fillStyle = palette.ink;
    ctx.font = "italic 600 32px Georgia, serif";
    ctx.fillText(params.recipientLabel || "Dear friend,", w / 2, h * 0.54, w - 90);

    ctx.fillStyle = palette.muted;
    ctx.font = "17px Georgia, serif";
    ctx.fillText(
      `From ${params.senderLabel || "Always yours"}`,
      w / 2,
      h * 0.72,
      w - 90
    );
  } else {
    ctx.save();
    ctx.strokeStyle = palette.pocketBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.5, h * 0.48);
    ctx.lineTo(w, h);
    ctx.stroke();
    ctx.restore();
  }
}
