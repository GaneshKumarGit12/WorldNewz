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
            background: `linear-gradient(135deg, ${TOKENS.shell}, ${TOKENS.arena})`,
            border: `2px solid ${TOKENS.accent}`,
            borderRadius: "20px",
            color: "#fff",
            p: 1.5,
          },
        },
      }}
    >
      <DialogTitle sx={{ textAlign: "center", pb: 1 }}>
        <Typography variant="h6" fontWeight={900} sx={{ color: TOKENS.accent }}>
          Game Settings
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Box display="flex" flexDirection="column" gap={1.5} mt={1}>
          <FormControlLabel
            control={
              <Switch
                id="settings-hide-search-switch"
                checked={hideSearch}
                onChange={(e) => onToggleSearch(e.target.checked)}
                color="secondary"
              />
            }
            label={<Typography variant="body2" color="#cbd5e1">Auto-Hide Search Bar</Typography>}
          />
          <FormControlLabel
            control={
              <Switch
                id="settings-hide-badges-switch"
                checked={hideBadges}
                onChange={(e) => onToggleBadges(e.target.checked)}
                color="secondary"
              />
            }
            label={<Typography variant="body2" color="#cbd5e1">Auto-Hide Header Badges</Typography>}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button id="settings-close-btn" onClick={onClose} sx={{ color: TOKENS.accent, fontWeight: 700 }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
