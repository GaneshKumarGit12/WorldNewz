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

const NEXT_CUBE_BADGE_COLORS: Record<number, { bg: string; text: string }> = {
  2: { bg: "#e2e8f0", text: "#1e293b" },
  4: { bg: "#fde047", text: "#713f12" },
  8: { bg: "#fb923c", text: "#ffffff" },
  16: { bg: "#f43f5e", text: "#ffffff" },
};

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
  const nextStyle = NEXT_CUBE_BADGE_COLORS[nextCube] ?? { bg: TOKENS.accent, text: "#ffffff" };

  return (
    <Box sx={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", flexGrow: 1 }}>
      {/* Sleek V2 Top Telemetry Bar */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: { xs: 1, sm: 1.25 },
          px: { xs: 1, sm: 1.75 },
          py: { xs: 0.75, sm: 1 },
          borderRadius: "16px",
          bgcolor: "rgba(11, 13, 28, 0.82)",
          border: `1px solid ${TOKENS.borderSubtle}`,
          boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.06)",
          gap: 1,
          zIndex: 100,
        }}
      >
        {/* Left: Pause Button + Score */}
        <Box display="flex" alignItems="center" gap={{ xs: 0.9, sm: 1.4 }}>
          <IconButton
            id="hud-pause-btn"
            onClick={onPause}
            sx={{
              color: "#E2E8F0",
              p: { xs: 0.75, sm: 0.9 },
              bgcolor: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              borderRadius: "11px",
              "&:hover": {
                borderColor: TOKENS.accent,
                bgcolor: "rgba(168, 85, 247, 0.18)",
                color: "#fff",
              },
            }}
            aria-label="Pause game"
          >
            <PauseIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
          </IconButton>
          <Box display="flex" flexDirection="column">
            <Typography
              variant="caption"
              sx={{ color: TOKENS.textSecondary, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.06em" }}
            >
              SCORE
            </Typography>
            <Typography
              variant="h6"
              sx={{ color: TOKENS.accentLight, fontWeight: 900, lineHeight: 1.05, fontSize: { xs: "1.05rem", sm: "1.3rem" } }}
            >
              {formatCubeValue(score)}
            </Typography>
          </Box>
        </Box>

        {/* Center: Sprint Energy Meter (visible on BOTH phones & desktop) */}
        <Box sx={{ width: { xs: 88, sm: 140 } }}>
          <Box display="flex" justifyContent="space-between" mb={0.3}>
            <Typography
              variant="caption"
              sx={{ color: TOKENS.textSecondary, fontSize: { xs: "0.58rem", sm: "0.64rem" }, fontWeight: 700, letterSpacing: "0.05em" }}
            >
              SPRINT
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: sprintPct < 15 ? TOKENS.danger : TOKENS.accentPink,
                fontWeight: 800,
                fontSize: { xs: "0.58rem", sm: "0.64rem" },
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {sprintPct}%
            </Typography>
          </Box>
          <Box
            sx={{
              width: "100%",
              height: { xs: 7, sm: 8 },
              bgcolor: "rgba(255, 255, 255, 0.08)",
              borderRadius: 99,
              overflow: "hidden",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <Box
              sx={{
                width: `${sprintPct}%`,
                height: "100%",
                background:
                  sprintPct < 15
                    ? TOKENS.danger
                    : "linear-gradient(90deg, #A855F7 0%, #EC4899 100%)",
                boxShadow: sprintPct < 15 ? "none" : "0 0 10px rgba(236, 72, 153, 0.55)",
                borderRadius: 99,
                transition: "width 80ms linear",
              }}
            />
          </Box>
        </Box>

        {/* Right: Live CT Stopwatch + Best Score */}
        <Box display="flex" alignItems="center" gap={{ xs: 1.2, sm: 2.2 }}>
          <Box display="flex" flexDirection="column" alignItems="flex-end" title="Completed Time">
            <Typography
              variant="caption"
              sx={{ color: TOKENS.textSecondary, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.06em" }}
            >
              CT
            </Typography>
            <Typography
              id="hud-elapsed-time"
              variant="body2"
              sx={{
                color: TOKENS.cyan,
                fontWeight: 800,
                lineHeight: 1.2,
                fontFamily: TOKENS.fontMono,
                fontVariantNumeric: "tabular-nums",
                fontSize: { xs: "0.78rem", sm: "0.95rem" },
              }}
            >
              {formatCompletionTime(elapsedTimeMs)}
            </Typography>
          </Box>
          <Box display="flex" flexDirection="column" alignItems="flex-end">
            <Typography
              variant="caption"
              sx={{ color: TOKENS.textSecondary, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.06em" }}
            >
              BEST
            </Typography>
            <Typography
              variant="h6"
              sx={{ color: TOKENS.best, fontWeight: 900, lineHeight: 1.05, fontSize: { xs: "1.05rem", sm: "1.3rem" } }}
            >
              {formatCubeValue(highScore)}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Phaser Arena Viewport */}
      <Box
        sx={{
          flexGrow: 1,
          position: "relative",
          borderRadius: { xs: "16px", sm: "20px" },
          border: "1.5px solid rgba(168, 85, 247, 0.35)",
          boxShadow: "inset 0 0 28px rgba(0, 0, 0, 0.55), 0 0 24px rgba(168, 85, 247, 0.14)",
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

        {/* Active Booster Pill (Top-Left) */}
        {activeBooster && activeBooster.time > 0 && (
          <Box
            sx={{
              position: "absolute",
              top: { xs: 10, sm: 14 },
              left: { xs: 10, sm: 14 },
              zIndex: 1000,
              pointerEvents: "none",
              bgcolor: activeBooster.type.startsWith("/")
                ? "rgba(153, 27, 27, 0.92)"
                : "rgba(180, 83, 9, 0.92)",
              backdropFilter: "blur(8px)",
              border: activeBooster.type.startsWith("/")
                ? "1.5px solid #f87171"
                : "1.5px solid #fbbf24",
              borderRadius: "13px",
              px: { xs: 1.1, sm: 1.5 },
              py: { xs: 0.55, sm: 0.75 },
              textAlign: "center",
              boxShadow: "0 8px 20px rgba(0, 0, 0, 0.45)",
              minWidth: { xs: 88, sm: 110 },
            }}
          >
            <Typography
              variant="caption"
              sx={{ color: "#FEF3C7", display: "block", mb: 0.25, fontSize: "0.58rem", fontWeight: 800, letterSpacing: "0.05em" }}
            >
              {activeBooster.type.startsWith("/") ? "⚠️ SLOW / DIV" : "⚡ BOOSTER"}
            </Typography>
            <Box sx={{ borderRadius: "7px", bgcolor: "rgba(0,0,0,0.3)", px: 0.9, py: 0.2 }}>
              <Typography
                variant="body2"
                sx={{
                  color: "#fff",
                  fontWeight: 900,
                  fontSize: { xs: "0.75rem", sm: "0.86rem" },
                  fontFamily: TOKENS.fontMono,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {activeBooster.type} · {activeBooster.time.toFixed(1)}s
              </Typography>
            </Box>
          </Box>
        )}

        {/* Next Cube Preview (Top-Right, compact on phones) */}
        <Box
          sx={{
            position: "absolute",
            top: { xs: 10, sm: 14 },
            right: { xs: 10, sm: 14 },
            zIndex: 1000,
            pointerEvents: "none",
            bgcolor: "rgba(21, 17, 46, 0.88)",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(168, 85, 247, 0.5)",
            borderRadius: "12px",
            px: { xs: 1, sm: 1.4 },
            py: { xs: 0.55, sm: 0.7 },
            textAlign: "center",
            boxShadow: "0 6px 18px rgba(0, 0, 0, 0.45)",
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: TOKENS.textSecondary,
              display: "block",
              mb: 0.35,
              fontSize: { xs: "0.54rem", sm: "0.6rem" },
              fontWeight: 800,
              letterSpacing: "0.06em",
            }}
          >
            NEXT
          </Typography>
          <Box
            sx={{
              width: { xs: 28, sm: 34 },
              height: { xs: 28, sm: 34 },
              borderRadius: "8px",
              bgcolor: nextStyle.bg,
              color: nextStyle.text,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 3px 10px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.4)",
              mx: "auto",
            }}
          >
            <Typography variant="body2" sx={{ color: "inherit", fontWeight: 900, fontSize: { xs: "0.78rem", sm: "0.9rem" } }}>
              {nextCube}
            </Typography>
          </Box>
        </Box>

        {/* Arena Top 5 Bots Mini-Leaderboard (Top-Right below Next Cube) */}
        <Box
          sx={{
            position: "absolute",
            top: { xs: 76, sm: 92 },
            right: { xs: 10, sm: 14 },
            zIndex: 1000,
            pointerEvents: "none",
            bgcolor: "rgba(11, 13, 28, 0.82)",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            borderRadius: "12px",
            p: { xs: 0.85, sm: 1.15 },
            width: { xs: 114, sm: 152 },
            boxShadow: "0 6px 18px rgba(0, 0, 0, 0.45)",
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: TOKENS.textSecondary,
              display: "block",
              mb: 0.55,
              fontSize: { xs: "0.52rem", sm: "0.58rem" },
              fontWeight: 800,
              letterSpacing: "0.06em",
              textAlign: "center",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              pb: 0.4,
            }}
          >
            ARENA TOP 5 · BOTS
          </Typography>
          <Box display="flex" flexDirection="column" gap={0.35}>
            {arenaRankings.slice(0, 5).map((entry, idx) => {
              const isSelf = entry.isPlayer;
              return (
                <Box
                  key={`${entry.isPlayer ? "self" : "bot"}_${entry.name}`}
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  gap={0.5}
                  sx={{
                    px: 0.5,
                    py: 0.15,
                    borderRadius: "6px",
                    bgcolor: isSelf ? "rgba(168, 85, 247, 0.2)" : "transparent",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: isSelf ? 800 : 500,
                      color: isSelf ? TOKENS.best : "#CBD5E1",
                      fontSize: { xs: "0.56rem", sm: "0.64rem" },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      maxWidth: { xs: 62, sm: 90 },
                    }}
                  >
                    {idx + 1}. {isSelf ? "You" : entry.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      color: isSelf ? TOKENS.best : TOKENS.accentPink,
                      fontSize: { xs: "0.56rem", sm: "0.64rem" },
                    }}
                  >
                    {formatCubeValue(entry.score)}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Mobile Speed Boost Button */}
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
                  : "linear-gradient(135deg, #A855F7 0%, #EC4899 100%)",
              border: "2px solid rgba(255, 255, 255, 0.25)",
              boxShadow: "0 8px 22px rgba(168, 85, 247, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              "&:active": { transform: "scale(0.94)" },
            }}
          >
            <SpeedIcon sx={{ fontSize: 32, color: "#fff" }} />
          </Button>
        </Box>
      </Box>
    </Box>
  );
};
