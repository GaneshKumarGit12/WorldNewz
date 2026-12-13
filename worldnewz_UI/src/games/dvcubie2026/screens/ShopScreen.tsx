import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import LockIcon from "@mui/icons-material/Lock";
import type { Skin } from "../hooks/useGameStorage";
import type { SkinId } from "../scene/types";
import { OUTLINED_BACK_BTN_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";

interface ShopScreenProps {
  coins: number;
  skins: Skin[];
  equippedSkin: SkinId;
  onBuySkin: (skin: Skin) => void;
  onEquipSkin: (id: SkinId) => void;
  onBack: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  coins,
  skins,
  equippedSkin,
  onBuySkin,
  onEquipSkin,
  onBack,
}) => {
  return (
    <Box sx={{ ...SCREEN_CONTAINER_SX, px: { xs: 1, sm: 2 }, py: 1 }}>
      {/* Header / Coins balance */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} pr={5}>
        <Typography variant="h5" fontWeight={900} sx={{ color: TOKENS.accent }}>
          🎨 Cubie Skins
        </Typography>
        <Box
          display="flex"
          alignItems="center"
          gap={0.5}
          sx={{ bgcolor: "rgba(251, 191, 36, 0.16)", px: 1.5, py: 0.75, borderRadius: "10px" }}
        >
          <MonetizationOnIcon sx={{ color: TOKENS.best, fontSize: 18 }} />
          <Typography variant="subtitle2" fontWeight={800} sx={{ color: TOKENS.best }}>
            {coins}
          </Typography>
        </Box>
      </Box>

      <List
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 1.4,
          mb: 2,
          maxHeight: "52vh",
          overflowY: "auto",
          flexGrow: 1,
          pr: 0.5,
        }}
      >
        {skins.map((skin) => {
          const isEquipped = equippedSkin === skin.id;
          return (
            <ListItem
              key={skin.id}
              sx={{
                bgcolor: isEquipped ? "rgba(168, 85, 247, 0.14)" : "rgba(255,255,255,0.03)",
                border: isEquipped
                  ? `1.5px solid ${TOKENS.accent}`
                  : "1.5px solid rgba(255,255,255,0.07)",
                borderRadius: "14px",
                p: 1.5,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Box display="flex" alignItems="center" gap={2}>
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: "8px",
                    bgcolor: skin.color,
                    boxShadow: `0 0 12px ${skin.color}66`,
                    border: "1px solid rgba(255,255,255,0.25)",
                  }}
                />
                <ListItemText
                  primary={skin.name}
                  slotProps={{
                    primary: { sx: { fontWeight: 700, color: "#fff" } },
                    secondary: { sx: { color: TOKENS.textSecondary, fontSize: "0.75rem" } },
                  }}
                  secondary={skin.id === "default" ? "Classic Outfit" : `Cost: ${skin.cost} coins`}
                />
              </Box>

              {skin.unlocked ? (
                isEquipped ? (
                  <Button
                    id={`shop-skin-${skin.id}-equipped`}
                    variant="text"
                    size="small"
                    disabled
                    sx={{ color: `${TOKENS.success} !important`, fontWeight: 800 }}
                  >
                    Equipped
                  </Button>
                ) : (
                  <Button
                    id={`shop-skin-${skin.id}-equip`}
                    variant="contained"
                    size="small"
                    onClick={() => onEquipSkin(skin.id)}
                    sx={{ bgcolor: TOKENS.accent, textTransform: "none", fontWeight: 700 }}
                  >
                    Equip
                  </Button>
                )
              ) : (
                <Button
                  id={`shop-skin-${skin.id}-buy`}
                  variant="contained"
                  size="small"
                  onClick={() => onBuySkin(skin)}
                  disabled={coins < skin.cost}
                  startIcon={<LockIcon sx={{ fontSize: 12 }} />}
                  sx={{
                    background: "linear-gradient(to right, #fbbf24, #f57c00)",
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  Unlock
                </Button>
              )}
            </ListItem>
          );
        })}
      </List>

      <Button id="shop-back-btn" onClick={onBack} variant="outlined" fullWidth sx={OUTLINED_BACK_BTN_SX}>
        Back to Menu
      </Button>
    </Box>
  );
};
