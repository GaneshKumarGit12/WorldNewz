import React from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import PersonIcon from "@mui/icons-material/Person";
import SettingsIcon from "@mui/icons-material/Settings";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { Link } from "react-router-dom";
import { PRIMARY_CTA_SX, SCREEN_CONTAINER_SX, TOKENS, outlinedActionBtnSx } from "../styles";
import { formatCompletionTime, formatCubeValue } from "../utils/format";
import type { LeaderboardScore } from "../hooks/useLeaderboard";

interface HomeScreenProps {
  highScore: number;
  coins: number;
  bestCompletionTimeMs: number | null;
  topScorer: LeaderboardScore | null;
  bestScorerName: string;
  onPlay: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  highScore,
  coins,
  bestCompletionTimeMs,
  topScorer,
  bestScorerName,
  onPlay,
  onOpenShop,
  onOpenLeaderboard,
  onOpenProfile,
  onOpenSettings,
  onOpenTutorial,
}) => {
  const localBestEntry: LeaderboardScore | null =
    bestScorerName && highScore > 0
      ? {
          id: 0,
          username: bestScorerName,
          points: highScore,
          completionTimeMs: bestCompletionTimeMs,
          createdAt: "",
        }
      : null;

  const isLocalBetterThanTop = (local: LeaderboardScore, remote: LeaderboardScore): boolean => {
    if (local.points !== remote.points) return local.points > remote.points;
    const localCt = local.completionTimeMs && local.completionTimeMs > 0 ? local.completionTimeMs : null;
    const remoteCt = remote.completionTimeMs && remote.completionTimeMs > 0 ? remote.completionTimeMs : null;
    if (localCt !== null && remoteCt === null) return true;
    if (localCt !== null && remoteCt !== null) return localCt < remoteCt;
    return false;
  };

  const displayTopScorer =
    topScorer && localBestEntry
      ? isLocalBetterThanTop(localBestEntry, topScorer)
        ? localBestEntry
        : topScorer
      : topScorer ?? localBestEntry;

  return (
    <Box
      sx={{
        ...SCREEN_CONTAINER_SX,
        textAlign: "center",
        alignItems: "center",
        py: { xs: 2, sm: 3 },
        px: { xs: 1, sm: 2 },
      }}
    >
      {/* Title / Logo */}
      <Box
        sx={{
          background: "rgba(11, 13, 28, 0.72)",
          border: `2.5px solid ${TOKENS.accentPink}`,
          borderRadius: "24px",
          px: { xs: 3.5, sm: 5 },
          py: { xs: 2.2, sm: 3 },
          boxShadow: "0 0 36px rgba(236, 72, 153, 0.35)",
          mt: { xs: 2, sm: 1 },
        }}
      >
        <Typography
          variant="h3"
          component="h1"
          fontWeight={900}
          sx={{ color: "#ffffff", letterSpacing: "-0.04em", lineHeight: 1 }}
        >
          CUBES
        </Typography>
        <Typography
          variant="h4"
          fontWeight={900}
          sx={{
            background: "linear-gradient(to right, #fbbf24, #f59e0b)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            letterSpacing: "-0.02em",
            lineHeight: 1.15,
          }}
        >
          2026.io
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: TOKENS.textSecondary, display: "block", mt: 0.75, fontWeight: 600 }}
        >
          Cube-Merging Snake Arena · vs AI Bots
        </Typography>
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          flexWrap="wrap"
          gap={{ xs: 1.2, sm: 2 }}
          mt={1.75}
        >
          <Box
            sx={{
              px: 1.4,
              py: 0.55,
              borderRadius: "10px",
              bgcolor: "rgba(251, 191, 36, 0.1)",
              border: "1px solid rgba(251, 191, 36, 0.28)",
            }}
          >
            <Typography variant="caption" sx={{ color: TOKENS.best, fontWeight: 800 }}>
              BEST: {formatCubeValue(highScore)}
            </Typography>
          </Box>
          <Box
            sx={{
              px: 1.4,
              py: 0.55,
              borderRadius: "10px",
              bgcolor: "rgba(16, 185, 129, 0.1)",
              border: "1px solid rgba(16, 185, 129, 0.28)",
            }}
          >
            <Typography variant="caption" sx={{ color: TOKENS.success, fontWeight: 800 }}>
              COINS: {coins}
            </Typography>
          </Box>
          <Box
            id="dashboard-completed-time"
            title="Completed Time"
            sx={{
              px: 1.4,
              py: 0.55,
              borderRadius: "10px",
              bgcolor: "rgba(56, 189, 248, 0.12)",
              border: "1px solid rgba(56, 189, 248, 0.32)",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                color: "#38bdf8",
                fontWeight: 800,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              CT: {formatCompletionTime(bestCompletionTimeMs)}
            </Typography>
          </Box>
        </Box>

        {/* Global #1 Best Scorer (Name + Score + CT) */}
        <Box
          id="dashboard-best-scorer"
          role="button"
          tabIndex={0}
          onClick={onOpenLeaderboard}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenLeaderboard();
            }
          }}
          title="View Global Leaderboard"
          sx={{
            mt: 1.5,
            px: { xs: 1.4, sm: 2 },
            py: 0.75,
            borderRadius: "12px",
            bgcolor: "rgba(168, 85, 247, 0.1)",
            border: "1px solid rgba(251, 191, 36, 0.28)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: { xs: 0.7, sm: 1 },
            maxWidth: "100%",
            cursor: "pointer",
            transition: "all 0.15s ease",
            "&:hover": {
              bgcolor: "rgba(168, 85, 247, 0.18)",
              borderColor: "rgba(251, 191, 36, 0.55)",
            },
          }}
        >
          <EmojiEventsIcon sx={{ fontSize: 16, color: TOKENS.best }} />
          <Typography
            variant="caption"
            sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.7rem", letterSpacing: "0.02em" }}
          >
            TOP SCORER:
          </Typography>
          <Typography
            id="dashboard-best-scorer-name"
            variant="caption"
            sx={{
              color: TOKENS.best,
              fontWeight: 900,
              fontSize: "0.75rem",
              maxWidth: { xs: 130, sm: 180 },
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {displayTopScorer ? displayTopScorer.username : "—"}
          </Typography>
          {displayTopScorer && (
            <>
              <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.28)", fontWeight: 700 }}>
                ·
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: TOKENS.accentPink, fontWeight: 800, fontSize: "0.74rem" }}
              >
                {formatCubeValue(displayTopScorer.points)}
                {displayTopScorer.points >= 500_000_000 ? " 🥇" : ""}
              </Typography>
            </>
          )}
          <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.28)", fontWeight: 700 }}>
            ·
          </Typography>
          <Typography
            id="dashboard-best-scorer-ct"
            variant="caption"
            sx={{
              color: "#38bdf8",
              fontWeight: 800,
              fontSize: "0.74rem",
              fontFamily: '"JetBrains Mono", monospace',
              fontVariantNumeric: "tabular-nums",
            }}
          >
            CT: {formatCompletionTime(displayTopScorer?.completionTimeMs)}
          </Typography>
        </Box>
      </Box>

      {/* Primary PLAY Button */}
      <Button
        onClick={onPlay}
        variant="contained"
        id="home-play-btn"
        sx={{
          ...PRIMARY_CTA_SX,
          height: { xs: 62, sm: 70 },
          px: { xs: 5, sm: 7 },
          fontSize: { xs: "1.45rem", sm: "1.7rem" },
          borderRadius: "20px",
          my: 2,
        }}
      >
        Play Arena
      </Button>

      {/* Secondary Buttons Grid */}
      <Grid container spacing={1.5} sx={{ width: "100%", maxWidth: 520 }}>
        <Grid size={6}>
          <Button
            id="home-shop-btn"
            onClick={onOpenShop}
            fullWidth
            variant="outlined"
            startIcon={<ShoppingBagIcon />}
            sx={outlinedActionBtnSx(TOKENS.accent)}
          >
            Skins & Shop
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-leaderboard-btn"
            onClick={onOpenLeaderboard}
            fullWidth
            variant="outlined"
            startIcon={<EmojiEventsIcon />}
            sx={outlinedActionBtnSx(TOKENS.accentPink)}
          >
            Leaderboard
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-profile-btn"
            onClick={onOpenProfile}
            fullWidth
            variant="outlined"
            startIcon={<PersonIcon />}
            sx={outlinedActionBtnSx("#3b82f6")}
          >
            Profile / Medals
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-settings-btn"
            onClick={onOpenSettings}
            fullWidth
            variant="outlined"
            startIcon={<SettingsIcon />}
            sx={outlinedActionBtnSx(TOKENS.accent)}
          >
            Settings
          </Button>
        </Grid>
        <Grid size={12}>
          <Button
            id="home-tutorial-btn"
            onClick={onOpenTutorial}
            fullWidth
            variant="outlined"
            startIcon={<HelpOutlineIcon />}
            sx={outlinedActionBtnSx("#cbd5e1")}
          >
            How to Play
          </Button>
        </Grid>
      </Grid>

      {/* Back to games list link */}
      <Box mt={1}>
        <Button
          id="home-exit-portal-btn"
          component={Link}
          to="/gaming"
          sx={{ color: "#94a3b8", textTransform: "none", fontWeight: 600 }}
        >
          Exit to Games Portal
        </Button>
      </Box>
    </Box>
  );
};
