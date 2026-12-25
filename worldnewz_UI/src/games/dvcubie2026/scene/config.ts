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

const SANTA_COLORS: Record<number, CubeColorPair> = {
  2: { bg: "#f8fafc", text: "#991b1b" }, // Snow ivory with crimson text
  4: { bg: "#dc2626", text: "#ffffff" }, // Santa red
  8: { bg: "#15803d", text: "#ffffff" }, // Holly emerald
  16: { bg: "#f59e0b", text: "#422006" }, // Warm bell gold
  32: { bg: "#e11d48", text: "#ffffff" }, // Candy rose
  64: { bg: "#059669", text: "#ffffff" }, // Pine green
  128: { bg: "#b91c1c", text: "#fef08a" }, // Velvet crimson
  256: { bg: "#0d9488", text: "#ffffff" }, // Winter spruce
  512: { bg: "#eab308", text: "#1e1b4b" }, // Star gold
  1024: { bg: "#be123c", text: "#ffffff" }, // Royal berry
  2048: { bg: "#fde047", text: "#7f1d1d" }, // Holiday champion gold
};

const NY2027_COLORS: Record<number, CubeColorPair> = {
  2: { bg: "#e2e8f0", text: "#1e1b4b" }, // Silver champagne
  4: { bg: "#fde047", text: "#422006" }, // 2027 bright gold
  8: { bg: "#f59e0b", text: "#ffffff" }, // Amber sparkle
  16: { bg: "#7c3aed", text: "#ffffff" }, // Midnight gala violet
  32: { bg: "#2563eb", text: "#ffffff" }, // Fireworks sapphire
  64: { bg: "#d97706", text: "#ffffff" }, // Burnished champagne
  128: { bg: "#9333ea", text: "#fef08a" }, // Royal celebration
  256: { bg: "#0284c7", text: "#ffffff" }, // Starlight sky
  512: { bg: "#eab308", text: "#1e1b4b" }, // Pure bullion
  1024: { bg: "#ec4899", text: "#ffffff" }, // Gala confetti pink
  2048: { bg: "#fef08a", text: "#312e81" }, // Countdown crown
};

const FROST_COLORS: Record<number, CubeColorPair> = {
  2: { bg: "#f0f9ff", text: "#0c4a6e" }, // Snowdrift
  4: { bg: "#bae6fd", text: "#0c4a6e" }, // Pale ice
  8: { bg: "#38bdf8", text: "#082f49" }, // Glacier cyan
  16: { bg: "#0284c7", text: "#ffffff" }, // Deep fjord
  32: { bg: "#0ea5e9", text: "#ffffff" }, // Crystal sky
  64: { bg: "#2563eb", text: "#ffffff" }, // Arctic cobalt
  128: { bg: "#4f46e5", text: "#ffffff" }, // Polar indigo
  256: { bg: "#06b6d4", text: "#ffffff" }, // Frosted teal
  512: { bg: "#6366f1", text: "#ffffff" }, // Permafrost violet
  1024: { bg: "#7dd3fc", text: "#082f49" }, // Diamond ice
  2048: { bg: "#ffffff", text: "#0369a1" }, // Pure glacier
};

const AURORA_COLORS: Record<number, CubeColorPair> = {
  2: { bg: "#6ee7b7", text: "#064e3b" }, // Soft mint aurora
  4: { bg: "#10b981", text: "#ffffff" }, // Northern emerald
  8: { bg: "#14b8a6", text: "#ffffff" }, // Borealis teal
  16: { bg: "#06b6d4", text: "#ffffff" }, // Polar aqua
  32: { bg: "#3b82f6", text: "#ffffff" }, // Skywave blue
  64: { bg: "#8b5cf6", text: "#ffffff" }, // Cosmic violet
  128: { bg: "#a855f7", text: "#ffffff" }, // Radiant purple
  256: { bg: "#d946ef", text: "#ffffff" }, // Solar magenta
  512: { bg: "#ec4899", text: "#ffffff" }, // Horizon rose
  1024: { bg: "#34d399", text: "#022c22" }, // Neon polar green
  2048: { bg: "#fde047", text: "#312e81" }, // Starburst crown
};

export function getCubeProperties(value: number, skin: SkinId): CubeVisualProps {
  const size = CUBE_SIZE_MAP[value] || 92;

  if (skin === "santa") {
    return { size, colors: SANTA_COLORS[value] || { bg: "#991b1b", text: "#fef08a" } };
  }

  if (skin === "ny2027") {
    return { size, colors: NY2027_COLORS[value] || { bg: "#312e81", text: "#fde047" } };
  }

  if (skin === "frost") {
    return { size, colors: FROST_COLORS[value] || { bg: "#0c4a6e", text: "#e0f2fe" } };
  }

  if (skin === "aurora") {
    return { size, colors: AURORA_COLORS[value] || { bg: "#4c1d95", text: "#6ee7b7" } };
  }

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
  return (
    value === "default" ||
    value === "neon" ||
    value === "gold" ||
    value === "magma" ||
    value === "matrix" ||
    value === "santa" ||
    value === "ny2027" ||
    value === "frost" ||
    value === "aurora"
  );
}
