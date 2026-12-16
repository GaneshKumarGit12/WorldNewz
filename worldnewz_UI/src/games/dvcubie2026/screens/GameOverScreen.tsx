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
        px: { xs: 1, sm: 2.5 },
        py: 2,
        maxWidth: 640,
        mx: "auto",
      }}
    >
      <Box>
        <EmojiEventsIcon sx={{ fontSize: 48, color: TOKENS.best, mb: 0.75 }} />
        <Typography variant="h4" sx={{ color: TOKENS.danger, fontWeight: 900, mb: 2 }}>
          GAME OVER
        </Typography>

        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid size={4}>
            <Box sx={GLASS_PANEL_SX}>
              <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 700, fontSize: "0.65rem", letterSpacing: "0.06em" }}>
                SCORE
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
      <Box component="form" onSubmit={onSubmitScore} sx={{ ...GLASS_PANEL_SX, my: 1.5 }}>
        <Typography variant="subtitle2" sx={{ color: "#E2E8F0", fontWeight: 700, mb: 1.5 }}>
          Submit your score ({formatCubeValue(score)}) to global rankings
        </Typography>
        <Box display="flex" gap={1.2}>
          <TextField
            fullWidth
            variant="outlined"
            size="small"
            label="Player Name"
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            placeholder="Enter your name"
            required
            id="score-username-input"
            slotProps={{
              input: { style: { color: "#fff", backgroundColor: "rgba(7, 5, 20, 0.5)" } },
              inputLabel: { style: { color: TOKENS.accentLight } },
            }}
          />
          <Button
            id="gameover-submit-score-btn"
            type="submit"
            variant="contained"
            disabled={isSubmitting}
            sx={{
              background: "linear-gradient(135deg, #EC4899, #A855F7)",
              color: "#fff",
              fontWeight: 800,
              px: 3,
              borderRadius: "10px",
            }}
          >
            {isSubmitting ? "..." : "Send"}
          </Button>
        </Box>
      </Box>

      {/* Navigation buttons */}
      <Box display="flex" flexDirection="column" gap={1.4}>
        <Grid container spacing={1.5}>
          <Grid size={6}>
            <Button
              id="gameover-retry-btn"
              onClick={onRetry}
              fullWidth
              variant="contained"
              sx={{
                background: "linear-gradient(135deg, #10B981, #059669)",
                color: "#fff",
                py: 1.45,
                borderRadius: "13px",
                fontWeight: 800,
              }}
            >
              Retry Arena
            </Button>
          </Grid>
          <Grid size={6}>
            <Button
              id="gameover-home-btn"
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
            borderRadius: "13px",
            borderColor: "rgba(255,255,255,0.16)",
            color: "#CBD5E1",
            py: 1.2,
            fontWeight: 700,
          }}
        >
          Share Score
        </Button>
      </Box>
    </Box>
  );
};
