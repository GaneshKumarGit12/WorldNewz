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

interface SettingsDialogProps {
  open: boolean;
  hideSearch: boolean;
  hideBadges: boolean;
  onToggleSearch: (checked: boolean) => void;
  onToggleBadges: (checked: boolean) => void;
  onClose: () => void;
}

export const SettingsDialog: React.FC<SettingsDialogProps> = ({
  open,
  hideSearch,
  hideBadges,
  onToggleSearch,
  onToggleBadges,
  onClose,
}) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            background: `linear-gradient(165deg, ${TOKENS.shell}, ${TOKENS.arena})`,
            border: `1.5px solid rgba(168, 85, 247, 0.55)`,
            borderRadius: "20px",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65)",
            color: "#fff",
            p: 1.5,
            minWidth: { xs: 280, sm: 340 },
          },
        },
      }}
    >
      <DialogTitle sx={{ textAlign: "center", pb: 1 }}>
        <Typography variant="h6" sx={{ color: "#FFFFFF", fontWeight: 900 }}>
          Game Settings
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Box display="flex" flexDirection="column" gap={1.25} mt={1}>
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
            bgcolor: TOKENS.accent,
            color: "#fff",
            fontWeight: 800,
            borderRadius: "11px",
            "&:hover": { bgcolor: "#9333EA" },
          }}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
};
