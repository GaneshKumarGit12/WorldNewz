import React from "react";
import Box from "@mui/material/Box";
import { GAME_THEMES, type GameThemeId } from "../themes";

interface FestiveBackdropProps {
  themeId: GameThemeId;
  enabled: boolean;
  isPlaying: boolean;
}

const PARTICLES = [
  { left: "4%", size: 5, duration: 9.5, delay: 0.2 },
  { left: "10%", size: 4, duration: 12.2, delay: 2.1 },
  { left: "16%", size: 6, duration: 10.4, delay: 4.5 },
  { left: "23%", size: 4, duration: 13.0, delay: 1.0 },
  { left: "29%", size: 5, duration: 8.8, delay: 3.4 },
  { left: "36%", size: 7, duration: 11.5, delay: 0.7 },
  { left: "43%", size: 4, duration: 10.1, delay: 5.2 },
  { left: "50%", size: 5, duration: 12.8, delay: 2.6 },
  { left: "57%", size: 6, duration: 9.2, delay: 4.0 },
  { left: "64%", size: 4, duration: 11.9, delay: 1.5 },
  { left: "71%", size: 5, duration: 10.7, delay: 3.1 },
  { left: "77%", size: 7, duration: 13.4, delay: 0.4 },
  { left: "84%", size: 4, duration: 9.8, delay: 2.9 },
  { left: "90%", size: 5, duration: 11.2, delay: 4.8 },
  { left: "95%", size: 6, duration: 10.0, delay: 1.9 },
];

export const FestiveBackdrop: React.FC<FestiveBackdropProps> = ({
  themeId,
  enabled,
  isPlaying,
}) => {
  const theme = GAME_THEMES[themeId];
  if (!enabled || theme.ambientMode === "none") {
    return null;
  }

  const isSnow = theme.ambientMode === "snow";
  const bulbCount = 12;

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 1,
      }}
    >
      {/* Decorative Festive String Lights along top edge (menus & overlays only) */}
      {!isPlaying && theme.lightsColors.length > 0 && (
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 26,
            display: "flex",
            justifyContent: "space-around",
            alignItems: "flex-start",
            px: { xs: 2, sm: 5 },
          }}
        >
          {/* Subtle top festive wire */}
          <Box
            sx={{
              position: "absolute",
              top: 4,
              left: 0,
              right: 0,
              height: "1.5px",
              bgcolor: "rgba(255, 255, 255, 0.14)",
            }}
          />
          {Array.from({ length: bulbCount }).map((_, idx) => {
            const color = theme.lightsColors[idx % theme.lightsColors.length];
            const drop = idx % 2 === 0 ? 5 : 9;
            return (
              <Box
                key={idx}
                className="dvcubie-festive-anim"
                sx={{
                  mt: `${drop}px`,
                  width: 8,
                  height: 11,
                  borderRadius: "50% 50% 55% 55%",
                  bgcolor: color,
                  boxShadow: `0 0 10px ${color}, 0 0 18px ${color}88`,
                  animation: `dvcubieTwinkle ${2.2 + (idx % 4) * 0.45}s ease-in-out ${(idx % 5) * 0.35}s infinite`,
                }}
              />
            );
          })}
        </Box>
      )}

      {/* Gentle Snowfall (Christmas) or Champagne Starlight (NY 2027) on menus/dashboards */}
      {!isPlaying &&
        PARTICLES.map((p, idx) => (
          <Box
            key={idx}
            className="dvcubie-festive-anim"
            sx={{
              position: "absolute",
              top: -16,
              left: p.left,
              width: p.size,
              height: p.size,
              borderRadius: isSnow ? "50%" : "2px",
              bgcolor: isSnow
                ? "rgba(224, 242, 254, 0.85)"
                : idx % 2 === 0
                  ? "rgba(253, 224, 71, 0.85)"
                  : "rgba(192, 132, 252, 0.8)",
              boxShadow: isSnow
                ? "0 0 6px rgba(186, 230, 253, 0.7)"
                : "0 0 8px rgba(251, 191, 36, 0.75)",
              animation: `dvcubieSnowFall ${p.duration}s linear ${p.delay}s infinite`,
            }}
          />
        ))}
    </Box>
  );
};
