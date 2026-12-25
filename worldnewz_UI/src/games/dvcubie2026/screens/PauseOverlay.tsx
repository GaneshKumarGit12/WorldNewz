import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import CloseIcon from "@mui/icons-material/Close";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import { TOKENS } from "../styles";

interface PauseOverlayProps {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  festiveFxEnabled: boolean;
  onToggleSound: (checked: boolean) => void;
  onToggleMusic: (checked: boolean) => void;
  onToggleVibration: (checked: boolean) => void;
  onToggleFestiveFx: (checked: boolean) => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  soundEnabled,
  musicEnabled,
  vibrationEnabled,
  festiveFxEnabled,
  onToggleSound,
  onToggleMusic,
  onToggleVibration,
  onToggleFestiveFx,
  onResume,
  onRestart,
  onMainMenu,
}) => {
  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 2000,
        bgcolor: "rgba(7, 5, 20, 0.82)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        animation: "dvcubieFadeIn 0.2s ease-out",
      }}
    >
      <Box
        sx={{
          maxWidth: 390,
          width: "90%",
          background: `linear-gradient(165deg, ${TOKENS.shell} 0%, ${TOKENS.arena} 100%)`,
          border: `1.5px solid rgba(168, 85, 247, 0.55)`,
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65), 0 0 32px rgba(168, 85, 247, 0.25)",
          color: "#fff",
          borderRadius: "22px",
          p: 3.25,
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          gap: 1.6,
          position: "relative",
        }}
      >
        <IconButton
          id="pause-close-btn"
          onClick={onResume}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: TOKENS.textSecondary,
            "&:hover": { color: "#fff", bgcolor: "rgba(255,255,255,0.08)" },
          }}
          aria-label="Resume game"
        >
          <CloseIcon />
        </IconButton>

        <Typography variant="h5" sx={{ color: "#FFFFFF", fontWeight: 900, mb: 0.5 }}>
          Game Paused
        </Typography>

        <Button
          id="pause-resume-btn"
          onClick={onResume}
          variant="contained"
          startIcon={<PlayArrowRoundedIcon />}
          sx={{
            background: "linear-gradient(135deg, #10B981, #059669)",
            color: "#FFFFFF",
            fontWeight: 900,
            py: 1.35,
            borderRadius: "13px",
            fontSize: "1.02rem",
          }}
        >
          Resume
        </Button>

        <Button
          id="pause-restart-btn"
          onClick={onRestart}
          variant="contained"
          sx={{
            background: "linear-gradient(135deg, #FBBF24, #F57C00)",
            color: "#180A00",
            fontWeight: 900,
            py: 1.2,
            borderRadius: "13px",
          }}
        >
          Restart
        </Button>

        <Button
          id="pause-main-menu-btn"
          onClick={onMainMenu}
          variant="outlined"
          sx={{
            borderColor: "rgba(255, 255, 255, 0.16)",
            color: "#E2E8F0",
            py: 1.15,
            borderRadius: "13px",
            fontWeight: 700,
            "&:hover": { borderColor: TOKENS.accent, bgcolor: "rgba(168, 85, 247, 0.12)" },
          }}
        >
          Main Menu
        </Button>

        {/* Live Sound, Music & Vibration Toggles */}
        <Box
          sx={{
            mt: 0.75,
            pt: 1.75,
            borderTop: `1px solid ${TOKENS.borderSubtle}`,
            display: "flex",
            flexDirection: "column",
            gap: 0.75,
            textAlign: "left",
          }}
        >
          <FormControlLabel
            control={
              <Switch
                id="pause-sound-switch"
                checked={soundEnabled}
                onChange={(e) => onToggleSound(e.target.checked)}
                color="primary"
                size="small"
              />
            }
            label={<Typography variant="body2" sx={{ color: "#E2E8F0", fontWeight: 600 }}>🔊 Sound Effects</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="pause-music-switch"
                checked={musicEnabled}
                onChange={(e) => onToggleMusic(e.target.checked)}
                color="primary"
                size="small"
              />
            }
            label={<Typography variant="body2" sx={{ color: "#E2E8F0", fontWeight: 600 }}>🎵 Ambient Music</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="pause-vibration-switch"
                checked={vibrationEnabled}
                onChange={(e) => onToggleVibration(e.target.checked)}
                color="primary"
                size="small"
              />
            }
            label={<Typography variant="body2" sx={{ color: "#E2E8F0", fontWeight: 600 }}>📳 Haptic Vibration</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="pause-festive-fx-switch"
                checked={festiveFxEnabled}
                onChange={(e) => onToggleFestiveFx(e.target.checked)}
                color="primary"
                size="small"
              />
            }
            label={<Typography variant="body2" sx={{ color: "#E2E8F0", fontWeight: 600 }}>❄️ Festive Snow & Sparkles</Typography>}
          />
        </Box>
      </Box>
    </Box>
  );
};
