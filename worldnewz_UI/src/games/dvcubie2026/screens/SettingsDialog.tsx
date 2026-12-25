import React from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import { TOKENS } from "../styles";
import { GAME_THEMES, THEME_LIST, type GameThemeId } from "../themes";

interface SettingsDialogProps {
  open: boolean;
  themeId: GameThemeId;
  festiveFxEnabled: boolean;
  hideSearch: boolean;
  hideBadges: boolean;
  onSelectTheme: (theme: GameThemeId) => void;
  onToggleFestiveFx: (checked: boolean) => void;
  onToggleSearch: (checked: boolean) => void;
  onToggleBadges: (checked: boolean) => void;
  onClose: () => void;
}

export const SettingsDialog: React.FC<SettingsDialogProps> = ({
  open,
  themeId,
  festiveFxEnabled,
  hideSearch,
  hideBadges,
  onSelectTheme,
  onToggleFestiveFx,
  onToggleSearch,
  onToggleBadges,
  onClose,
}) => {
  const activeTheme = GAME_THEMES[themeId];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            background: activeTheme.shellGradient,
            border: `1.5px solid ${activeTheme.borderGlow}`,
            borderRadius: "20px",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65)",
            color: "#fff",
            p: 1.5,
            minWidth: { xs: 290, sm: 370 },
          },
        },
      }}
    >
      <DialogTitle sx={{ textAlign: "center", pb: 1 }}>
        <Typography variant="h6" sx={{ color: "#FFFFFF", fontWeight: 900 }}>
          Game Settings & Theme
        </Typography>
      </DialogTitle>
      <DialogContent>
        {/* Theme Selector */}
        <Box mt={0.5} mb={2}>
          <Typography
            variant="caption"
            sx={{ color: TOKENS.textSecondary, fontWeight: 800, letterSpacing: "0.06em", display: "block", mb: 1 }}
          >
            ARENA THEME
          </Typography>
          <Box display="flex" flexDirection="column" gap={0.85}>
            {THEME_LIST.map((t) => {
              const selected = t.id === themeId;
              return (
                <Button
                  key={t.id}
                  id={`settings-theme-${t.id}`}
                  onClick={() => onSelectTheme(t.id)}
                  fullWidth
                  sx={{
                    justifyContent: "flex-start",
                    px: 1.5,
                    py: 0.9,
                    borderRadius: "12px",
                    fontWeight: 800,
                    color: selected ? "#FFFFFF" : TOKENS.textSecondary,
                    bgcolor: selected ? `${t.accentHex}2E` : "rgba(11, 13, 28, 0.6)",
                    border: selected ? `1.5px solid ${t.accentHex}` : `1px solid ${TOKENS.borderSubtle}`,
                    "&:hover": { bgcolor: `${t.accentHex}22`, color: "#FFFFFF" },
                  }}
                >
                  {t.emoji} {t.name}
                </Button>
              );
            })}
          </Box>
        </Box>

        {/* Toggles */}
        <Box display="flex" flexDirection="column" gap={0.85} pt={1.25} borderTop={`1px solid ${TOKENS.borderSubtle}`}>
          <FormControlLabel
            control={
              <Switch
                id="settings-festive-fx-switch"
                checked={festiveFxEnabled}
                onChange={(e) => onToggleFestiveFx(e.target.checked)}
                color="primary"
              />
            }
            label={<Typography variant="body2" sx={{ color: "#E2E8F0", fontWeight: 600 }}>❄️ Festive Snow & Lights</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="settings-hide-search-switch"
                checked={hideSearch}
                onChange={(e) => onToggleSearch(e.target.checked)}
                color="primary"
              />
            }
            label={<Typography variant="body2" sx={{ color: "#E2E8F0", fontWeight: 600 }}>Auto-Hide Search Bar</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="settings-hide-badges-switch"
                checked={hideBadges}
                onChange={(e) => onToggleBadges(e.target.checked)}
                color="primary"
              />
            }
            label={<Typography variant="body2" sx={{ color: "#E2E8F0", fontWeight: 600 }}>Auto-Hide Header Badges</Typography>}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 1.5 }}>
        <Button
          id="settings-close-btn"
          onClick={onClose}
          variant="contained"
          fullWidth
          sx={{
            bgcolor: activeTheme.accentHex,
            color: "#fff",
            fontWeight: 800,
            borderRadius: "11px",
            "&:hover": { filter: "brightness(1.1)" },
          }}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
};
