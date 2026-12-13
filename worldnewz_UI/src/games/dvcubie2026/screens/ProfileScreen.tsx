import React from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import type { Achievement } from "../hooks/useGameStorage";
import { OUTLINED_BACK_BTN_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";
import { formatCompletionTime, formatCubeValue } from "../utils/format";

interface ProfileScreenProps {
  highScore: number;
  coins: number;
  bestCompletionTimeMs: number | null;
  achievements: Achievement[];
  onBack: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  highScore,
  coins,
  bestCompletionTimeMs,
  achievements,
  onBack,
}) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <Box sx={{ ...SCREEN_CONTAINER_SX, px: { xs: 1, sm: 2 }, py: 1 }}>
      <Box>
        <Typography variant="h5" fontWeight={900} sx={{ color: TOKENS.accent, mb: 2, textAlign: "center" }}>
          👤 Player Profile
        </Typography>

        <Card sx={{ bgcolor: TOKENS.panelBg, border: `1px solid ${TOKENS.borderSubtle}`, mb: 2.5, borderRadius: "16px" }}>
          <CardContent sx={{ p: 2 }}>
            <Grid container spacing={1.5} textAlign="center">
              <Grid size={4}>
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700 }}>
                  BEST
                </Typography>
                <Typography variant="h6" fontWeight={900} sx={{ color: TOKENS.best }}>
                  {formatCubeValue(highScore)}
                </Typography>
              </Grid>
              <Grid size={4}>
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700 }}>
                  COINS
                </Typography>
                <Typography variant="h6" fontWeight={900} sx={{ color: TOKENS.success }}>
                  {coins}
                </Typography>
              </Grid>
              <Grid size={4}>
                <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700 }} title="Completed Time">
                  CT
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={900}
                  sx={{
                    color: "#38bdf8",
                    fontFamily: '"JetBrains Mono", monospace',
                    fontVariantNumeric: "tabular-nums",
                    fontSize: { xs: "0.95rem", sm: "1.15rem" },
                  }}
                >
                  {formatCompletionTime(bestCompletionTimeMs)}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        <Typography variant="subtitle2" fontWeight={700} sx={{ color: TOKENS.accent, mb: 1 }}>
          Achievements & Badges ({unlockedCount}/{achievements.length})
        </Typography>
      </Box>

      <List sx={{ maxHeight: "42vh", overflowY: "auto", flexGrow: 1, mb: 2 }}>
        {achievements.map((ach) => (
          <ListItem key={ach.id} sx={{ px: 1, py: 0.6 }}>
            <ListItemIcon sx={{ minWidth: 30 }}>
              {ach.unlocked ? (
                <CheckCircleIcon sx={{ color: TOKENS.success, fontSize: 20 }} />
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
                    fontWeight: 700,
                    fontSize: "0.86rem",
                    color: ach.unlocked ? "#fff" : TOKENS.textSecondary,
                  },
                },
                secondary: {
                  sx: { color: "#64748b", fontSize: "0.75rem" },
                },
              }}
            />
          </ListItem>
        ))}
      </List>

      <Button id="profile-back-btn" onClick={onBack} variant="outlined" fullWidth sx={OUTLINED_BACK_BTN_SX}>
        Back to Menu
      </Button>
    </Box>
  );
};
