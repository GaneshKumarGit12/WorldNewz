import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import CloseIcon from "@mui/icons-material/Close";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { TOKENS } from "../styles";

interface PauseOverlayProps {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  onToggleSound: (checked: boolean) => void;
  onToggleMusic: (checked: boolean) => void;
  onToggleVibration: (checked: boolean) => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  soundEnabled,
  musicEnabled,
  vibrationEnabled,
  onToggleSound,
  onToggleMusic,
  onToggleVibration,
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
        bgcolor: "rgba(7, 5, 20, 0.78)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        animation: "fadeIn 0.2s ease-out",
      }}
    >
      <Box
        sx={{
          maxWidth: 400,
          width: "90%",
          background: `linear-gradient(135deg, ${TOKENS.shell} 0%, ${TOKENS.arena} 100%)`,
          border: `2px solid ${TOKENS.accent}`,
          boxShadow: "0 0 35px rgba(168, 85, 247, 0.45)",
          color: "#fff",
          borderRadius: "24px",
          p: 3.5,
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          gap: 2,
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
            "&:hover": { color: "#fff" },
          }}
          aria-label="Resume game"
        >
          <CloseIcon />
        </IconButton>

        <Typography variant="h5" fontWeight={900} sx={{ color: TOKENS.accent, mb: 0.5 }}>
          Game Paused
        </Typography>

        <Button
          id="pause-resume-btn"
          onClick={onResume}
          variant="contained"
          startIcon={<PlayArrowIcon />}
          sx={{
            background: "linear-gradient(to right, #10b981, #059669)",
            fontWeight: 900,
            py: 1.4,
            borderRadius: "12px",
            fontSize: "1.05rem",
          }}
        >
          Resume
        </Button>

        <Button
          id="pause-restart-btn"
          onClick={onRestart}
          variant="contained"
          sx={{
            background: "linear-gradient(to right, #f59e0b, #d97706)",
            fontWeight: 800,
            py: 1.2,
            borderRadius: "12px",
          }}
        >
          Restart
        </Button>

        <Button
          id="pause-main-menu-btn"
          onClick={onMainMenu}
          variant="outlined"
          sx={{
            borderColor: "rgba(148, 163, 184, 0.35)",
            color: "#cbd5e1",
            py: 1.2,
            borderRadius: "12px",
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Main Menu
        </Button>

        {/* Live Sound, Music & Vibration Toggles */}
        <Box
          sx={{
            mt: 1,
            pt: 2,
            borderTop: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            flexDirection: "column",
            gap: 1,
            textAlign: "left",
          }}
        >
          <FormControlLabel
            control={
              <Switch
                id="pause-sound-switch"
                checked={soundEnabled}
                onChange={(e) => onToggleSound(e.target.checked)}
                color="secondary"
                size="small"
              />
            }
            label={<Typography variant="body2" color="#cbd5e1">🔊 Sound On/Off</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="pause-music-switch"
                checked={musicEnabled}
                onChange={(e) => onToggleMusic(e.target.checked)}
                color="secondary"
                size="small"
              />
            }
            label={<Typography variant="body2" color="#cbd5e1">🎵 Music On/Off</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="pause-vibration-switch"
                checked={vibrationEnabled}
                onChange={(e) => onToggleVibration(e.target.checked)}
                color="secondary"
                size="small"
              />
            }
            label={<Typography variant="body2" color="#cbd5e1">📳 Vibration On/Off</Typography>}
          />
        </Box>
      </Box>
    </Box>
  );
};
