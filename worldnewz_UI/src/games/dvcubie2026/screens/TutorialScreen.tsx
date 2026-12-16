import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import { GLASS_PANEL_SX, PRIMARY_CTA_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";
import { IsometricCubeIcon } from "../components/IsometricCubeIcon";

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
        px: { xs: 1, sm: 2.5 },
        py: 1.5,
        gap: 1.5,
        maxWidth: 640,
        mx: "auto",
      }}
    >
      <Box mt={1}>
        <Typography variant="h5" sx={{ color: "#FFFFFF", fontWeight: 900 }}>
          How to Play
        </Typography>
        <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 600 }}>
          Master cube merges, boosters, and arena combat
        </Typography>
      </Box>

      {/* Cube Merge Visual Guide */}
      <Box sx={GLASS_PANEL_SX}>
        <Typography variant="subtitle2" sx={{ color: "#E2E8F0", mb: 1.25, fontWeight: 800 }}>
          Cube Merge Guide
        </Typography>
        <Box display="flex" justifyContent="center" alignItems="center" gap={1.5}>
          <Box
            sx={{
              bgcolor: "#e2e8f0",
              color: "#1e293b",
              width: 44,
              height: 44,
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              boxShadow: "0 5px 12px rgba(0,0,0,0.35)",
            }}
          >
            2
          </Box>
          <Typography variant="h6" sx={{ color: TOKENS.accent, fontWeight: 900 }}>
            +
          </Typography>
          <Box
            sx={{
              bgcolor: "#e2e8f0",
              color: "#1e293b",
              width: 44,
              height: 44,
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              boxShadow: "0 5px 12px rgba(0,0,0,0.35)",
            }}
          >
            2
          </Box>
          <Typography variant="h6" sx={{ color: TOKENS.success, fontWeight: 900 }}>
            =
          </Typography>
          <Box display="flex" alignItems="center">
            <IsometricCubeIcon color="#fde047" label={4} labelColor="#713f12" size={50} />
          </Box>
        </Box>
        <Typography variant="caption" sx={{ color: TOKENS.textSecondary, display: "block", mt: 1 }}>
          Collect loose cubes to trigger cascading merges. Slice smaller bot tails and dodge larger heads!
        </Typography>
      </Box>

      {/* Booster & Hazard Orbs Legend */}
      <Box sx={GLASS_PANEL_SX}>
        <Typography variant="subtitle2" sx={{ color: "#E2E8F0", mb: 1.25, fontWeight: 800 }}>
          Arena Orbs (Boosters & Hazards)
        </Typography>
        <Box display="flex" justifyContent="center" flexWrap="wrap" gap={1.4}>
          {[
            { label: "1X", desc: "×2 Head & Speed", bg: "#78350f", border: "#f59e0b", text: "#fde68a" },
            { label: "2X", desc: "×4 Head & Speed", bg: "#7c2d12", border: "#f97316", text: "#fdba74" },
            { label: "/1", desc: "÷2 Head & Slow", bg: "#1e3a8a", border: "#3b82f6", text: "#93c5fd" },
            { label: "/2", desc: "÷4 Head & Slow", bg: "#7f1d1d", border: "#ef4444", text: "#fca5a5" },
          ].map((orb) => (
            <Box
              key={orb.label}
              display="flex"
              alignItems="center"
              gap={0.9}
              sx={{
                px: 1.2,
                py: 0.6,
                borderRadius: "10px",
                bgcolor: "rgba(11, 13, 28, 0.7)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  bgcolor: orb.bg,
                  border: `2px solid ${orb.border}`,
                  color: "#fff",
                  fontWeight: 900,
                  fontSize: "0.72rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {orb.label}
              </Box>
              <Typography variant="caption" sx={{ color: orb.text, fontWeight: 700 }}>
                {orb.desc}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Controls Guide */}
      <Box sx={GLASS_PANEL_SX}>
        <Typography variant="subtitle2" sx={{ color: "#E2E8F0", mb: 1.2, fontWeight: 800 }}>
          Steering & Sprint Controls
        </Typography>
        <Box display="flex" justifyContent="center" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
          {["←", "↑", "↓", "→", "WASD", "SPACE"].map((keyLabel) => (
            <Box
              key={keyLabel}
              sx={{
                px: 1.3,
                py: 0.5,
                border: "1px solid rgba(168, 85, 247, 0.35)",
                borderBottomWidth: 3,
                borderRadius: "8px",
                bgcolor: "rgba(21, 17, 46, 0.9)",
                color: "#E2E8F0",
                fontWeight: 800,
                fontSize: "0.76rem",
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

      <Typography variant="body2" sx={{ color: TOKENS.best, fontWeight: 800 }}>
        🏆 Reach 500M to claim the 550M Gold Medal & record your fastest CT!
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
          borderRadius: "15px",
        }}
      >
        Got it →
      </Button>
    </Box>
  );
};
