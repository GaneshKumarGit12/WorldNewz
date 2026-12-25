import { GAME_THEMES, type GameThemeId } from "../themes";
import { formatCompletionTime, formatCubeValue } from "./format";

export interface ShareCardData {
  playerName: string;
  score: number;
  highScore: number;
  completionTimeMs: number | null;
  achievementsUnlocked: number;
  achievementsTotal: number;
  themeId: GameThemeId;
  isChampion?: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawIsometricMiniCube(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  label: string,
  labelCol: string
): void {
  const vCenter = { x: cx, y: cy + r * 0.1 };
  const vTop = { x: cx, y: cy - r * 0.9 };
  const vBottom = { x: cx, y: cy + r * 1.0 };
  const vLeftTop = { x: cx - r * 0.866, y: cy - r * 0.4 };
  const vRightTop = { x: cx + r * 0.866, y: cy - r * 0.4 };
  const vLeftBottom = { x: cx - r * 0.866, y: cy + r * 0.5 };
  const vRightBottom = { x: cx + r * 0.866, y: cy + r * 0.5 };

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 1.02, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vTop.x, vTop.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.closePath();
  ctx.fill();

  // Left
  ctx.fillStyle = leftCol;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vLeftTop.x, vLeftTop.y);
  ctx.lineTo(vLeftBottom.x, vLeftBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();

  // Right
  ctx.fillStyle = rightCol;
  ctx.beginPath();
  ctx.moveTo(vCenter.x, vCenter.y);
  ctx.lineTo(vRightTop.x, vRightTop.y);
  ctx.lineTo(vRightBottom.x, vRightBottom.y);
  ctx.lineTo(vBottom.x, vBottom.y);
  ctx.closePath();
  ctx.fill();

  // Label
  ctx.fillStyle = labelCol;
  ctx.font = `900 ${Math.round(r * 0.56)}px "Outfit", "Inter", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, cy - r * 0.38);
}

export function renderScoreCardCanvas(data: ShareCardData): HTMLCanvasElement {
  const w = 1200;
  const h = 630;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const theme = GAME_THEMES[data.themeId];
  const isChamp = Boolean(data.isChampion || data.score >= 500_000_000 || data.highScore >= 500_000_000);

  // Rich festive backdrop gradient
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, theme.pageBg);
  bgGrad.addColorStop(0.5, theme.shellBg);
  bgGrad.addColorStop(1, theme.arenaBgHex);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient grid
  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Festive radial glows
  const glow1 = ctx.createRadialGradient(220, 120, 20, 220, 120, 380);
  glow1.addColorStop(0, data.themeId === "christmas" ? "rgba(239,68,68,0.32)" : "rgba(251,191,36,0.3)");
  glow1.addColorStop(1, "transparent");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  const glow2 = ctx.createRadialGradient(980, 500, 20, 980, 500, 400);
  glow2.addColorStop(0, data.themeId === "christmas" ? "rgba(16,185,129,0.28)" : "rgba(168,85,247,0.3)");
  glow2.addColorStop(1, "transparent");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  // Festive decorative snowflakes / gold sparkles
  const dots = [
    [95, 90, 4], [180, 520, 5], [320, 80, 3], [540, 560, 4], [740, 78, 5],
    [920, 120, 4], [1080, 95, 6], [1115, 260, 4], [1060, 520, 5], [840, 545, 3],
    [130, 340, 3], [660, 110, 3], [430, 540, 4], [980, 310, 3],
  ];
  dots.forEach(([x, y, r], i) => {
    ctx.fillStyle =
      data.themeId === "christmas"
        ? i % 3 === 0
          ? "rgba(254, 240, 138, 0.7)"
          : "rgba(224, 242, 254, 0.65)"
        : i % 2 === 0
          ? "rgba(253, 224, 71, 0.72)"
          : "rgba(192, 132, 252, 0.65)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Outer card frame
  drawRoundedRect(ctx, 44, 40, w - 88, h - 80, 28);
  ctx.fillStyle = "rgba(11, 13, 28, 0.72)";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = theme.borderGlow;
  ctx.stroke();

  // Holiday Greeting Ribbon
  drawRoundedRect(ctx, 290, 68, 620, 44, 22);
  const ribbonGrad = ctx.createLinearGradient(290, 68, 910, 112);
  ribbonGrad.addColorStop(0, "rgba(239, 68, 68, 0.28)");
  ribbonGrad.addColorStop(0.5, "rgba(251, 191, 36, 0.28)");
  ribbonGrad.addColorStop(1, "rgba(16, 185, 129, 0.28)");
  ctx.fillStyle = ribbonGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
  ctx.stroke();

  ctx.fillStyle = "#FEF3C7";
  ctx.font = '800 20px "Outfit", "Inter", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🎄 MERRY CHRISTMAS & HAPPY NEW YEAR 2027 🎆", w / 2, 91);

  // Left: Decorative 3D Isometric Cubes Cluster
  drawIsometricMiniCube(ctx, 185, 255, 50, "#EF4444", "#B91C1C", "#7F1D1D", "2", "#FFFFFF");
  drawIsometricMiniCube(ctx, 255, 225, 62, "#FDE047", "#F59E0B", "#B45309", "2027", "#422006");
  drawIsometricMiniCube(ctx, 195, 340, 48, "#34D399", "#10B981", "#047857", "4", "#FFFFFF");

  // Right/Center Header: Brand Wordmark + Player Name
  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '900 54px "Outfit", "Inter", sans-serif';
  ctx.fillText("DVCUBIE", 365, 192);

  const goldGrad = ctx.createLinearGradient(620, 150, 860, 210);
  goldGrad.addColorStop(0, "#FDE047");
  goldGrad.addColorStop(1, "#F97316");
  ctx.fillStyle = goldGrad;
  ctx.fillText("2026.io", 618, 192);

  ctx.fillStyle = "#CBD5E1";
  ctx.font = '700 24px "Outfit", "Inter", sans-serif';
  const safeName = (data.playerName || "Arena Player").slice(0, 28);
  ctx.fillText(
    isChamp ? `🏆 Champion: ${safeName} · 🥇 Gold Medal` : `🎮 Player: ${safeName}`,
    365,
    244
  );

  // 3-Metric Stat Boxes: SCORE | CT | BEST
  const statBoxes = [
    { label: isChamp ? "CHAMPION SCORE" : "SCORE", value: formatCubeValue(Math.max(data.score, data.highScore)), color: "#FBBF24" },
    { label: "COMPLETED TIME (CT)", value: formatCompletionTime(data.completionTimeMs), color: "#38BDF8" },
    { label: "ACHIEVEMENTS", value: `${data.achievementsUnlocked}/${data.achievementsTotal}`, color: "#10B981" },
  ];

  statBoxes.forEach((stat, idx) => {
    const bx = 365 + idx * 255;
    const by = 285;
    drawRoundedRect(ctx, bx, by, 236, 134, 18);
    ctx.fillStyle = "rgba(21, 17, 46, 0.85)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#94A3B8";
    ctx.font = '800 15px "Outfit", "Inter", sans-serif';
    ctx.fillText(stat.label, bx + 118, by + 38);

    ctx.fillStyle = stat.color;
    ctx.font = '900 38px "Outfit", "Inter", sans-serif';
    ctx.fillText(stat.value, bx + 118, by + 90);
  });

  // Footer CTA bar
  drawRoundedRect(ctx, 88, 470, w - 176, 74, 16);
  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#F8FAFC";
  ctx.font = '800 22px "Outfit", "Inter", sans-serif';
  ctx.fillText("Play DVCubie2026 Holiday Special Free", 118, 508);

  ctx.textAlign = "right";
  ctx.fillStyle = "#FDE047";
  ctx.font = '800 22px "Outfit", "Inter", sans-serif';
  ctx.fillText("worldnewzs.in/games/dvcubie2026", w - 118, 508);

  return canvas;
}

export function generateScoreCardDataUrl(data: ShareCardData): string {
  return renderScoreCardCanvas(data).toDataURL("image/png");
}

export function generateScoreCardBlob(data: ShareCardData): Promise<Blob | null> {
  return new Promise((resolve) => {
    const canvas = renderScoreCardCanvas(data);
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export function buildFestiveShareCaption(data: ShareCardData): string {
  const bestVal = formatCubeValue(Math.max(data.score, data.highScore));
  const ct = formatCompletionTime(data.completionTimeMs);
  const isChamp = Boolean(data.isChampion || data.score >= 500_000_000 || data.highScore >= 500_000_000);
  const headline = isChamp
    ? `🏆 I conquered DVCubie2026 with a 550M Gold Medal (CT: ${ct})!`
    : `🎮 I scored ${bestVal} (CT: ${ct}) in DVCubie2026 Snake Arena!`;
  return `${headline} 🎄 Merry Christmas & Happy New Year 2027 🎆 Can you beat my score? Play free at https://worldnewzs.in/games/dvcubie2026 #DVCubie2026 #HappyNewYear2027 #MerryChristmas #WorldNewzs`;
}
