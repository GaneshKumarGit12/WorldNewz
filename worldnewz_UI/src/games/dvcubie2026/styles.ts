import { createTheme, type SxProps, type Theme } from "@mui/material/styles";

/**
 * DVCubie2026 V2 Official Design Tokens
 */
export const TOKENS = {
  page: "#070514",
  shell: "#15112E",
  shellElevated: "#1C1740",
  arena: "#0B0D1C",
  grid: "#1E2240",
  accent: "#A855F7",
  accentLight: "#C084FC",
  accentPink: "#EC4899",
  best: "#FBBF24",
  bestDeep: "#F59E0B",
  cyan: "#38BDF8",
  success: "#10B981",
  danger: "#EF4444",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  borderSubtle: "rgba(255, 255, 255, 0.09)",
  borderStrong: "rgba(168, 85, 247, 0.38)",
  panelBg: "rgba(11, 13, 28, 0.78)",
  fontDisplay: '"Outfit", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  fontMono: '"JetBrains Mono", "IBM Plex Mono", monospace',
} as const;

/**
 * Scoped dark arcade MUI theme so WorldNewzs' newspaper serif (Newsreader)
 * and broadsheet light-mode styles never leak into the DVCubie2026 cabinet.
 */
export const dvcubieTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: TOKENS.accent,
      light: TOKENS.accentLight,
      dark: "#7E22CE",
    },
    secondary: {
      main: TOKENS.accentPink,
      light: "#F472B6",
      dark: "#BE185D",
    },
    warning: {
      main: TOKENS.best,
    },
    success: {
      main: TOKENS.success,
    },
    error: {
      main: TOKENS.danger,
    },
    background: {
      default: TOKENS.page,
      paper: TOKENS.shell,
    },
    text: {
      primary: TOKENS.textPrimary,
      secondary: TOKENS.textSecondary,
    },
  },
  typography: {
    fontFamily: TOKENS.fontDisplay,
    h1: { fontFamily: TOKENS.fontDisplay, fontWeight: 900, letterSpacing: "-0.03em" },
    h2: { fontFamily: TOKENS.fontDisplay, fontWeight: 900, letterSpacing: "-0.03em" },
    h3: { fontFamily: TOKENS.fontDisplay, fontWeight: 900, letterSpacing: "-0.03em" },
    h4: { fontFamily: TOKENS.fontDisplay, fontWeight: 900, letterSpacing: "-0.02em" },
    h5: { fontFamily: TOKENS.fontDisplay, fontWeight: 800, letterSpacing: "-0.015em" },
    h6: { fontFamily: TOKENS.fontDisplay, fontWeight: 800, letterSpacing: "-0.01em" },
    subtitle1: { fontFamily: TOKENS.fontDisplay, fontWeight: 700 },
    subtitle2: { fontFamily: TOKENS.fontDisplay, fontWeight: 700 },
    body1: { fontFamily: TOKENS.fontDisplay },
    body2: { fontFamily: TOKENS.fontDisplay },
    button: { fontFamily: TOKENS.fontDisplay, fontWeight: 700, textTransform: "none" },
    caption: { fontFamily: TOKENS.fontDisplay },
    overline: { fontFamily: TOKENS.fontDisplay, fontWeight: 700, letterSpacing: "0.08em" },
  },
  shape: {
    borderRadius: 14,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          fontFamily: TOKENS.fontDisplay,
          textTransform: "none",
          boxShadow: "none",
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          fontFamily: TOKENS.fontDisplay,
          textTransform: "none",
          fontWeight: 700,
          color: TOKENS.textSecondary,
          "&.Mui-selected": {
            color: TOKENS.textPrimary,
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontFamily: TOKENS.fontDisplay,
        },
      },
    },
  },
});

export const KEYFRAMES_CSS = `
@keyframes dvcubieFadeIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes dvcubieFloat {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-4px); }
}
@keyframes dvcubiePulseRing {
  0%, 100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.35), 0 10px 28px rgba(245, 124, 0, 0.42); }
  50% { box-shadow: 0 0 0 6px rgba(251, 191, 36, 0), 0 12px 34px rgba(245, 124, 0, 0.58); }
}
@keyframes dvcubieSnowFall {
  0% { transform: translate3d(0, -10%, 0) rotate(0deg); opacity: 0; }
  12% { opacity: 0.78; }
  88% { opacity: 0.65; }
  100% { transform: translate3d(24px, 110vh, 0) rotate(180deg); opacity: 0; }
}
@keyframes dvcubieTwinkle {
  0%, 100% { opacity: 0.52; transform: scale(0.92); }
  50% { opacity: 1; transform: scale(1.14); }
}
@keyframes dvcubieMilestonePop {
  0% { opacity: 0; transform: translate(-50%, -18px) scale(0.92); }
  14% { opacity: 1; transform: translate(-50%, 0px) scale(1.03); }
  22% { transform: translate(-50%, 0px) scale(1); }
  85% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -12px) scale(0.96); }
}
@media (prefers-reduced-motion: reduce) {
  .dvcubie-festive-anim { animation: none !important; }
}
`;

export const SCREEN_CONTAINER_SX: SxProps<Theme> = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  animation: "dvcubieFadeIn 0.28s ease-out",
};

export const GLASS_PANEL_SX: SxProps<Theme> = {
  background: "linear-gradient(180deg, rgba(28, 23, 64, 0.72) 0%, rgba(11, 13, 28, 0.88) 100%)",
  borderRadius: "16px",
  border: `1px solid ${TOKENS.borderSubtle}`,
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.05)",
  p: 2,
};

export const PRIMARY_CTA_SX: SxProps<Theme> = {
  background: "linear-gradient(135deg, #FBBF24 0%, #F97316 55%, #EA580C 100%)",
  boxShadow: "0 10px 28px rgba(249, 115, 22, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.45)",
  color: "#180A00",
  fontWeight: 900,
  letterSpacing: "0.04em",
  borderRadius: "16px",
  textTransform: "uppercase",
  border: "1px solid rgba(255, 237, 213, 0.45)",
  "&:hover": {
    background: "linear-gradient(135deg, #FDE047 0%, #FB923C 55%, #EA580C 100%)",
    transform: "translateY(-1px) scale(1.015)",
    boxShadow: "0 14px 34px rgba(249, 115, 22, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.6)",
  },
  "&:active": {
    transform: "translateY(0px) scale(0.99)",
  },
  transition: "all 0.16s cubic-bezier(0.22, 1, 0.36, 1)",
};

export const OUTLINED_BACK_BTN_SX: SxProps<Theme> = {
  borderRadius: "13px",
  borderColor: "rgba(255, 255, 255, 0.14)",
  bgcolor: "rgba(11, 13, 28, 0.6)",
  color: "#E2E8F0",
  py: 1.25,
  textTransform: "none",
  fontWeight: 700,
  "&:hover": {
    borderColor: TOKENS.accent,
    bgcolor: "rgba(168, 85, 247, 0.14)",
    color: "#FFFFFF",
  },
  transition: "all 0.15s ease",
};

export function actionTileBtnSx(accentHex: string): SxProps<Theme> {
  return {
    height: "100%",
    borderRadius: "15px",
    border: `1px solid ${accentHex}40`,
    color: "#F1F5F9",
    px: { xs: 1.1, sm: 1.75 },
    py: { xs: 1.15, sm: 1.35 },
    textTransform: "none",
    fontWeight: 700,
    fontSize: { xs: "0.8rem", sm: "0.9rem" },
    whiteSpace: "nowrap",
    background: `linear-gradient(180deg, rgba(28, 23, 64, 0.72) 0%, rgba(11, 13, 28, 0.88) 100%)`,
    boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.06)",
    justifyContent: "flex-start",
    gap: 0.6,
    "& .MuiButton-startIcon": {
      color: accentHex,
      bgcolor: `${accentHex}1F`,
      borderRadius: "9px",
      p: "5px",
      mr: { xs: 0.5, sm: 0.75 },
      ml: 0,
    },
    "&:hover": {
      borderColor: accentHex,
      background: `linear-gradient(180deg, ${accentHex}24 0%, rgba(11, 13, 28, 0.92) 100%)`,
      transform: "translateY(-1px)",
      boxShadow: `0 6px 18px ${accentHex}22, inset 0 1px 0 rgba(255,255,255,0.1)`,
    },
    transition: "all 0.16s ease",
  };
}
