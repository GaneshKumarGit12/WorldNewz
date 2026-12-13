import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import { GLASS_PANEL_SX, PRIMARY_CTA_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";

interface TutorialScreenProps {
  onStart: () => void;
}

export const TutorialScreen: React.FC<TutorialScreenProps> = ({ onStart }) => {
  return (
    <Box
      sx={{
        ...SCREEN_CONTAINER_SX,
        textAlign: "center",
        overflowY: "auto",
        px: { xs: 1, sm: 2 },
        py: 1,
        gap: 1.5,
      }}
    >
      <Typography variant="h5" fontWeight={900} sx={{ color: TOKENS.accent, mt: 1 }}>
        How to Play
      </Typography>

      {/* Visual merge rule side-by-side (fixed bgcolor instead of invalid bg prop) */}
      <Box sx={GLASS_PANEL_SX}>
        <Typography variant="body2" sx={{ color: "#cbd5e1", mb: 1.25, fontWeight: 700 }}>
          Cube Merge Guide
        </Typography>
        <Box display="flex" justifyContent="center" alignItems="center" gap={2}>
          <Box
            sx={{
              bgcolor: "#e2e8f0",
              color: "#1e293b",
              width: 42,
              height: 42,
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              boxShadow: "0 4px 10px rgba(0,0,0,0.35)",
            }}
          >
            2
          </Box>
          <Typography variant="body1" sx={{ color: TOKENS.accent, fontWeight: 900 }}>
            +
          </Typography>
          <Box
            sx={{
              bgcolor: "#e2e8f0",
              color: "#1e293b",
              width: 42,
              height: 42,
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              boxShadow: "0 4px 10px rgba(0,0,0,0.35)",
            }}
          >
            2
          </Box>
          <Typography variant="body1" sx={{ color: TOKENS.success, fontWeight: 900 }}>
            =
          </Typography>
          <Box
            sx={{
              bgcolor: "#fde047",
              color: "#713f12",
              width: 46,
              height: 46,
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              boxShadow: "0 0 12px rgba(253, 224, 71, 0.55)",
            }}
          >
            4
          </Box>
        </Box>
        <Typography variant="caption" sx={{ color: TOKENS.textSecondary, display: "block", mt: 1.2 }}>
          Eat loose cubes to grow & cascade-merge. Cut smaller bot tails and avoid larger heads!
        </Typography>
      </Box>

      {/* Booster & Hazard Orbs Legend */}
      <Box sx={GLASS_PANEL_SX}>
        <Typography variant="body2" sx={{ color: "#cbd5e1", mb: 1.25, fontWeight: 700 }}>
          Arena Orbs (Boosters & Hazards)
        </Typography>
        <Box display="flex" justifyContent="center" flexWrap="wrap" gap={1.5}>
          <Box display="flex" alignItems="center" gap={0.8}>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                bgcolor: "#78350f",
                border: "2px solid #f59e0b",
                color: "#fff",
                fontWeight: 900,
                fontSize: "0.7rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              1X
            </Box>
            <Typography variant="caption" sx={{ color: "#fde68a", fontWeight: 700 }}>
              ×2 Head & Speed
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={0.8}>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                bgcolor: "#7c2d12",
                border: "2px solid #f97316",
                color: "#fff",
                fontWeight: 900,
                fontSize: "0.7rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              2X
            </Box>
            <Typography variant="caption" sx={{ color: "#fdba74", fontWeight: 700 }}>
              ×4 Head & Speed
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={0.8}>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                bgcolor: "#1e3a8a",
                border: "2px solid #3b82f6",
                color: "#fff",
                fontWeight: 900,
                fontSize: "0.7rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              /1
            </Box>
            <Typography variant="caption" sx={{ color: "#93c5fd", fontWeight: 700 }}>
              ÷2 Head & Slow
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={0.8}>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                bgcolor: "#7f1d1d",
                border: "2px solid #ef4444",
                color: "#fff",
                fontWeight: 900,
                fontSize: "0.7rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              /2
            </Box>
            <Typography variant="caption" sx={{ color: "#fca5a5", fontWeight: 700 }}>
              ÷4 Head & Slow
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Steering Controls */}
      <Box sx={GLASS_PANEL_SX}>
        <Typography variant="body2" sx={{ color: "#cbd5e1", mb: 1.2, fontWeight: 700 }}>
          Steering & Sprint Controls
        </Typography>
        <Box display="flex" justifyContent="center" gap={1.2} mb={1}>
          {["←", "↑", "↓", "→"].map((keyLabel) => (
            <Box
              key={keyLabel}
              sx={{
                px: 1.4,
                py: 0.6,
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: "8px",
                bgcolor: "rgba(255,255,255,0.04)",
                fontWeight: 700,
              }}
            >
              {keyLabel}
            </Box>
          ))}
        </Box>
        <Typography variant="caption" sx={{ color: TOKENS.textSecondary, display: "block" }}>
          Move mouse, touch-drag, or use <strong>Arrow / WASD</strong> keys to steer.
        </Typography>
        <Typography variant="caption" sx={{ color: TOKENS.textSecondary, display: "block", mt: 0.4 }}>
          Hold <strong>Click</strong>, <strong>Spacebar</strong>, or the mobile <strong>Sprint</strong> button to dash.
        </Typography>
      </Box>

      <Typography variant="body2" sx={{ color: TOKENS.best, fontWeight: 700 }}>
        💡 Reach 500M to claim the 550M Gold Medal Victory!
      </Typography>

      <Button
        id="tutorial-got-it-btn"
        onClick={onStart}
        variant="contained"
        fullWidth
        sx={{
          ...PRIMARY_CTA_SX,
          fontSize: "1.1rem",
          py: 1.5,
          borderRadius: "14px",
        }}
      >
        Got it →
      </Button>
    </Box>
  );
};
