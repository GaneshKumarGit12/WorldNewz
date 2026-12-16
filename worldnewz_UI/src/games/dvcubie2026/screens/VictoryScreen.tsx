import React from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ShareIcon from "@mui/icons-material/Share";
import { GLASS_PANEL_SX, PRIMARY_CTA_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";
import { formatCompletionTime, formatCubeValue } from "../utils/format";

export interface VictoryData {
  winnerName: string;
  isPlayer: boolean;
  score: number;
  completionTimeMs: number;
}

interface VictoryScreenProps {
  victoryData: VictoryData;
  score: number;
  highScore: number;
  completionTimeMs: number;
  username: string;
  isSubmitting: boolean;
  onUsernameChange: (value: string) => void;
  onSubmitScore: (e: React.FormEvent) => void;
  onPlayAgain: () => void;
  onHome: () => void;
}

export const VictoryScreen: React.FC<VictoryScreenProps> = ({
  victoryData,
  score,
  highScore,
  completionTimeMs,
  username,
  isSubmitting,
  onUsernameChange,
  onSubmitScore,
  onPlayAgain,
  onHome,
}) => {
  const finalCtMs = completionTimeMs || victoryData.completionTimeMs;

  return (
    <Box
      sx={{
        ...SCREEN_CONTAINER_SX,
        textAlign: "center",
        px: { xs: 1, sm: 2.5 },
        py: 2,
        maxWidth: 680,
        mx: "auto",
      }}
    >
      <Box>
        <EmojiEventsIcon
          sx={{
            fontSize: 58,
            color: TOKENS.best,
            mb: 0.75,
            filter: "drop-shadow(0 0 14px rgba(251, 191, 36, 0.55))",
          }}
        />
        <Typography
          variant="h4"
          sx={{
            fontWeight: 900,
            background: "linear-gradient(135deg, #FDE047 0%, #FBBF24 50%, #F97316 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            mb: 0.75,
          }}
        >
          {victoryData.isPlayer ? "🏆 ARENA CHAMPION 🏆" : "🥈 MATCH ENDED"}
        </Typography>
        <Typography variant="body2" sx={{ color: TOKENS.textSecondary, mb: 2.25, fontWeight: 600 }}>
          {victoryData.isPlayer
            ? "Congratulations! You reached the 550M end score and conquered the arena!"
            : `Bot ${victoryData.winnerName} reached the 550M end score first and won the round!`}
        </Typography>

        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem", letterSpacing: "0.06em" }}>
                {victoryData.isPlayer ? "FINAL" : "SCORE"}
              </Typography>
              <Typography variant="h6" sx={{ color: TOKENS.accentPink, fontWeight: 900 }}>
                {formatCubeValue(score)}
              </Typography>
            </Box>
          </Grid>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem", letterSpacing: "0.06em" }}>
                BEST
              </Typography>
              <Typography variant="h6" sx={{ color: TOKENS.best, fontWeight: 900 }}>
                {formatCubeValue(highScore)}
              </Typography>
            </Box>
          </Grid>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX} title="Completed Time">
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem", letterSpacing: "0.06em" }}>
                CT
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  color: TOKENS.cyan,
                  fontWeight: 800,
                  fontFamily: TOKENS.fontMono,
                  fontVariantNumeric: "tabular-nums",
                  fontSize: { xs: "0.95rem", sm: "1.12rem" },
                }}
              >
                {formatCompletionTime(finalCtMs)}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* Champion Score Submission Form */}
      {victoryData.isPlayer && (
        <Box
          component="form"
          onSubmit={onSubmitScore}
          sx={{
            my: 1.5,
            p: 2.2,
            borderRadius: "16px",
            bgcolor: "rgba(251, 191, 36, 0.08)",
            border: "1.5px solid rgba(251, 191, 36, 0.35)",
            boxShadow: "0 0 20px rgba(251, 191, 36, 0.14)",
          }}
        >
          <Typography variant="subtitle2" sx={{ color: TOKENS.best, fontWeight: 800, mb: 1.4 }}>
            Submit your 550M Champion run ({formatCompletionTime(finalCtMs)}) to global rankings
          </Typography>
          <Box display="flex" gap={1.2}>
            <TextField
              fullWidth
              variant="outlined"
              size="small"
              label="Champion Name"
              value={username}
              onChange={(e) => onUsernameChange(e.target.value)}
              placeholder="Enter champion name"
              required
              id="victory-username-input"
              slotProps={{
                input: { style: { color: "#fff", backgroundColor: "rgba(7, 5, 20, 0.5)" } },
                inputLabel: { style: { color: TOKENS.best } },
              }}
            />
            <Button
              id="victory-submit-btn"
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              sx={{
                ...PRIMARY_CTA_SX,
                px: 3,
                borderRadius: "10px",
              }}
            >
              {isSubmitting ? "..." : "Submit"}
            </Button>
          </Box>
        </Box>
      )}

      {/* Navigation buttons */}
      <Box display="flex" flexDirection="column" gap={1.4}>
        <Grid container spacing={1.5}>
          <Grid size={6}>
            <Button
              id="victory-play-again-btn"
              onClick={onPlayAgain}
              fullWidth
              variant="outlined"
              sx={{
                borderColor: TOKENS.accent,
                color: TOKENS.accentLight,
                py: 1.45,
                borderRadius: "13px",
                fontWeight: 800,
                "&:hover": { borderColor: "#D8B4FE", bgcolor: "rgba(168, 85, 247, 0.14)" },
              }}
            >
              Play Again
            </Button>
          </Grid>
          <Grid size={6}>
            <Button
              id="victory-home-btn"
              onClick={onHome}
              fullWidth
              variant="contained"
              sx={{
                ...PRIMARY_CTA_SX,
                py: 1.45,
                borderRadius: "13px",
              }}
            >
              Home
            </Button>
          </Grid>
        </Grid>

        {victoryData.isPlayer && (
          <Button
            id="victory-share-btn"
            variant="outlined"
            startIcon={<ShareIcon />}
            onClick={() => {
              const ctLabel = formatCompletionTime(finalCtMs);
              const text = `I completed the DVCubie2026 Arena with a Champion score of 550M in ${ctLabel}! Play now on WorldNewzs!`;
              window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
            }}
            sx={{
              borderRadius: "13px",
              borderColor: "rgba(255,255,255,0.16)",
              color: "#CBD5E1",
              py: 1.2,
              fontWeight: 700,
            }}
          >
            Share Victory
          </Button>
        )}
      </Box>
    </Box>
  );
};
