import type Phaser from "phaser";
import { BOOSTER_SPECS, BOOSTER_TYPES, getCubeProperties, getCubeTextureKey } from "./config";
import type { SkinId } from "./types";
import { formatCubeValue } from "../utils/format";

function adjustColor(hexColor: string, factor: number): string {
  let hex = hexColor.replace("#", "");
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = Math.max(0, Math.min(255, Math.floor(parseInt(hex.substring(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.floor(parseInt(hex.substring(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.floor(parseInt(hex.substring(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function ensureCubeTexture(scene: Phaser.Scene, val: number, skin: SkinId): string {
  const key = getCubeTextureKey(skin, val);
  if (scene.textures.exists(key)) {
    return key;
  }

  const { size, colors } = getCubeProperties(val, skin);
  const pad = 8; // Extra bottom/side room for soft drop shadow
  const canvasW = size + pad;
  const canvasH = size + pad;
  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d")!;

  const cx = canvasW / 2;
  const cy = canvasH / 2 - 2;
  const r = size * 0.45;

  // Soft isometric ground drop shadow
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.92, r * 0.82, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const vCenter = { x: cx, y: cy + r * 0.1 };
  const vTop = { x: cx, y: cy - r * 0.9 };
  const vBottom = { x: cx, y: cy + r * 1.0 };
  const vLeftTop = { x: cx - r * 0.866, y: cy - r * 0.4 };
  const vRightTop = { x: cx + r * 0.866, y: cy - r * 0.4 };
  const vLeftBottom = { x: cx - r * 0.866, y: cy + r * 0.5 };
  const vRightBottom = { x: cx + r * 0.866, y: cy + r * 0.5 };

  const topColor = adjustColor(colors.bg, 1.18);
  const leftColor = adjustColor(colors.bg, 0.92);
  const rightColor = adjustColor(colors.bg, 0.68);

  ctx.strokeStyle = "rgba(0, 0, 0, 0.32)";
  ctx.lineWidth = 1.1;

  // Top Face
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vTop.x, vTop.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left Face
  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vLeftBottom.x, vLeftBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right Face
  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.lineTo(vRightBottom.x, vRightBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glossy Top Highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y - 1);
  ctx.lineTo(vLeftTop.x + 1, vLeftTop.y + 1);
  ctx.lineTo(vTop.x, vTop.y + 1);
  ctx.lineTo(vRightTop.x - 1, vRightTop.y + 1);
  ctx.closePath();
  ctx.stroke();

  // Value label on Top Face with crisp outline
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const formattedText = formatCubeValue(val);
  const textLen = formattedText.length;
  const textX = cx;
  const textY = cy - r * 0.36;
  const fontSize = Math.round(size * (textLen > 3 ? 0.22 : textLen === 3 ? 0.25 : 0.29));
  ctx.font = `900 ${fontSize}px "Outfit", "Inter", sans-serif`;

  const isLightText = colors.text.toLowerCase() === "#ffffff" || colors.text.toLowerCase() === "#f8fafc";
  ctx.strokeStyle = isLightText ? "rgba(0, 0, 0, 0.65)" : "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = Math.max(2, fontSize * 0.14);
  ctx.lineJoin = "round";
  ctx.strokeText(formattedText, textX, textY);

  ctx.fillStyle = colors.text;
  ctx.fillText(formattedText, textX, textY);

  scene.textures.addCanvas(key, canvas);
  return key;
}

export function generateInitialCubeTextures(scene: Phaser.Scene, skin: SkinId): void {
  const values = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768];
  values.forEach((val) => ensureCubeTexture(scene, val, skin));
}

export function generateObstacleTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists("blocker")) {
    scene.textures.remove("blocker");
  }

  const size = 84;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const cx = size / 2;
  const cy = size / 2 - 2;
  const r = size * 0.44;

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.94, r * 0.85, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  const vCenter = { x: cx, y: cy + r * 0.1 };
  const vTop = { x: cx, y: cy - r * 0.9 };
  const vBottom = { x: cx, y: cy + r * 1.0 };
  const vLeftTop = { x: cx - r * 0.866, y: cy - r * 0.4 };
  const vRightTop = { x: cx + r * 0.866, y: cy - r * 0.4 };
  const vLeftBottom = { x: cx - r * 0.866, y: cy + r * 0.5 };
  const vRightBottom = { x: cx + r * 0.866, y: cy + r * 0.5 };

  ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
  ctx.lineWidth = 1.5;

  // Top Face
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vTop.x, vTop.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top bevel rim
  ctx.strokeStyle = "rgba(226, 232, 240, 0.3)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(vLeftTop.x + 2, vLeftTop.y + 1);
  ctx.lineTo(vTop.x, vTop.y + 2);
  ctx.lineTo(vRightTop.x - 2, vRightTop.y + 1);
  ctx.stroke();

  // Left Face
  ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vLeftBottom.x, vLeftBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right Face
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.lineTo(vRightBottom.x, vRightBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  scene.textures.addCanvas("blocker", canvas);
}

export function generateBoosterTextures(scene: Phaser.Scene): void {
  BOOSTER_TYPES.forEach((type) => {
    const spec = BOOSTER_SPECS[type];
    if (scene.textures.exists(spec.key)) {
      scene.textures.remove(spec.key);
    }

    const size = 56;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 4;

    // Subtle ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + radius * 0.85, radius * 0.72, radius * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark center -> vivid colored ring so white label has maximum contrast
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    grad.addColorStop(0, "#0b0d1c");
    grad.addColorStop(0.55, spec.centerColor);
    grad.addColorStop(0.88, spec.rimColor);
    grad.addColorStop(1, "#09090b");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp luminous outer border
    ctx.strokeStyle = spec.rimColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Subtle specular arc at top edge (away from center text)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();

    // High-contrast outlined label
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 18px "Outfit", "Inter", sans-serif';
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
    ctx.lineWidth = 4;
    ctx.strokeText(spec.label, cx, cy + 1);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(spec.label, cx, cy + 1);

    scene.textures.addCanvas(spec.key, canvas);
  });
}
