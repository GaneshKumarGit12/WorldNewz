import { createTheme, type Theme } from "@mui/material/styles";

export type GameThemeId = "christmas" | "newyear2027" | "classic";

export interface GameThemeSpec {
  id: GameThemeId;
  name: string;
  shortLabel: string;
  emoji: string;
  greeting: string | null;
  pageBg: string;
  shellBg: string;
  shellElevated: string;
  arenaBgHex: string;
  arenaBgColor: number;
  gridLineColor: number;
  gridLineAlpha: number;
  accentHex: string;
  accentColor: number;
  accentLight: string;
  secondaryHex: string;
  goldHex: string;
  pageGradient: string;
  shellGradient: string;
  coverGradient: string;
  shimmerGradient: string;
  borderGlow: string;
  lightsColors: string[];
  ambientMode: "snow" | "gold-sparkle" | "none";
  ambientParticleHex: number;
  obstacleCapColor: string;
}

export const GAME_THEMES: Record<GameThemeId, GameThemeSpec> = {
  christmas: {
    id: "christmas",
    name: "Christmas Magic",
    shortLabel: "Christmas",
    emoji: "🎄",
    greeting: "🎄 Merry Christmas & Happy New Year 2027 🎆",
    pageBg: "#06131F",
    shellBg: "#0F2136",
    shellElevated: "#16304C",
    arenaBgHex: "#081422",
    arenaBgColor: 0x081422,
    gridLineColor: 0x1b354d,
    gridLineAlpha: 0.72,
    accentHex: "#EF4444",
    accentColor: 0x10b981,
    accentLight: "#FCA5A5",
    secondaryHex: "#10B981",
    goldHex: "#FBBF24",
    pageGradient: `
      radial-gradient(circle at 20% 0%, rgba(239, 68, 68, 0.24) 0%, transparent 48%),
      radial-gradient(circle at 80% 0%, rgba(16, 185, 129, 0.22) 0%, transparent 50%),
      radial-gradient(circle at 50% 100%, rgba(251, 191, 36, 0.14) 0%, transparent 52%),
      linear-gradient(rgba(27, 53, 77, 0.28) 1px, transparent 1px),
      linear-gradient(90deg, rgba(27, 53, 77, 0.28) 1px, transparent 1px)
    `,
    shellGradient: "linear-gradient(165deg, rgba(15, 33, 54, 0.96) 0%, rgba(8, 20, 34, 0.98) 100%)",
    coverGradient:
      "radial-gradient(ellipse at 50% 0%, rgba(239, 68, 68, 0.24) 0%, rgba(16, 185, 129, 0.14) 45%, rgba(8, 20, 34, 0.94) 80%)",
    shimmerGradient: "linear-gradient(90deg, transparent, #EF4444, #FBBF24, #10B981, transparent)",
    borderGlow: "rgba(251, 191, 36, 0.45)",
    lightsColors: ["#EF4444", "#10B981", "#FBBF24", "#38BDF8", "#F43F5E", "#34D399"],
    ambientMode: "snow",
    ambientParticleHex: 0xe0f2fe,
    obstacleCapColor: "#e2e8f0",
  },
  newyear2027: {
    id: "newyear2027",
    name: "New Year 2027 Gala",
    shortLabel: "NY 2027",
    emoji: "🎆",
    greeting: "🎆 Merry Christmas & Happy New Year 2027 ✨",
    pageBg: "#09071A",
    shellBg: "#171235",
    shellElevated: "#221A4E",
    arenaBgHex: "#0B0A1F",
    arenaBgColor: 0x0b0a1f,
    gridLineColor: 0x282252,
    gridLineAlpha: 0.72,
    accentHex: "#F59E0B",
    accentColor: 0xf59e0b,
    accentLight: "#FDE047",
    secondaryHex: "#A855F7",
    goldHex: "#FDE047",
    pageGradient: `
      radial-gradient(circle at 50% 0%, rgba(251, 191, 36, 0.24) 0%, transparent 52%),
      radial-gradient(circle at 85% 90%, rgba(168, 85, 247, 0.22) 0%, transparent 48%),
      radial-gradient(circle at 15% 85%, rgba(56, 189, 248, 0.14) 0%, transparent 45%),
      linear-gradient(rgba(40, 34, 82, 0.3) 1px, transparent 1px),
      linear-gradient(90deg, rgba(40, 34, 82, 0.3) 1px, transparent 1px)
    `,
    shellGradient: "linear-gradient(165deg, rgba(23, 18, 53, 0.96) 0%, rgba(11, 10, 31, 0.98) 100%)",
    coverGradient:
      "radial-gradient(ellipse at 50% 0%, rgba(251, 191, 36, 0.24) 0%, rgba(168, 85, 247, 0.16) 48%, rgba(11, 10, 31, 0.94) 82%)",
    shimmerGradient: "linear-gradient(90deg, transparent, #FDE047, #F59E0B, #A855F7, transparent)",
    borderGlow: "rgba(253, 224, 71, 0.45)",
    lightsColors: ["#FDE047", "#F59E0B", "#C084FC", "#38BDF8", "#FBBF24", "#E879F9"],
    ambientMode: "gold-sparkle",
    ambientParticleHex: 0xfde047,
    obstacleCapColor: "#fbbf24",
  },
  classic: {
    id: "classic",
    name: "Classic V2 Neon",
    shortLabel: "Classic",
    emoji: "⚡",
    greeting: null,
    pageBg: "#070514",
    shellBg: "#15112E",
    shellElevated: "#1C1740",
    arenaBgHex: "#0B0D1C",
    arenaBgColor: 0x0b0d1c,
    gridLineColor: 0x1e2240,
    gridLineAlpha: 0.7,
    accentHex: "#A855F7",
    accentColor: 0xa855f7,
    accentLight: "#C084FC",
    secondaryHex: "#EC4899",
    goldHex: "#FBBF24",
    pageGradient: `
      radial-gradient(circle at 50% 0%, rgba(168, 85, 247, 0.22) 0%, transparent 55%),
      radial-gradient(circle at 85% 95%, rgba(236, 72, 153, 0.14) 0%, transparent 45%),
      linear-gradient(rgba(30, 34, 64, 0.28) 1px, transparent 1px),
      linear-gradient(90deg, rgba(30, 34, 64, 0.28) 1px, transparent 1px)
    `,
    shellGradient: "linear-gradient(165deg, rgba(21, 17, 46, 0.96) 0%, rgba(11, 13, 28, 0.98) 100%)",
    coverGradient:
      "radial-gradient(ellipse at 50% 0%, rgba(168, 85, 247, 0.22) 0%, rgba(11, 13, 28, 0.92) 72%)",
    shimmerGradient: "linear-gradient(90deg, transparent, #A855F7, #EC4899, transparent)",
    borderGlow: "rgba(168, 85, 247, 0.45)",
    lightsColors: [],
    ambientMode: "none",
    ambientParticleHex: 0xa855f7,
    obstacleCapColor: "#94a3b8",
  },
};

export const THEME_LIST: GameThemeSpec[] = [
  GAME_THEMES.christmas,
  GAME_THEMES.newyear2027,
  GAME_THEMES.classic,
];

export function isGameThemeId(value: string | null): value is GameThemeId {
  return value === "christmas" || value === "newyear2027" || value === "classic";
}

export function getStoredThemeId(): GameThemeId {
  try {
    const saved = localStorage.getItem("dvcubie_theme");
    return isGameThemeId(saved) ? saved : "christmas";
  } catch {
    return "christmas";
  }
}

export function getStoredFestiveFx(): boolean {
  try {
    return localStorage.getItem("dvcubie_festive_fx") !== "false";
  } catch {
    return true;
  }
}

const FONT_DISPLAY = '"Outfit", "Inter", -apple-system, BlinkMacSystemFont, sans-serif';

export function createArcadeMuiTheme(themeId: GameThemeId): Theme {
  const spec = GAME_THEMES[themeId];
  return createTheme({
    palette: {
      mode: "dark",
      primary: {
        main: spec.accentHex,
        light: spec.accentLight,
      },
      secondary: {
        main: spec.secondaryHex,
      },
      warning: {
        main: spec.goldHex,
      },
      success: {
        main: "#10B981",
      },
      error: {
        main: "#EF4444",
      },
      background: {
        default: spec.pageBg,
        paper: spec.shellBg,
      },
      text: {
        primary: "#F8FAFC",
        secondary: "#94A3B8",
      },
    },
    typography: {
      fontFamily: FONT_DISPLAY,
      h1: { fontFamily: FONT_DISPLAY, fontWeight: 900, letterSpacing: "-0.03em" },
      h2: { fontFamily: FONT_DISPLAY, fontWeight: 900, letterSpacing: "-0.03em" },
      h3: { fontFamily: FONT_DISPLAY, fontWeight: 900, letterSpacing: "-0.03em" },
      h4: { fontFamily: FONT_DISPLAY, fontWeight: 900, letterSpacing: "-0.02em" },
      h5: { fontFamily: FONT_DISPLAY, fontWeight: 800, letterSpacing: "-0.015em" },
      h6: { fontFamily: FONT_DISPLAY, fontWeight: 800, letterSpacing: "-0.01em" },
      subtitle1: { fontFamily: FONT_DISPLAY, fontWeight: 700 },
      subtitle2: { fontFamily: FONT_DISPLAY, fontWeight: 700 },
      body1: { fontFamily: FONT_DISPLAY },
      body2: { fontFamily: FONT_DISPLAY },
      button: { fontFamily: FONT_DISPLAY, fontWeight: 700, textTransform: "none" },
      caption: { fontFamily: FONT_DISPLAY },
      overline: { fontFamily: FONT_DISPLAY, fontWeight: 700, letterSpacing: "0.08em" },
    },
    shape: {
      borderRadius: 14,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            fontFamily: FONT_DISPLAY,
            textTransform: "none",
            boxShadow: "none",
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            fontFamily: FONT_DISPLAY,
            textTransform: "none",
            fontWeight: 700,
            color: "#94A3B8",
            "&.Mui-selected": {
              color: "#F8FAFC",
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            fontFamily: FONT_DISPLAY,
          },
        },
      },
    },
  });
}
