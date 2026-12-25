import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { TOKENS } from "../styles";

export interface MilestoneEvent {
  value: number;
  title: string;
  subtitle: string;
}

interface MilestoneBannerProps {
  milestone: MilestoneEvent | null;
}

export const MilestoneBanner: React.FC<MilestoneBannerProps> = ({ milestone }) => {
  if (!milestone) return null;

  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        position: "fixed",
        top: 66,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 2450,
        pointerEvents: "none",
        px: 2.6,
        py: 1.1,
        borderRadius: "16px",
        background: "linear-gradient(135deg, rgba(239, 68, 68, 0.94) 0%, rgba(245, 158, 11, 0.94) 55%, rgba(16, 185, 129, 0.94) 100%)",
        border: "1.5px solid rgba(254, 243, 199, 0.65)",
        boxShadow: "0 12px 32px rgba(245, 158, 11, 0.45)",
        display: "flex",
        alignItems: "center",
        gap: 1.2,
        maxWidth: "90vw",
        animation: "dvcubieMilestonePop 2.6s ease-out forwards",
      }}
    >
      <AutoAwesomeIcon sx={{ color: "#FEF08A", fontSize: 22 }} />
      <Box>
        <Typography
          variant="subtitle2"
          sx={{ color: "#FFFFFF", fontWeight: 900, lineHeight: 1.1, textShadow: "0 1px 4px rgba(0,0,0,0.4)" }}
        >
          {milestone.title}
        </Typography>
        <Typography variant="caption" sx={{ color: "#FEF3C7", fontWeight: 700, fontFamily: TOKENS.fontDisplay }}>
          {milestone.subtitle}
        </Typography>
      </Box>
    </Box>
  );
};
