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

interface GameOverScreenProps {
  score: number;
  highScore: number;
  completionTimeMs: number;
  username: string;
  isSubmitting: boolean;
  onUsernameChange: (value: string) => void;
  onSubmitScore: (e: React.FormEvent) => void;
  onRetry: () => void;
  onHome: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  score,
  highScore,
  completionTimeMs,
  username,
  isSubmitting,
  onUsernameChange,
  onSubmitScore,
  onRetry,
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
        <EmojiEventsIcon sx={{ fontSize: 48, color: TOKENS.best, mb: 0.75 }} />
        <Typography variant="h4" fontWeight={900} sx={{ color: TOKENS.danger, mb: 2 }}>
          GAME OVER
        </Typography>

        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem" }}>
                SCORE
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
                {formatCompletionTime(completionTimeMs)}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* Score Submission Form */}
      <Box
        component="form"
        onSubmit={onSubmitScore}
        sx={{
          ...GLASS_PANEL_SX,
          my: 2,
        }}
      >
        <Typography variant="subtitle2" fontWeight={700} color="#cbd5e1" mb={1.5}>
          Submit your score ({formatCubeValue(score)}) to global rankings!
        </Typography>
        <Box display="flex" gap={1.2}>
          <TextField
            fullWidth
            variant="outlined"
            size="small"
            label="Name"
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            placeholder="Player name"
            required
            id="score-username-input"
            slotProps={{
              input: { style: { color: "#fff", backgroundColor: "rgba(0,0,0,0.25)" } },
              inputLabel: { style: { color: TOKENS.accent } },
            }}
          />
          <Button
            id="gameover-submit-score-btn"
            type="submit"
            variant="contained"
            disabled={isSubmitting}
            sx={{
              background: "linear-gradient(to right, #ec4899, #8b5cf6)",
              textTransform: "none",
              fontWeight: 800,
              px: 3,
            }}
          >
            {isSubmitting ? "..." : "Send"}
          </Button>
        </Box>
      </Box>

      {/* Navigation buttons */}
      <Box display="flex" flexDirection="column" gap={1.5}>
        <Grid container spacing={1.5}>
          <Grid size={6}>
            <Button
              id="gameover-retry-btn"
              onClick={onRetry}
              fullWidth
              variant="contained"
              sx={{
                background: "linear-gradient(to right, #10b981, #059669)",
                py: 1.5,
                borderRadius: "12px",
                fontWeight: 800,
              }}
            >
              Retry
            </Button>
          </Grid>
          <Grid size={6}>
            <Button
              id="gameover-home-btn"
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

        <Button
          id="gameover-share-btn"
          variant="outlined"
          startIcon={<ShareIcon />}
          onClick={() => {
            const ctLabel = formatCompletionTime(completionTimeMs);
            const text = `I merged my way to ${formatCubeValue(score)} (CT: ${ctLabel}) in DVCubie2026 Snake Arena! Can you beat me? Play now on WorldNewzs!`;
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
          Share Score
        </Button>
      </Box>
    </Box>
  );
};
