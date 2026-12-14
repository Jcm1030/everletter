import * as THREE from "three";
import {
  getFrameStyleMeta,
  getIllustratedPresetMeta,
  type AppreciationPublicPortrait,
} from "@/lib/support/appreciation-types";

export function createGardenSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, "#e9edf2");
    sky.addColorStop(0.28, "#f8eae5");
    sky.addColorStop(0.62, "#fcf4ea");
    sky.addColorStop(0.84, "#f4e9dc");
    sky.addColorStop(1, "#e7ede2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Warm sun glow near upper-right pergola horizon
    const sunGlow = ctx.createRadialGradient(740, 190, 12, 740, 190, 310);
    sunGlow.addColorStop(0, "rgba(255, 248, 224, 0.92)");
    sunGlow.addColorStop(0.32, "rgba(250, 222, 184, 0.45)");
    sunGlow.addColorStop(1, "rgba(250, 222, 184, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft blush morning cloud wisps
    ctx.fillStyle = "rgba(255, 250, 246, 0.42)";
    for (let i = 0; i < 6; i += 1) {
      const cx = 130 + i * 165;
      const cy = 115 + (i % 2) * 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 96, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGardenStoneTexture(baseHex = "#f5ede2"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 650; i += 1) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const r = 1 + (i % 3);
      ctx.fillStyle =
        i % 3 === 0
          ? "rgba(200, 162, 107, 0.08)"
          : "rgba(94, 75, 81, 0.045)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(200, 162, 107, 0.14)";
    ctx.lineWidth = 1;
    for (let y = 32; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function createGardenLawnTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "#7c9175");
    grad.addColorStop(0.5, "#879c80");
    grad.addColorStop(1, "#72876b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 900; i += 1) {
      const x = (i * 59) % 256;
      const y = (i * 107) % 256;
      ctx.fillStyle =
        i % 4 === 0
          ? "rgba(238, 243, 236, 0.09)"
          : "rgba(62, 82, 57, 0.09)";
      ctx.fillRect(x, y, 2, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function createWallPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#fcf8f3";
    ctx.fillRect(0, 0, 512, 140);

    ctx.strokeStyle = "#c8a26b";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 120);

    ctx.strokeStyle = "rgba(200, 162, 107, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, 476, 104);

    ctx.fillStyle = "#9b3b54";
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("EVERLETTER", 256, 52);

    ctx.fillStyle = "#2d1f24";
    ctx.font = 'italic 600 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText("Garden of Appreciation", 256, 94);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawFlowerEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColor: string,
  centerColor: string
) {
  ctx.save();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI * 2) / 6;
    const px = cx + Math.cos(angle) * (radius * 0.48);
    const py = cy + Math.sin(angle) * (radius * 0.48);
    ctx.fillStyle = petalColor;
    ctx.beginPath();
    ctx.ellipse(px, py, radius * 0.4, radius * 0.28, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeartEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string
) {
  ctx.save();
  ctx.translate(cx, cy - size * 0.1);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.38);
  ctx.bezierCurveTo(-size * 0.65, -size * 0.05, -size * 0.55, -size * 0.58, 0, -size * 0.22);
  ctx.bezierCurveTo(size * 0.55, -size * 0.58, size * 0.65, -size * 0.05, 0, size * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStarEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  fill: string
) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerRadius : outerRadius * 0.38;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawIllustratedPortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  presetId: string | null
) {
  const preset = getIllustratedPresetMeta(presetId);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = preset.bgHex;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Soft floral halo arc
  ctx.fillStyle = preset.petalHex;
  ctx.beginPath();
  ctx.arc(cx, cy - radius * 0.05, radius * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // Gentle botanical shoulders silhouette
  ctx.fillStyle = preset.accentHex;
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.76, radius * 0.64, radius * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft ivory head silhouette
  ctx.fillStyle = "#fcf8f3";
  ctx.beginPath();
  ctx.arc(cx, cy - radius * 0.1, radius * 0.33, 0, Math.PI * 2);
  ctx.fill();

  // Decorative mini flower crown accent
  drawFlowerEmblem(
    ctx,
    cx + radius * 0.24,
    cy - radius * 0.34,
    radius * 0.22,
    preset.accentHex,
    "#dec49a"
  );
  ctx.restore();
}

export function paintPortraitCanvas(
  canvas: HTMLCanvasElement,
  portrait: AppreciationPublicPortrait,
  loadedPhoto?: HTMLImageElement | null
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const frame = getFrameStyleMeta(portrait.frameStyle);

  // Warm parchment matte background
  ctx.fillStyle = frame.backdropHex;
  ctx.fillRect(0, 0, w, h);

  // Delicate inner border
  ctx.strokeStyle = frame.innerTrimHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  const cx = w / 2;
  const cy = h * 0.43;
  const radius = w * 0.28;

  // Soft gold medallion halo behind avatar
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = frame.frameHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  if (
    !portrait.isAnonymous &&
    portrait.avatarType === "uploaded" &&
    loadedPhoto &&
    loadedPhoto.complete &&
    loadedPhoto.naturalWidth > 0
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    const scale = Math.max(
      (radius * 2) / loadedPhoto.naturalWidth,
      (radius * 2) / loadedPhoto.naturalHeight
    );
    const drawW = loadedPhoto.naturalWidth * scale;
    const drawH = loadedPhoto.naturalHeight * scale;
    ctx.drawImage(loadedPhoto, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    ctx.restore();
  } else if (portrait.isAnonymous || portrait.avatarType === "anonymous") {
    ctx.fillStyle = "#f4ece3";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    drawFlowerEmblem(ctx, cx, cy, radius * 0.72, "#dec49a", "#9b3b54");
  } else if (portrait.avatarType === "illustrated") {
    drawIllustratedPortrait(ctx, cx, cy, radius, portrait.avatarPreset);
  } else {
    ctx.fillStyle = "#fdf7f2";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    if (portrait.avatarSymbol === "heart") {
      drawHeartEmblem(ctx, cx, cy, radius * 0.95, "#9b3b54");
    } else if (portrait.avatarSymbol === "star") {
      drawStarEmblem(ctx, cx, cy, radius * 0.65, "#c8a26b");
    } else if (portrait.avatarSymbol === "monogram") {
      ctx.fillStyle = "#9b3b54";
      ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const initials =
        portrait.monogramText ||
        portrait.displayName.trim().slice(0, 2).toUpperCase() ||
        "E";
      ctx.fillText(initials, cx, cy + 3);
    } else {
      drawFlowerEmblem(ctx, cx, cy, radius * 0.75, "#efc8cf", "#c8a26b");
    }
  }

  // Nameplate ribbon at base of portrait
  ctx.fillStyle = "#2d1f24";
  ctx.font = '600 25px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const label =
    portrait.displayName.length > 22
      ? `${portrait.displayName.slice(0, 21)}…`
      : portrait.displayName;
  ctx.fillText(label, cx, h * 0.855);

  ctx.fillStyle = "#856f76";
  ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    portrait.isAnonymous ? "Private Bloom" : "Verified Supporter",
    cx,
    h * 0.925
  );
}
