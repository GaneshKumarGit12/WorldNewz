import type { BoosterType, CubeColorPair, CubeVisualProps, SkinId } from "./types";

export const ARENA_CONFIG = {
  mapWidth: 2000,
  mapHeight: 2000,
  gridStep: 80,
  arenaBgHex: "#0B0D1C",
  arenaBgColor: 0x0b0d1c,
  gridLineColor: 0x1e2240,
  gridLineAlpha: 0.7,
  accentColor: 0xa855f7,
  shieldColor: 0x38bdf8,
  playerStartX: 1000,
  playerStartY: 1000,
  playerStartValue: 4,
  baseSpeed: 130,
  sprintMultiplier: 1.8,
  sprintDrainPerSec: 48, // Equivalent to 0.8/frame at 60 FPS
  sprintRefillPerSec: 18, // Equivalent to 0.3/frame at 60 FPS
  maxFood: 120,
  foodRefillThreshold: 110,
  maxBlockers: 25,
  maxBoosters: 12,
  spawnShieldMs: 2500,
  aiRespawnDelayMs: 3000,
  safeRespawnDist: 380,
  initialSpawnAvoidDist: 300,
  victoryThreshold: 500_000_000,
  victoryScore: 550_000_000,
} as const;

export const BOT_NAMES = [
  "ShadowCube",
  "Matrix99",
  "AlphaNull",
  "Vortex2026",
  "BlitzCube",
  "NullPoint",
  "DeltaV",
] as const;

export const FOOD_WEIGHTED_VALUES = [2, 2, 2, 4, 4, 8, 16] as const;
export const NEXT_CUBE_VALUES = [2, 4, 8, 16] as const;

export interface BoosterSpec {
  type: BoosterType;
  key: string;
  label: string;
  rimColor: string;
  centerColor: string;
  speedMultiplier: number;
  durationSec: number;
  isHazard: boolean;
}

export const BOOSTER_SPECS: Record<BoosterType, BoosterSpec> = {
  "1X": {
    type: "1X",
    key: "booster_1x",
    label: "1X",
    rimColor: "#f59e0b",
    centerColor: "#78350f",
    speedMultiplier: 1.45,
    durationSec: 10,
    isHazard: false,
  },
  "2X": {
    type: "2X",
    key: "booster_2x",
    label: "2X",
    rimColor: "#f97316",
    centerColor: "#7c2d12",
    speedMultiplier: 1.45,
    durationSec: 10,
    isHazard: false,
  },
  "/1": {
    type: "/1",
    key: "booster_div1",
    label: "/1",
    rimColor: "#3b82f6",
    centerColor: "#1e3a8a",
    speedMultiplier: 0.65,
    durationSec: 8,
    isHazard: true,
  },
  "/2": {
    type: "/2",
    key: "booster_div2",
    label: "/2",
    rimColor: "#ef4444",
    centerColor: "#7f1d1d",
    speedMultiplier: 0.65,
    durationSec: 8,
    isHazard: true,
  },
};

export const BOOSTER_TYPES: BoosterType[] = ["1X", "2X", "/1", "/2"];

const CUBE_SIZE_MAP: Record<number, number> = {
  2: 44,
  4: 48,
  8: 52,
  16: 56,
  32: 60,
  64: 64,
  128: 68,
  256: 72,
  512: 76,
  1024: 80,
  2048: 84,
  4096: 88,
  8192: 92,
};

const DEFAULT_COLORS: Record<number, CubeColorPair> = {
  2: { bg: "#e2e8f0", text: "#1e293b" },
  4: { bg: "#fde047", text: "#713f12" }, // Distinct bright yellow
  8: { bg: "#fb923c", text: "#ffffff" }, // Vivid orange
  16: { bg: "#f43f5e", text: "#ffffff" }, // Crisp crimson/coral
  32: { bg: "#ec4899", text: "#ffffff" },
  64: { bg: "#a855f7", text: "#ffffff" },
  128: { bg: "#3b82f6", text: "#ffffff" },
  256: { bg: "#14b8a6", text: "#ffffff" },
  512: { bg: "#0284c7", text: "#ffffff" },
  1024: { bg: "#22c55e", text: "#ffffff" },
  2048: { bg: "#eab308", text: "#1e1b4b" },
  4096: { bg: "#475569", text: "#f8fafc" },
  8192: { bg: "#1e293b", text: "#f8fafc" },
};

const NEON_COLORS: Record<number, CubeColorPair> = {
  2: { bg: "#06b6d4", text: "#ffffff" },
  4: { bg: "#ec4899", text: "#ffffff" },
  8: { bg: "#eab308", text: "#1e1b4b" },
  16: { bg: "#22c55e", text: "#ffffff" },
  32: { bg: "#a855f7", text: "#ffffff" },
  64: { bg: "#ef4444", text: "#ffffff" },
  128: { bg: "#3b82f6", text: "#ffffff" },
  256: { bg: "#f97316", text: "#ffffff" },
  512: { bg: "#10b981", text: "#ffffff" },
  1024: { bg: "#d946ef", text: "#ffffff" },
  2048: { bg: "#f43f5e", text: "#ffffff" },
};

const MAGMA_COLORS: Record<number, CubeColorPair> = {
  2: { bg: "#7f1d1d", text: "#fca5a5" },
  4: { bg: "#991b1b", text: "#fecaca" },
  8: { bg: "#dc2626", text: "#ffffff" },
  16: { bg: "#ea580c", text: "#ffffff" },
  32: { bg: "#f97316", text: "#ffffff" },
  64: { bg: "#fb923c", text: "#431407" },
  128: { bg: "#fdba74", text: "#7c2d12" },
  256: { bg: "#facc15", text: "#713f12" },
  512: { bg: "#fef08a", text: "#713f12" },
  1024: { bg: "#ffffff", text: "#7f1d1d" },
};

export function getCubeProperties(value: number, skin: SkinId): CubeVisualProps {
  const size = CUBE_SIZE_MAP[value] || 92;

  if (skin === "neon") {
    return { size, colors: NEON_COLORS[value] || { bg: "#0f172a", text: "#00ffff" } };
  }

  if (skin === "gold") {
    if (value >= 1024) return { size, colors: { bg: "#f59e0b", text: "#1e1b4b" } };
    if (value >= 128) return { size, colors: { bg: "#d97706", text: "#ffffff" } };
    return { size, colors: { bg: "#eab308", text: "#1e1b4b" } };
  }

  if (skin === "magma") {
    return { size, colors: MAGMA_COLORS[value] || { bg: "#450a0a", text: "#ffffff" } };
  }

  if (skin === "matrix") {
    if (value >= 1024) return { size, colors: { bg: "#10b981", text: "#022c22" } };
    if (value >= 256) return { size, colors: { bg: "#064e3b", text: "#34d399" } };
    return { size, colors: { bg: "#022c22", text: "#10b981" } };
  }

  return { size, colors: DEFAULT_COLORS[value] || { bg: "#0f172a", text: "#ffffff" } };
}

export function getCubeTextureKey(skin: SkinId, value: number): string {
  return `cube_${skin}_${value}`;
}

export function isSkinId(value: string | null): value is SkinId {
  return value === "default" || value === "neon" || value === "gold" || value === "magma" || value === "matrix";
}
