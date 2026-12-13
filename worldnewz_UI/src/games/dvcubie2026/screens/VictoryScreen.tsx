import React from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ShareIcon from "@mui/icons-material/Share";
import { GLASS_PANEL_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";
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
  return (
    <Box
      sx={{
        ...SCREEN_CONTAINER_SX,
        textAlign: "center",
        px: { xs: 1, sm: 2 },
        py: 2,
      }}
    >
      <Box>
        <EmojiEventsIcon
          sx={{
            fontSize: 56,
            color: TOKENS.best,
            mb: 1,
            filter: "drop-shadow(0 0 10px rgba(251, 191, 36, 0.6))",
          }}
        />
        <Typography
          variant="h4"
          fontWeight={900}
          sx={{
            background: "linear-gradient(to right, #fbbf24, #f59e0b)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
          mb={1}
        >
          {victoryData.isPlayer ? "🏆 ARENA CHAMPION 🏆" : "🥈 MATCH ENDED"}
        </Typography>
        <Typography variant="body1" sx={{ color: TOKENS.textPrimary, mt: 1, mb: 2.5 }}>
          {victoryData.isPlayer
            ? "Congratulations! You reached the 550M end score and conquered the arena!"
            : `Bot ${victoryData.winnerName} reached the 550M end score first and won the round!`}
        </Typography>

        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem" }}>
                {victoryData.isPlayer ? "FINAL" : "SCORE"}
              </Typography>
              <Typography variant="h6" fontWeight={900} sx={{ color: TOKENS.accentPink }}>
                {formatCubeValue(score)}
              </Typography>
            </Box>
          </Grid>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem" }}>
                BEST
              </Typography>
              <Typography variant="h6" fontWeight={900} sx={{ color: TOKENS.best }}>
                {formatCubeValue(highScore)}
              </Typography>
            </Box>
          </Grid>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX} title="Completed Time">
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem" }}>
                CT
              </Typography>
              <Typography
                variant="h6"
                fontWeight={900}
                sx={{
                  color: "#38bdf8",
                  fontFamily: '"JetBrains Mono", monospace',
                  fontVariantNumeric: "tabular-nums",
                  fontSize: { xs: "0.95rem", sm: "1.1rem" },
                }}
              >
                {formatCompletionTime(completionTimeMs || victoryData.completionTimeMs)}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* Score Submission Form (Champion only) */}
      {victoryData.isPlayer && (
        <Box
          component="form"
          onSubmit={onSubmitScore}
          sx={{
            my: 2,
            p: 2.2,
            borderRadius: "16px",
            bgcolor: "rgba(251, 191, 36, 0.08)",
            border: "1.5px solid rgba(251, 191, 36, 0.35)",
            boxShadow: "0 0 15px rgba(251, 191, 36, 0.15)",
          }}
        >
          <Typography variant="subtitle2" fontWeight={700} sx={{ color: TOKENS.best, mb: 1.5 }}>
            Submit your Champion score (550M) to global rankings!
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
                input: { style: { color: "#fff", backgroundColor: "rgba(0,0,0,0.25)" } },
                inputLabel: { style: { color: TOKENS.best } },
              }}
            />
            <Button
              id="victory-submit-btn"
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              sx={{
                background: "linear-gradient(to right, #fbbf24, #f57c00)",
                color: "#fff",
                textTransform: "none",
                fontWeight: 800,
                px: 3,
              }}
            >
              {isSubmitting ? "..." : "Submit"}
            </Button>
          </Box>
        </Box>
      )}

      {/* Navigation buttons */}
      <Box display="flex" flexDirection="column" gap={1.5}>
        <Grid container spacing={1.5}>
          <Grid size={6}>
            <Button
              id="victory-play-again-btn"
              onClick={onPlayAgain}
              fullWidth
              variant="outlined"
              sx={{
                borderColor: TOKENS.accent,
                color: TOKENS.accent,
                py: 1.5,
                borderRadius: "12px",
                fontWeight: 800,
                "&:hover": { borderColor: "#c084fc", bgcolor: "rgba(168, 85, 247, 0.12)" },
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
                background: "linear-gradient(to right, #fbbf24, #f57c00)",
                py: 1.5,
                borderRadius: "12px",
                fontWeight: 800,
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
              const ctLabel = formatCompletionTime(completionTimeMs || victoryData.completionTimeMs);
              const text = `I completed the DVCubie2026 Arena with a Champion score of 550M in ${ctLabel}! Play now on WorldNewzs!`;
              window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
            }}
            sx={{
              borderRadius: "12px",
              borderColor: "rgba(255,255,255,0.16)",
              color: "#cbd5e1",
              py: 1.2,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Share Victory
          </Button>
        )}
      </Box>
    </Box>
  );
};
