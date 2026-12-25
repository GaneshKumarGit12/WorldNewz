import React from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import type { Achievement } from "../hooks/useGameStorage";
import { GLASS_PANEL_SX, OUTLINED_BACK_BTN_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";
import { formatCompletionTime, formatCubeValue } from "../utils/format";

interface ProfileScreenProps {
  highScore: number;
  coins: number;
  bestCompletionTimeMs: number | null;
  achievements: Achievement[];
  onOpenShare: () => void;
  onBack: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  highScore,
  coins,
  bestCompletionTimeMs,
  achievements,
  onOpenShare,
  onBack,
}) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const pct = Math.round((unlockedCount / Math.max(1, achievements.length)) * 100);

  return (
    <Box sx={{ ...SCREEN_CONTAINER_SX, px: { xs: 1, sm: 2.5 }, py: 1.5, maxWidth: 680, mx: "auto" }}>
      <Box>
        <Box textAlign="center" mb={2}>
          <Typography variant="h5" sx={{ color: "#FFFFFF", fontWeight: 900 }}>
            Player Profile
          </Typography>
          <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 600 }}>
            Personal records & arena milestones
          </Typography>
        </Box>

        {/* Consistent 3-Metric Stat Card: BEST | COINS | CT */}
        <Box sx={{ ...GLASS_PANEL_SX, mb: 2 }}>
          <Grid container spacing={1.5} textAlign="center">
            <Grid size={4}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, letterSpacing: "0.06em" }}>
                BEST
              </Typography>
              <Typography variant="h6" sx={{ color: TOKENS.best, fontWeight: 900 }}>
                {formatCubeValue(highScore)}
              </Typography>
            </Grid>
            <Grid size={4}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, letterSpacing: "0.06em" }}>
                COINS
              </Typography>
              <Typography variant="h6" sx={{ color: TOKENS.success, fontWeight: 900 }}>
                {coins}
              </Typography>
            </Grid>
            <Grid size={4}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, letterSpacing: "0.06em" }} title="Completed Time">
                CT
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  color: TOKENS.cyan,
                  fontWeight: 800,
                  fontFamily: TOKENS.fontMono,
                  fontVariantNumeric: "tabular-nums",
                  fontSize: { xs: "0.95rem", sm: "1.15rem" },
                }}
              >
                {formatCompletionTime(bestCompletionTimeMs)}
              </Typography>
            </Grid>
          </Grid>
        </Box>

        {/* Achievement Progress Bar */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.75}>
          <Typography variant="subtitle2" sx={{ color: TOKENS.accentLight, fontWeight: 800 }}>
            Achievements & Medals
          </Typography>
          <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700 }}>
            {unlockedCount}/{achievements.length} ({pct}%)
          </Typography>
        </Box>
        <Box
          sx={{
            width: "100%",
            height: 6,
            borderRadius: 99,
            bgcolor: "rgba(255,255,255,0.08)",
            overflow: "hidden",
            mb: 1.5,
          }}
        >
          <Box
            sx={{
              width: `${pct}%`,
              height: "100%",
              background: "linear-gradient(90deg, #A855F7, #FBBF24)",
              transition: "width 0.3s ease",
            }}
          />
        </Box>
      </Box>

      <List sx={{ maxHeight: "44vh", overflowY: "auto", flexGrow: 1, mb: 2, display: "flex", flexDirection: "column", gap: 0.8 }}>
        {achievements.map((ach) => (
          <ListItem
            key={ach.id}
            sx={{
              px: 1.5,
              py: 0.9,
              borderRadius: "12px",
              bgcolor: ach.unlocked ? "rgba(16, 185, 129, 0.08)" : "rgba(11, 13, 28, 0.6)",
              border: ach.unlocked
                ? "1px solid rgba(16, 185, 129, 0.28)"
                : `1px solid ${TOKENS.borderSubtle}`,
            }}
          >
            <ListItemIcon sx={{ minWidth: 32 }}>
              {ach.unlocked ? (
                <CheckCircleRoundedIcon sx={{ color: TOKENS.success, fontSize: 20 }} />
              ) : (
                <RadioButtonUncheckedIcon sx={{ color: "#475569", fontSize: 20 }} />
              )}
            </ListItemIcon>
            <ListItemText
              primary={ach.name}
              secondary={ach.description}
              slotProps={{
                primary: {
                  sx: {
                    fontWeight: 800,
                    fontSize: "0.86rem",
                    color: ach.unlocked ? "#FFFFFF" : TOKENS.textSecondary,
                  },
                },
                secondary: {
                  sx: { color: TOKENS.textMuted, fontSize: "0.75rem" },
                },
              }}
            />
          </ListItem>
        ))}
      </List>

      <Box display="flex" gap={1.2}>
        <Button
          id="profile-share-btn"
          onClick={onOpenShare}
          variant="contained"
          startIcon={<ShareRoundedIcon />}
          sx={{
            flex: 1,
            borderRadius: "13px",
            background: "linear-gradient(135deg, #EC4899, #A855F7)",
            color: "#FFFFFF",
            py: 1.25,
            fontWeight: 800,
          }}
        >
          Share Stats Card
        </Button>
        <Button id="profile-back-btn" onClick={onBack} variant="outlined" sx={{ ...OUTLINED_BACK_BTN_SX, flex: 1 }}>
          Back to Menu
        </Button>
      </Box>
    </Box>
  );
};
