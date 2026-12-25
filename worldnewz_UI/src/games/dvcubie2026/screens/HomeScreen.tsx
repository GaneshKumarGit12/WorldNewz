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
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import { Link } from "react-router-dom";
import { PRIMARY_CTA_SX, SCREEN_CONTAINER_SX, TOKENS, actionTileBtnSx } from "../styles";
import { GAME_THEMES, THEME_LIST, type GameThemeId } from "../themes";
import { formatCompletionTime, formatCubeValue } from "../utils/format";
import type { LeaderboardScore } from "../hooks/useLeaderboard";
import { IsometricCubeIcon } from "../components/IsometricCubeIcon";

interface HomeScreenProps {
  themeId: GameThemeId;
  highScore: number;
  coins: number;
  bestCompletionTimeMs: number | null;
  topScorer: LeaderboardScore | null;
  bestScorerName: string;
  onSelectTheme: (theme: GameThemeId) => void;
  onPlay: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  onOpenShare: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  themeId,
  highScore,
  coins,
  bestCompletionTimeMs,
  topScorer,
  bestScorerName,
  onSelectTheme,
  onPlay,
  onOpenShop,
  onOpenLeaderboard,
  onOpenProfile,
  onOpenSettings,
  onOpenTutorial,
  onOpenShare,
}) => {
  const theme = GAME_THEMES[themeId];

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

  const emblemCubes =
    themeId === "christmas"
      ? [
          { color: "#DC2626", label: 2, labelColor: "#FFFFFF", size: 32 },
          { color: "#FBBF24", label: 2027, labelColor: "#422006", size: 42 },
          { color: "#10B981", label: 4, labelColor: "#FFFFFF", size: 32 },
        ]
      : themeId === "newyear2027"
        ? [
            { color: "#7C3AED", label: 2, labelColor: "#FFFFFF", size: 32 },
            { color: "#FDE047", label: 2027, labelColor: "#312E81", size: 42 },
            { color: "#F59E0B", label: 8, labelColor: "#FFFFFF", size: 32 },
          ]
        : [
            { color: "#A855F7", label: 2, labelColor: "#FFFFFF", size: 32 },
            { color: "#FBBF24", label: 4, labelColor: "#422006", size: 42 },
            { color: "#EC4899", label: 8, labelColor: "#FFFFFF", size: 32 },
          ];

  return (
    <Box
      sx={{
        ...SCREEN_CONTAINER_SX,
        textAlign: "center",
        alignItems: "center",
        justifyContent: "space-between",
        py: { xs: 1.2, sm: 2 },
        px: { xs: 1, sm: 2.5 },
        overflowY: "auto",
        position: "relative",
        zIndex: 2,
      }}
    >
      {/* Hero Dashboard Cover Card */}
      <Box
        sx={{
          width: "100%",
          maxWidth: 570,
          mt: { xs: 5.5, sm: 1.5 },
          p: { xs: 2, sm: 2.6 },
          borderRadius: "22px",
          background: theme.coverGradient,
          border: `1px solid ${theme.borderGlow}`,
          boxShadow:
            "0 16px 40px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top Accent Shimmer Bar */}
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: "12%",
            right: "12%",
            height: 2.5,
            background: theme.shimmerGradient,
          }}
        />

        {/* Festive Greeting Ribbon */}
        {theme.greeting && (
          <Box
            id="festive-greeting-banner"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              px: { xs: 1.4, sm: 2 },
              py: 0.45,
              mb: 1.1,
              borderRadius: "999px",
              background:
                themeId === "christmas"
                  ? "linear-gradient(90deg, rgba(239, 68, 68, 0.24) 0%, rgba(251, 191, 36, 0.22) 50%, rgba(16, 185, 129, 0.24) 100%)"
                  : "linear-gradient(90deg, rgba(253, 224, 71, 0.2) 0%, rgba(168, 85, 247, 0.24) 100%)",
              border: "1px solid rgba(251, 191, 36, 0.42)",
              boxShadow: "0 4px 14px rgba(0, 0, 0, 0.25)",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                color: "#FEF3C7",
                fontWeight: 800,
                fontSize: { xs: "0.68rem", sm: "0.76rem" },
                letterSpacing: "0.02em",
              }}
            >
              {theme.greeting}
            </Typography>
          </Box>
        )}

        {/* Brand Emblem + Wordmark */}
        <Box display="flex" flexDirection="column" alignItems="center">
          <Box
            display="flex"
            alignItems="center"
            justifyContent="center"
            gap={0.5}
            mb={0.5}
            sx={{ animation: "dvcubieFloat 3.4s ease-in-out infinite" }}
          >
            {emblemCubes.map((cube, i) => (
              <IsometricCubeIcon
                key={i}
                color={cube.color}
                label={cube.label}
                labelColor={cube.labelColor}
                size={cube.size}
              />
            ))}
          </Box>

          <Box display="flex" alignItems="baseline" justifyContent="center" gap={0.8}>
            <Typography
              variant="h3"
              component="h1"
              sx={{
                fontWeight: 900,
                fontSize: { xs: "2rem", sm: "2.65rem" },
                color: "#FFFFFF",
                letterSpacing: "-0.03em",
                lineHeight: 1,
                textShadow: `0 4px 18px ${theme.borderGlow}`,
              }}
            >
              CUBES
            </Typography>
            <Typography
              variant="h3"
              component="span"
              sx={{
                fontWeight: 900,
                fontSize: { xs: "2rem", sm: "2.65rem" },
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
              mt: 0.6,
              fontWeight: 600,
              fontSize: { xs: "0.76rem", sm: "0.84rem" },
              letterSpacing: "0.02em",
            }}
          >
            Cube-Merging Snake Arena · vs AI Bots
          </Typography>
        </Box>

        {/* Quick 3-Theme Switcher Pills */}
        <Box
          id="home-theme-switcher"
          display="flex"
          justifyContent="center"
          alignItems="center"
          gap={0.75}
          mt={1.4}
          flexWrap="wrap"
        >
          {THEME_LIST.map((t) => {
            const active = t.id === themeId;
            return (
              <Button
                key={t.id}
                id={`theme-pill-${t.id}`}
                size="small"
                onClick={() => onSelectTheme(t.id)}
                sx={{
                  px: 1.25,
                  py: 0.35,
                  minHeight: 28,
                  borderRadius: "999px",
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  color: active ? "#FFFFFF" : TOKENS.textSecondary,
                  bgcolor: active ? `${t.accentHex}33` : "rgba(11, 13, 28, 0.55)",
                  border: active ? `1px solid ${t.accentHex}` : "1px solid rgba(255,255,255,0.12)",
                  boxShadow: active ? `0 0 12px ${t.accentHex}44` : "none",
                  "&:hover": {
                    bgcolor: `${t.accentHex}28`,
                    color: "#FFFFFF",
                    borderColor: t.accentHex,
                  },
                }}
              >
                {t.emoji} {t.shortLabel}
              </Button>
            );
          })}
        </Box>

        {/* Unified 3-Metric Player Strip: BEST | COINS | CT */}
        <Grid container spacing={1.1} sx={{ mt: 1.5 }}>
          <Grid size={4}>
            <Box
              sx={{
                py: 0.9,
                px: 1,
                borderRadius: "13px",
                bgcolor: "rgba(251, 191, 36, 0.08)",
                border: "1px solid rgba(251, 191, 36, 0.25)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Box display="flex" alignItems="center" gap={0.4} mb={0.15}>
                <StarRoundedIcon sx={{ fontSize: 14, color: TOKENS.best }} />
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.64rem", letterSpacing: "0.06em" }}>
                  BEST
                </Typography>
              </Box>
              <Typography
                variant="subtitle1"
                sx={{ color: TOKENS.best, fontWeight: 900, lineHeight: 1.1, fontSize: { xs: "0.95rem", sm: "1.08rem" } }}
              >
                {formatCubeValue(highScore)}
              </Typography>
            </Box>
          </Grid>

          <Grid size={4}>
            <Box
              sx={{
                py: 0.9,
                px: 1,
                borderRadius: "13px",
                bgcolor: "rgba(16, 185, 129, 0.08)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Box display="flex" alignItems="center" gap={0.4} mb={0.15}>
                <MonetizationOnIcon sx={{ fontSize: 14, color: TOKENS.success }} />
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.64rem", letterSpacing: "0.06em" }}>
                  COINS
                </Typography>
              </Box>
              <Typography
                variant="subtitle1"
                sx={{ color: TOKENS.success, fontWeight: 900, lineHeight: 1.1, fontSize: { xs: "0.95rem", sm: "1.08rem" } }}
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
                py: 0.9,
                px: 1,
                borderRadius: "13px",
                bgcolor: "rgba(56, 189, 248, 0.09)",
                border: "1px solid rgba(56, 189, 248, 0.28)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Box display="flex" alignItems="center" gap={0.4} mb={0.15}>
                <TimerOutlinedIcon sx={{ fontSize: 14, color: TOKENS.cyan }} />
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.64rem", letterSpacing: "0.06em" }}>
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
                  fontSize: { xs: "0.82rem", sm: "0.96rem" },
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
            mt: 1.2,
            px: { xs: 1.3, sm: 1.8 },
            py: 0.8,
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
          <Box display="flex" alignItems="center" gap={0.75} minWidth={0}>
            <EmojiEventsIcon sx={{ fontSize: 17, color: TOKENS.best, flexShrink: 0 }} />
            <Typography
              variant="caption"
              sx={{
                color: TOKENS.textSecondary,
                fontWeight: 700,
                fontSize: "0.66rem",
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
                fontSize: { xs: "0.78rem", sm: "0.85rem" },
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {displayTopScorer ? displayTopScorer.username : "—"}
            </Typography>
          </Box>

          <Box display="flex" alignItems="center" gap={0.85} flexShrink={0}>
            {displayTopScorer && (
              <Typography
                variant="caption"
                sx={{
                  color: TOKENS.accentPink,
                  fontWeight: 800,
                  fontSize: { xs: "0.74rem", sm: "0.8rem" },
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
                fontSize: { xs: "0.7rem", sm: "0.76rem" },
                fontFamily: TOKENS.fontMono,
                fontVariantNumeric: "tabular-nums",
                bgcolor: "rgba(11, 13, 28, 0.65)",
                px: 0.85,
                py: 0.2,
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
      <Box sx={{ width: "100%", maxWidth: 570, my: { xs: 1.2, sm: 1.6 } }}>
        <Button
          onClick={onPlay}
          variant="contained"
          fullWidth
          id="home-play-btn"
          startIcon={<PlayArrowRoundedIcon sx={{ fontSize: "2rem !important" }} />}
          sx={{
            ...PRIMARY_CTA_SX,
            height: { xs: 54, sm: 60 },
            fontSize: { xs: "1.2rem", sm: "1.4rem" },
            borderRadius: "18px",
            animation: "dvcubiePulseRing 2.6s ease-in-out infinite",
          }}
        >
          Play Arena
        </Button>
      </Box>

      {/* Secondary Action Tiles Grid */}
      <Grid container spacing={1.2} sx={{ width: "100%", maxWidth: 570 }}>
        <Grid size={6}>
          <Button
            id="home-shop-btn"
            onClick={onOpenShop}
            fullWidth
            startIcon={<ShoppingBagIcon sx={{ fontSize: 18 }} />}
            sx={actionTileBtnSx(theme.accentHex)}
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
            sx={actionTileBtnSx(TOKENS.best)}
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
            sx={actionTileBtnSx(theme.secondaryHex)}
          >
            Settings
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-tutorial-btn"
            onClick={onOpenTutorial}
            fullWidth
            startIcon={<HelpOutlineIcon sx={{ fontSize: 18 }} />}
            sx={actionTileBtnSx("#94A3B8")}
          >
            How to Play
          </Button>
        </Grid>
        <Grid size={6}>
          <Button
            id="home-share-btn"
            onClick={onOpenShare}
            fullWidth
            startIcon={<ShareRoundedIcon sx={{ fontSize: 18 }} />}
            sx={actionTileBtnSx("#EC4899")}
          >
            Share 2027 Card
          </Button>
        </Grid>
      </Grid>

      {/* Footer Exit Link */}
      <Box mt={0.75}>
        <Button
          id="home-exit-portal-btn"
          component={Link}
          to="/gaming"
          size="small"
          sx={{
            color: TOKENS.textSecondary,
            textTransform: "none",
            fontWeight: 600,
            fontSize: "0.8rem",
            "&:hover": { color: "#FFFFFF", bgcolor: "rgba(255,255,255,0.06)" },
          }}
        >
          ← Exit to Games Portal
        </Button>
      </Box>
    </Box>
  );
};
