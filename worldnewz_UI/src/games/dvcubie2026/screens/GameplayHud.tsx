import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import PauseIcon from "@mui/icons-material/Pause";
import SpeedIcon from "@mui/icons-material/Speed";
import type { ArenaRanking, BoosterType } from "../scene/types";
import { TOKENS } from "../styles";
import { formatCompletionTime, formatCubeValue } from "../utils/format";

interface GameplayHudProps {
  gameContainerRef: React.RefObject<HTMLDivElement | null>;
  score: number;
  highScore: number;
  elapsedTimeMs: number;
  boostCooldown: number;
  nextCube: number;
  arenaRankings: ArenaRanking[];
  activeBooster: { type: BoosterType; time: number } | null;
  onPause: () => void;
  onMobileBoostStart: () => void;
  onMobileBoostEnd: () => void;
}

export const GameplayHud: React.FC<GameplayHudProps> = ({
  gameContainerRef,
  score,
  highScore,
  elapsedTimeMs,
  boostCooldown,
  nextCube,
  arenaRankings,
  activeBooster,
  onPause,
  onMobileBoostStart,
  onMobileBoostEnd,
}) => {
  const sprintPct = Math.max(0, Math.min(100, Math.floor(boostCooldown)));

  return (
    <Box sx={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", flexGrow: 1 }}>
      {/* Top HUD Bar */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: { xs: 1, sm: 1.5 },
          px: { xs: 0.75, sm: 1.5 },
          gap: 1,
          zIndex: 100,
        }}
      >
        {/* Left: Pause Button + Current Score */}
        <Box display="flex" alignItems="center" gap={{ xs: 0.75, sm: 1.2 }}>
          <IconButton
            id="hud-pause-btn"
            onClick={onPause}
            sx={{
              color: "#cbd5e1",
              p: { xs: 0.75, sm: 1 },
              border: "1.5px solid rgba(255,255,255,0.16)",
              borderRadius: "10px",
              "&:hover": { borderColor: TOKENS.accent, color: "#fff" },
            }}
            aria-label="Pause game"
          >
            <PauseIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
          </IconButton>
          <Box display="flex" flexDirection="column">
            <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontSize: "0.62rem", fontWeight: 700 }}>
              SCORE
            </Typography>
            <Typography
              variant="h6"
              fontWeight={900}
              sx={{ color: TOKENS.accent, lineHeight: 1.1, fontSize: { xs: "1.05rem", sm: "1.25rem" } }}
            >
              {formatCubeValue(score)}
            </Typography>
          </Box>
        </Box>

        {/* Center: Sprint Meter (visible on BOTH phones & desktop, fixed bgcolor!) */}
        <Box sx={{ width: { xs: 84, sm: 120 } }}>
          <Box display="flex" justifyContent="space-between" mb={0.25}>
            <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontSize: { xs: "0.58rem", sm: "0.65rem" }, fontWeight: 700 }}>
              SPRINT
            </Typography>
            <Typography variant="caption" fontWeight={800} sx={{ color: TOKENS.accentPink, fontSize: { xs: "0.58rem", sm: "0.65rem" } }}>
              {sprintPct}%
            </Typography>
          </Box>
          <Box
            sx={{
              width: "100%",
              height: { xs: 6, sm: 7 },
              bgcolor: "rgba(255,255,255,0.12)",
              borderRadius: 4,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <Box
              sx={{
                width: `${sprintPct}%`,
                height: "100%",
                bgcolor: sprintPct < 15 ? TOKENS.danger : TOKENS.accentPink,
                transition: "width 80ms linear",
              }}
            />
          </Box>
        </Box>

        {/* Right: Live CT Timer + Best Score */}
        <Box display="flex" alignItems="center" gap={{ xs: 1.2, sm: 2 }}>
          <Box display="flex" flexDirection="column" alignItems="flex-end" title="Completed Time">
            <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontSize: "0.62rem", fontWeight: 700 }}>
              CT
            </Typography>
            <Typography
              id="hud-elapsed-time"
              variant="body2"
              fontWeight={800}
              sx={{
                color: "#38bdf8",
                lineHeight: 1.25,
                fontFamily: '"JetBrains Mono", monospace',
                fontVariantNumeric: "tabular-nums",
                fontSize: { xs: "0.78rem", sm: "0.95rem" },
              }}
            >
              {formatCompletionTime(elapsedTimeMs)}
            </Typography>
          </Box>
          <Box display="flex" flexDirection="column" alignItems="flex-end">
            <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontSize: "0.62rem", fontWeight: 700 }}>
              BEST
            </Typography>
            <Typography
              variant="h6"
              fontWeight={900}
              sx={{ color: TOKENS.best, lineHeight: 1.1, fontSize: { xs: "1.05rem", sm: "1.25rem" } }}
            >
              {formatCubeValue(highScore)}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Phaser Game Mount Viewport */}
      <Box
        sx={{
          flexGrow: 1,
          position: "relative",
          borderRadius: { xs: "16px", sm: "22px" },
          border: "2px solid rgba(168, 85, 247, 0.35)",
          boxShadow: "0 0 32px rgba(168, 85, 247, 0.2)",
          bgcolor: TOKENS.arena,
          overflow: "hidden",
          height: "100%",
          width: "100%",
        }}
      >
        <div
          ref={gameContainerRef}
          id="phaser-dvcubie-io-canvas"
          style={{ width: "100%", height: "100%", touchAction: "none" }}
        />

        {/* Active Booster Overlay (Top-Left) */}
        {activeBooster && activeBooster.time > 0 && (
          <Box
            sx={{
              position: "absolute",
              top: { xs: 10, sm: 14 },
              left: { xs: 10, sm: 14 },
              zIndex: 1000,
              pointerEvents: "none",
              bgcolor: activeBooster.type.startsWith("/")
                ? "rgba(185, 28, 28, 0.9)"
                : "rgba(217, 119, 6, 0.9)",
              border: activeBooster.type.startsWith("/")
                ? "1.5px solid #f87171"
                : "1.5px solid #fbbf24",
              borderRadius: "12px",
              px: { xs: 1, sm: 1.5 },
              py: { xs: 0.5, sm: 0.75 },
              textAlign: "center",
              boxShadow: "0 4px 15px rgba(0,0,0,0.5)",
              minWidth: { xs: 84, sm: 106 },
            }}
          >
            <Typography variant="caption" sx={{ color: "#fff", display: "block", mb: 0.3, fontSize: "0.58rem", fontWeight: 800 }}>
              {activeBooster.type.startsWith("/") ? "⚠️ SLOW / DIV" : "⚡ BOOSTER"}
            </Typography>
            <Box
              sx={{
                borderRadius: "6px",
                bgcolor: "rgba(0,0,0,0.28)",
                px: 0.8,
                py: 0.25,
              }}
            >
              <Typography variant="body2" fontWeight={900} sx={{ color: "#fff", fontSize: { xs: "0.75rem", sm: "0.85rem" } }}>
                {activeBooster.type} ({activeBooster.time.toFixed(1)}s)
              </Typography>
            </Box>
          </Box>
        )}

        {/* Next Cube Preview Overlay (Top-Right, compact on phones) */}
        <Box
          sx={{
            position: "absolute",
            top: { xs: 10, sm: 14 },
            right: { xs: 10, sm: 14 },
            zIndex: 1000,
            pointerEvents: "none",
            bgcolor: "rgba(21, 17, 46, 0.88)",
            border: `1.5px solid ${TOKENS.accent}`,
            borderRadius: { xs: "10px", sm: "12px" },
            px: { xs: 1, sm: 1.5 },
            py: { xs: 0.5, sm: 0.75 },
            textAlign: "center",
            boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
          }}
        >
          <Typography
            variant="caption"
            sx={{ color: TOKENS.textSecondary, display: "block", mb: 0.35, fontSize: { xs: "0.55rem", sm: "0.62rem" }, fontWeight: 800 }}
          >
            NEXT
          </Typography>
          <Box
            sx={{
              width: { xs: 28, sm: 34 },
              height: { xs: 28, sm: 34 },
              borderRadius: "7px",
              background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 8px rgba(168, 85, 247, 0.5)",
              mx: "auto",
            }}
          >
            <Typography variant="body2" fontWeight={900} sx={{ color: "#fff", fontSize: { xs: "0.75rem", sm: "0.88rem" } }}>
              {nextCube}
            </Typography>
          </Box>
        </Box>

        {/* In-Game Mini Leaderboard (Top-Right below Next Cube, compact on phones) */}
        <Box
          sx={{
            position: "absolute",
            top: { xs: 74, sm: 92 },
            right: { xs: 10, sm: 14 },
            zIndex: 1000,
            pointerEvents: "none",
            bgcolor: "rgba(11, 13, 28, 0.78)",
            backdropFilter: "blur(6px)",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            borderRadius: { xs: "10px", sm: "12px" },
            p: { xs: 0.85, sm: 1.25 },
            width: { xs: 112, sm: 148 },
            boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: TOKENS.textSecondary,
              display: "block",
              mb: 0.5,
              fontSize: { xs: "0.52rem", sm: "0.6rem" },
              fontWeight: 800,
              textAlign: "center",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
              pb: 0.35,
            }}
          >
            ARENA TOP 5 · BOTS
          </Typography>
          <Box display="flex" flexDirection="column" gap={0.35}>
            {arenaRankings.slice(0, 5).map((entry, idx) => {
              const isSelf = entry.isPlayer;
              return (
                <Box key={`${entry.isPlayer ? "self" : "bot"}_${entry.name}`} display="flex" justifyContent="space-between" alignItems="center" gap={0.5}>
                  <Typography
                    variant="caption"
                    fontWeight={isSelf ? 800 : 500}
                    sx={{
                      color: isSelf ? TOKENS.best : "#cbd5e1",
                      fontSize: { xs: "0.55rem", sm: "0.62rem" },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      maxWidth: { xs: 64, sm: 88 },
                    }}
                  >
                    {idx + 1}. {isSelf ? "You" : entry.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    fontWeight={800}
                    sx={{ color: isSelf ? TOKENS.best : TOKENS.accentPink, fontSize: { xs: "0.55rem", sm: "0.62rem" } }}
                  >
                    {formatCubeValue(entry.score)}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Speed Boost Button on Mobile/Touch overlay */}
        <Box
          sx={{
            position: "absolute",
            bottom: 18,
            right: 18,
            zIndex: 1000,
            display: { xs: "block", md: "none" },
          }}
        >
          <Button
            id="mobile-sprint-button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onMobileBoostStart();
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              onMobileBoostEnd();
            }}
            onTouchCancel={onMobileBoostEnd}
            onMouseDown={onMobileBoostStart}
            onMouseUp={onMobileBoostEnd}
            onMouseLeave={onMobileBoostEnd}
            aria-label="Sprint boost"
            sx={{
              width: 68,
              height: 68,
              borderRadius: "50%",
              minWidth: 0,
              background:
                sprintPct < 10
                  ? "rgba(239, 68, 68, 0.55)"
                  : "linear-gradient(135deg, #ec4899, #8b5cf6)",
              boxShadow: "0 6px 20px rgba(236, 72, 153, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SpeedIcon sx={{ fontSize: 32, color: "#fff" }} />
          </Button>
        </Box>
      </Box>
    </Box>
  );
};
