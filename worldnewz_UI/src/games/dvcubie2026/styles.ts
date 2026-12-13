import type { SxProps, Theme } from "@mui/material/styles";

export const TOKENS = {
  page: "#070514",
  shell: "#15112E",
  arena: "#0B0D1C",
  grid: "#1E2240",
  accent: "#A855F7",
  accentPink: "#EC4899",
  best: "#FBBF24",
  success: "#10B981",
  danger: "#EF4444",
  textPrimary: "#F1F5F9",
  textSecondary: "#94A3B8",
  borderSubtle: "rgba(255, 255, 255, 0.08)",
  borderAccent: "rgba(168, 85, 247, 0.4)",
  panelBg: "rgba(11, 13, 28, 0.72)",
} as const;

export const SCREEN_CONTAINER_SX: SxProps<Theme> = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  animation: "fadeIn 0.35s ease-out",
};

export const GLASS_PANEL_SX: SxProps<Theme> = {
  background: TOKENS.panelBg,
  borderRadius: "16px",
  border: `1px solid ${TOKENS.borderSubtle}`,
  p: 2,
};

export const PRIMARY_CTA_SX: SxProps<Theme> = {
  background: "linear-gradient(135deg, #fbbf24, #f57c00)",
  boxShadow: "0 8px 28px rgba(245, 124, 0, 0.45)",
  color: "#fff",
  fontWeight: 900,
  borderRadius: "16px",
  textTransform: "uppercase",
  "&:hover": {
    background: "linear-gradient(135deg, #ffca28, #f57c00)",
    transform: "scale(1.02)",
  },
  transition: "all 0.15s ease-in-out",
};

export const OUTLINED_BACK_BTN_SX: SxProps<Theme> = {
  borderRadius: "12px",
  borderColor: "rgba(255, 255, 255, 0.16)",
  color: "#cbd5e1",
  py: 1.2,
  textTransform: "none",
  fontWeight: 600,
  "&:hover": {
    borderColor: TOKENS.accent,
    backgroundColor: "rgba(168, 85, 247, 0.1)",
  },
};

export function outlinedActionBtnSx(color: string): SxProps<Theme> {
  return {
    borderRadius: "14px",
    borderColor: `${color}66`,
    color,
    p: 1.4,
    textTransform: "none",
    fontWeight: 600,
    backgroundColor: `${color}0D`,
    "&:hover": {
      borderColor: color,
      backgroundColor: `${color}24`,
    },
  };
}
