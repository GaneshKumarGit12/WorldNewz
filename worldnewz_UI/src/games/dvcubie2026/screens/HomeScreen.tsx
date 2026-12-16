import React from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import PersonIcon from "@mui/icons-material/Person";
import SettingsIcon from "@mui/icons-material/Settings";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import TimerOutlinedIcon from "@mui/icons-material/TimerOutlined";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import ArrowForwardIosRoundedIcon from "@mui/icons-material/ArrowForwardIosRounded";
import { Link } from "react-router-dom";
import { PRIMARY_CTA_SX, SCREEN_CONTAINER_SX, TOKENS, actionTileBtnSx } from "../styles";
import { formatCompletionTime, formatCubeValue } from "../utils/format";
import type { LeaderboardScore } from "../hooks/useLeaderboard";
import { IsometricCubeIcon } from "../components/IsometricCubeIcon";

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
        justifyContent: "space-between",
        py: { xs: 1.5, sm: 2.5 },
        px: { xs: 1, sm: 2.5 },
        overflowY: "auto",
      }}
    >
      {/* Hero Dashboard Cover Card */}
      <Box
        sx={{
          width: "100%",
          maxWidth: 560,
          mt: { xs: 5.5, sm: 0.5 },
          p: { xs: 2.2, sm: 3 },
          borderRadius: "22px",
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(168, 85, 247, 0.22) 0%, rgba(11, 13, 28, 0.92) 72%)",
          border: "1px solid rgba(168, 85, 247, 0.42)",
          boxShadow:
            "0 16px 40px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top Accent Shimmer Bar */}
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: "18%",
            right: "18%",
            height: 2,
            background: "linear-gradient(90deg, transparent, #A855F7, #EC4899, transparent)",
          }}
        />

        {/* Brand Emblem + Wordmark */}
        <Box display="flex" flexDirection="column" alignItems="center">
          <Box
            display="flex"
            alignItems="center"
            justifyContent="center"
            gap={0.5}
            mb={0.75}
            sx={{ animation: "dvcubieFloat 3.4s ease-in-out infinite" }}
          >
            <IsometricCubeIcon color="#A855F7" label={2} size={34} />
            <IsometricCubeIcon color="#FBBF24" label={4} labelColor="#422006" size={44} />
            <IsometricCubeIcon color="#EC4899" label={8} size={34} />
          </Box>

          <Box display="flex" alignItems="baseline" justifyContent="center" gap={0.8}>
            <Typography
              variant="h3"
              component="h1"
              sx={{
                fontWeight: 900,
                fontSize: { xs: "2.15rem", sm: "2.75rem" },
                color: "#FFFFFF",
                letterSpacing: "-0.03em",
                lineHeight: 1,
                textShadow: "0 4px 18px rgba(168, 85, 247, 0.35)",
              }}
            >
              CUBES
            </Typography>
            <Typography
              variant="h3"
              component="span"
              sx={{
                fontWeight: 900,
                fontSize: { xs: "2.15rem", sm: "2.75rem" },
                background: "linear-gradient(135deg, #FDE047 0%, #FBBF24 45%, #F97316 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                letterSpacing: "-0.03em",
                lineHeight: 1,
              }}
            >
              2026.io
            </Typography>
          </Box>

          <Typography
            variant="body2"
            sx={{
              color: TOKENS.textSecondary,
              mt: 0.75,
              fontWeight: 600,
              fontSize: { xs: "0.78rem", sm: "0.86rem" },
              letterSpacing: "0.02em",
            }}
          >
            Cube-Merging Snake Arena · vs AI Bots
          </Typography>
        </Box>

        {/* Unified 3-Metric Player Strip: BEST | COINS | CT */}
        <Grid container spacing={1.2} sx={{ mt: 2 }}>
          <Grid size={4}>
            <Box
              sx={{
                py: 1,
                px: 1,
                borderRadius: "13px",
                bgcolor: "rgba(251, 191, 36, 0.08)",
                border: "1px solid rgba(251, 191, 36, 0.25)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Box display="flex" alignItems="center" gap={0.4} mb={0.2}>
                <StarRoundedIcon sx={{ fontSize: 14, color: TOKENS.best }} />
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.66rem", letterSpacing: "0.06em" }}>
                  BEST
                </Typography>
              </Box>
              <Typography
                variant="subtitle1"
                sx={{ color: TOKENS.best, fontWeight: 900, lineHeight: 1.1, fontSize: { xs: "0.98rem", sm: "1.1rem" } }}
              >
                {formatCubeValue(highScore)}
              </Typography>
            </Box>
          </Grid>

          <Grid size={4}>
            <Box
              sx={{
                py: 1,
                px: 1,
                borderRadius: "13px",
                bgcolor: "rgba(16, 185, 129, 0.08)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Box display="flex" alignItems="center" gap={0.4} mb={0.2}>
                <MonetizationOnIcon sx={{ fontSize: 14, color: TOKENS.success }} />
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.66rem", letterSpacing: "0.06em" }}>
                  COINS
                </Typography>
              </Box>
              <Typography
                variant="subtitle1"
                sx={{ color: TOKENS.success, fontWeight: 900, lineHeight: 1.1, fontSize: { xs: "0.98rem", sm: "1.1rem" } }}
              >
                {coins}
              </Typography>
            </Box>
          </Grid>

          <Grid size={4}>
            <Box
              id="dashboard-completed-time"
              title="Completed Time"
              sx={{
                py: 1,
                px: 1,
                borderRadius: "13px",
                bgcolor: "rgba(56, 189, 248, 0.09)",
                border: "1px solid rgba(56, 189, 248, 0.28)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Box display="flex" alignItems="center" gap={0.4} mb={0.2}>
                <TimerOutlinedIcon sx={{ fontSize: 14, color: TOKENS.cyan }} />
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.66rem", letterSpacing: "0.06em" }}>
                  CT
                </Typography>
              </Box>
              <Typography
                variant="subtitle1"
                sx={{
                  color: TOKENS.cyan,
                  fontWeight: 800,
                  lineHeight: 1.1,
                  fontFamily: TOKENS.fontMono,
                  fontVariantNumeric: "tabular-nums",
                  fontSize: { xs: "0.84rem", sm: "0.98rem" },
                }}
              >
                {formatCompletionTime(bestCompletionTimeMs)}
              </Typography>
            </Box>
          </Grid>
        </Grid>

        {/* Global #1 Top Scorer Champion Strip */}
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
            mt: 1.35,
            px: { xs: 1.4, sm: 2 },
            py: 0.9,
            borderRadius: "13px",
            background: "linear-gradient(90deg, rgba(168, 85, 247, 0.14) 0%, rgba(251, 191, 36, 0.1) 100%)",
            border: "1px solid rgba(251, 191, 36, 0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            cursor: "pointer",
            transition: "all 0.16s ease",
            "&:hover": {
              background: "linear-gradient(90deg, rgba(168, 85, 247, 0.22) 0%, rgba(251, 191, 36, 0.16) 100%)",
              borderColor: "rgba(251, 191, 36, 0.55)",
            },
          }}
        >
          <Box display="flex" alignItems="center" gap={0.8} minWidth={0}>
            <EmojiEventsIcon sx={{ fontSize: 18, color: TOKENS.best, flexShrink: 0 }} />
            <Typography
              variant="caption"
              sx={{
                color: TOKENS.textSecondary,
                fontWeight: 700,
                fontSize: "0.68rem",
                letterSpacing: "0.05em",
                flexShrink: 0,
              }}
            >
              TOP SCORER
            </Typography>
            <Typography
              id="dashboard-best-scorer-name"
              variant="body2"
              sx={{
                color: TOKENS.best,
                fontWeight: 800,
                fontSize: { xs: "0.8rem", sm: "0.86rem" },
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {displayTopScorer ? displayTopScorer.username : "—"}
            </Typography>
          </Box>

          <Box display="flex" alignItems="center" gap={1} flexShrink={0}>
            {displayTopScorer && (
              <Typography
                variant="caption"
                sx={{
                  color: TOKENS.accentPink,
                  fontWeight: 800,
                  fontSize: { xs: "0.75rem", sm: "0.8rem" },
                }}
              >
                {formatCubeValue(displayTopScorer.points)}
                {displayTopScorer.points >= 500_000_000 ? " 🥇" : ""}
              </Typography>
            )}
            <Typography
              id="dashboard-best-scorer-ct"
              variant="caption"
              sx={{
                color: TOKENS.cyan,
                fontWeight: 700,
                fontSize: { xs: "0.72rem", sm: "0.78rem" },
                fontFamily: TOKENS.fontMono,
                fontVariantNumeric: "tabular-nums",
                bgcolor: "rgba(11, 13, 28, 0.65)",
                px: 0.9,
                py: 0.25,
                borderRadius: "7px",
                border: "1px solid rgba(56, 189, 248, 0.25)",
              }}
            >
              CT {formatCompletionTime(displayTopScorer?.completionTimeMs)}
            </Typography>
            <ArrowForwardIosRoundedIcon sx={{ fontSize: 12, color: TOKENS.textSecondary }} />
          </Box>
        </Box>
      </Box>

      {/* Primary PLAY ARENA CTA */}
      <Box sx={{ width: "100%", maxWidth: 560, my: { xs: 1.5, sm: 2 } }}>
        <Button
          onClick={onPlay}
          variant="contained"
          fullWidth
          id="home-play-btn"
          startIcon={<PlayArrowRoundedIcon sx={{ fontSize: "2rem !important" }} />}
          sx={{
            ...PRIMARY_CTA_SX,
            height: { xs: 58, sm: 64 },
            fontSize: { xs: "1.25rem", sm: "1.45rem" },
            borderRadius: "18px",
            animation: "dvcubiePulseRing 2.6s ease-in-out infinite",
          }}
        >
          Play Arena
        </Button>
      </Box>

      {/* Secondary Action Tiles Grid */}
      <Grid container spacing={1.3} sx={{ width: "100%", maxWidth: 560 }}>
        <Grid size={6}>
          <Button
            id="home-shop-btn"
            onClick={onOpenShop}
            fullWidth
            startIcon={<ShoppingBagIcon sx={{ fontSize: 18 }} />}
            sx={actionTileBtnSx(TOKENS.accent)}
          >
            Skins & Shop
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-leaderboard-btn"
            onClick={onOpenLeaderboard}
            fullWidth
            startIcon={<EmojiEventsIcon sx={{ fontSize: 18 }} />}
            sx={actionTileBtnSx(TOKENS.accentPink)}
          >
            Leaderboard
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-profile-btn"
            onClick={onOpenProfile}
            fullWidth
            startIcon={<PersonIcon sx={{ fontSize: 18 }} />}
            sx={actionTileBtnSx(TOKENS.cyan)}
          >
            Profile / Medals
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-settings-btn"
            onClick={onOpenSettings}
            fullWidth
            startIcon={<SettingsIcon sx={{ fontSize: 18 }} />}
            sx={actionTileBtnSx(TOKENS.accentLight)}
          >
            Settings
          </Button>
        </Grid>
        <Grid size={12}>
          <Button
            id="home-tutorial-btn"
            onClick={onOpenTutorial}
            fullWidth
            startIcon={<HelpOutlineIcon sx={{ fontSize: 18 }} />}
            sx={{
              ...actionTileBtnSx("#94A3B8"),
              justifyContent: "center",
            }}
          >
            How to Play
          </Button>
        </Grid>
      </Grid>

      {/* Footer Exit Link */}
      <Box mt={1}>
        <Button
          id="home-exit-portal-btn"
          component={Link}
          to="/gaming"
          size="small"
          sx={{
            color: TOKENS.textSecondary,
            textTransform: "none",
            fontWeight: 600,
            fontSize: "0.82rem",
            "&:hover": { color: "#FFFFFF", bgcolor: "rgba(255,255,255,0.06)" },
          }}
        >
          ← Exit to Games Portal
        </Button>
      </Box>
    </Box>
  );
};
