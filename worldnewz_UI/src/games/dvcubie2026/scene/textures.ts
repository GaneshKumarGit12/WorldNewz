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
  const pad = 8;
  const canvasW = size + pad;
  const canvasH = size + pad;
  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d")!;

  const cx = canvasW / 2;
  const cy = canvasH / 2 - 2;
  const r = size * 0.45;

  // Soft isometric ground shadow
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.92, r * 0.84, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const vCenter = { x: cx, y: cy + r * 0.1 };
  const vTop = { x: cx, y: cy - r * 0.9 };
  const vBottom = { x: cx, y: cy + r * 1.0 };
  const vLeftTop = { x: cx - r * 0.866, y: cy - r * 0.4 };
  const vRightTop = { x: cx + r * 0.866, y: cy - r * 0.4 };
  const vLeftBottom = { x: cx - r * 0.866, y: cy + r * 0.5 };
  const vRightBottom = { x: cx + r * 0.866, y: cy + r * 0.5 };

  // Directional satin 3D face gradients for polished modern finish
  const topGrad = ctx.createLinearGradient(vTop.x, vTop.y, vCenter.x, vCenter.y);
  topGrad.addColorStop(0, adjustColor(colors.bg, 1.28));
  topGrad.addColorStop(1, adjustColor(colors.bg, 1.06));

  const leftGrad = ctx.createLinearGradient(vLeftTop.x, vLeftTop.y, vBottom.x, vBottom.y);
  leftGrad.addColorStop(0, adjustColor(colors.bg, 0.96));
  leftGrad.addColorStop(1, adjustColor(colors.bg, 0.78));

  const rightGrad = ctx.createLinearGradient(vRightTop.x, vRightTop.y, vBottom.x, vBottom.y);
  rightGrad.addColorStop(0, adjustColor(colors.bg, 0.74));
  rightGrad.addColorStop(1, adjustColor(colors.bg, 0.56));

  ctx.strokeStyle = "rgba(0, 0, 0, 0.34)";
  ctx.lineWidth = 1.1;

  // Top Face
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vTop.x, vTop.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left Face
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vLeftBottom.x, vLeftBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right Face
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.lineTo(vRightBottom.x, vRightBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle festive side-face trim (strictly on lower side faces so top number remains 100% crisp)
  if (skin === "santa") {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo((vLeftTop.x + vCenter.x) / 2, (vLeftTop.y + vCenter.y) / 2);
    ctx.lineTo((vLeftBottom.x + vBottom.x) / 2, (vLeftBottom.y + vBottom.y) / 2);
    ctx.stroke();
    ctx.restore();
  } else if (skin === "ny2027" || skin === "gold") {
    ctx.save();
    ctx.strokeStyle = "rgba(254, 240, 138, 0.65)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(vLeftTop.x + 1, vLeftTop.y + 1);
    ctx.lineTo(vCenter.x, vCenter.y - 1);
    ctx.lineTo(vRightTop.x - 1, vRightTop.y + 1);
    ctx.stroke();
    ctx.restore();
  } else if (skin === "frost" || skin === "aurora") {
    ctx.save();
    ctx.strokeStyle = "rgba(224, 242, 254, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(vLeftTop.x + 1, vLeftTop.y + 1);
    ctx.lineTo(vTop.x, vTop.y + 1);
    ctx.lineTo(vRightTop.x - 1, vRightTop.y + 1);
    ctx.stroke();
    ctx.restore();
  }

  // Glossy Top Rim Highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y - 1);
  ctx.lineTo(vLeftTop.x + 1, vLeftTop.y + 1);
  ctx.lineTo(vTop.x, vTop.y + 1);
  ctx.lineTo(vRightTop.x - 1, vRightTop.y + 1);
  ctx.closePath();
  ctx.stroke();

  // Razor-sharp value label on Top Face
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const formattedText = formatCubeValue(val);
  const textLen = formattedText.length;
  const textX = cx;
  const textY = cy - r * 0.36;
  const fontSize = Math.round(size * (textLen > 3 ? 0.22 : textLen === 3 ? 0.25 : 0.3));
  ctx.font = `900 ${fontSize}px "Outfit", "Inter", sans-serif`;

  const lowerText = colors.text.toLowerCase();
  const isLightText =
    lowerText === "#ffffff" ||
    lowerText === "#f8fafc" ||
    lowerText === "#fef08a" ||
    lowerText === "#e0f2fe" ||
    lowerText === "#6ee7b7" ||
    lowerText === "#fde047";

  ctx.strokeStyle = isLightText ? "rgba(0, 0, 0, 0.72)" : "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = Math.max(2.2, fontSize * 0.15);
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

export function generateObstacleTextures(scene: Phaser.Scene, capColor = "#94a3b8"): void {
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

  // Top Face (subtle seasonal tint gradient)
  const topGrad = ctx.createLinearGradient(vTop.x, vTop.y, vCenter.x, vCenter.y);
  topGrad.addColorStop(0, capColor);
  topGrad.addColorStop(1, "#64748b");
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vTop.x, vTop.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top bevel rim
  ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
  ctx.lineWidth = 1.5;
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

    ctx.strokeStyle = spec.rimColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();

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
