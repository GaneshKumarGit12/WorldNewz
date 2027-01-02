import { createTheme } from "@mui/material/styles";
import type { Theme } from "@mui/material/styles";

export const ADMIN_TOKENS = {
  navy: "#0F172A",
  navyDeep: "#020617",
  blue: "#2563EB",
  blueLight: "#3B82F6",
  cyan: "#06B6D4",
  cyanLight: "#22D3EE",
  bgLight: "#F8FAFC",
  bgDark: "#0B1120",
  surfaceLight: "#FFFFFF",
  surfaceDark: "#1E293B",
  borderLight: "#E2E8F0",
  borderDark: "#334155",
  textSecondaryLight: "#475569",
  textSecondaryDark: "#94A3B8",
  success: "#16A34A",
  successDark: "#22C55E",
  warning: "#F59E0B",
  warningDark: "#FBBF24",
  error: "#DC2626",
  errorDark: "#EF4444",
} as const;

export function getAdminChartPalette(mode: "light" | "dark") {
  const isDark = mode === "dark";
  return {
    primary: isDark ? ADMIN_TOKENS.blueLight : ADMIN_TOKENS.blue,
    secondary: isDark ? ADMIN_TOKENS.cyanLight : ADMIN_TOKENS.cyan,
    success: isDark ? ADMIN_TOKENS.successDark : ADMIN_TOKENS.success,
    warning: isDark ? ADMIN_TOKENS.warningDark : ADMIN_TOKENS.warning,
    error: isDark ? ADMIN_TOKENS.errorDark : ADMIN_TOKENS.error,
    grid: isDark ? ADMIN_TOKENS.borderDark : ADMIN_TOKENS.borderLight,
    axis: isDark ? "#CBD5E1" : ADMIN_TOKENS.textSecondaryLight,
    tooltipBg: isDark ? ADMIN_TOKENS.navy : ADMIN_TOKENS.surfaceLight,
    tooltipBorder: isDark ? ADMIN_TOKENS.borderDark : ADMIN_TOKENS.borderLight,
    tooltipText: isDark ? ADMIN_TOKENS.bgLight : ADMIN_TOKENS.navy,
    series: isDark
      ? [ADMIN_TOKENS.blueLight, ADMIN_TOKENS.cyanLight, ADMIN_TOKENS.successDark, ADMIN_TOKENS.warningDark, ADMIN_TOKENS.errorDark, "#A78BFA"]
      : [ADMIN_TOKENS.blue, ADMIN_TOKENS.cyan, ADMIN_TOKENS.success, ADMIN_TOKENS.warning, ADMIN_TOKENS.error, "#7C3AED"],
  };
}

export function getAdminTheme(mode: "light" | "dark"): Theme {
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? ADMIN_TOKENS.blueLight : ADMIN_TOKENS.blue,
        dark: ADMIN_TOKENS.blue,
      },
      secondary: {
        main: isDark ? ADMIN_TOKENS.cyanLight : ADMIN_TOKENS.cyan,
      },
      success: {
        main: isDark ? ADMIN_TOKENS.successDark : ADMIN_TOKENS.success,
      },
      warning: {
        main: isDark ? ADMIN_TOKENS.warningDark : ADMIN_TOKENS.warning,
      },
      error: {
        main: isDark ? ADMIN_TOKENS.errorDark : ADMIN_TOKENS.error,
      },
      background: {
        default: isDark ? ADMIN_TOKENS.bgDark : ADMIN_TOKENS.bgLight,
        paper: isDark ? ADMIN_TOKENS.surfaceDark : ADMIN_TOKENS.surfaceLight,
      },
      text: {
        primary: isDark ? ADMIN_TOKENS.bgLight : ADMIN_TOKENS.navy,
        secondary: isDark ? ADMIN_TOKENS.textSecondaryDark : ADMIN_TOKENS.textSecondaryLight,
      },
      divider: isDark ? ADMIN_TOKENS.borderDark : ADMIN_TOKENS.borderLight,
    },
    typography: {
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      h4: { fontWeight: 800, letterSpacing: "-0.02em" },
      h5: { fontWeight: 700, letterSpacing: "-0.01em" },
      h6: { fontWeight: 700, textTransform: "none" },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            border: `1px solid ${isDark ? ADMIN_TOKENS.borderDark : ADMIN_TOKENS.borderLight}`,
            boxShadow: isDark ? "0 1px 2px rgba(0,0,0,0.4)" : "0 1px 3px rgba(15,23,42,0.06)",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 700,
            fontSize: "0.75rem",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            color: isDark ? ADMIN_TOKENS.textSecondaryDark : ADMIN_TOKENS.textSecondaryLight,
          },
        },
      },
    },
  });
}
