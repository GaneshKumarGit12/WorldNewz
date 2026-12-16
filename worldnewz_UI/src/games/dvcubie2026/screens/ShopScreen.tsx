import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import type { Skin } from "../hooks/useGameStorage";
import type { SkinId } from "../scene/types";
import { OUTLINED_BACK_BTN_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";
import { IsometricCubeIcon } from "../components/IsometricCubeIcon";

interface ShopScreenProps {
  coins: number;
  skins: Skin[];
  equippedSkin: SkinId;
  onBuySkin: (skin: Skin) => void;
  onEquipSkin: (id: SkinId) => void;
  onBack: () => void;
}

const SKIN_DESCRIPTIONS: Record<SkinId, string> = {
  default: "Original isometric arcade palette",
  neon: "High-contrast cyber neon blocks",
  gold: "Championship gilded finish",
  magma: "Molten volcanic ember tones",
  matrix: "Emerald terminal code aesthetic",
};

export const ShopScreen: React.FC<ShopScreenProps> = ({
  coins,
  skins,
  equippedSkin,
  onBuySkin,
  onEquipSkin,
  onBack,
}) => {
  return (
    <Box sx={{ ...SCREEN_CONTAINER_SX, px: { xs: 1, sm: 2.5 }, py: 1.5, maxWidth: 680, mx: "auto" }}>
      {/* Header / Coins Balance */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} pr={5}>
        <Box>
          <Typography variant="h5" sx={{ color: "#FFFFFF", fontWeight: 900 }}>
            Cubie Skins
          </Typography>
          <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 600 }}>
            Unlock & equip custom 3D isometric themes
          </Typography>
        </Box>
        <Box
          display="flex"
          alignItems="center"
          gap={0.6}
          sx={{
            bgcolor: "rgba(251, 191, 36, 0.14)",
            border: "1px solid rgba(251, 191, 36, 0.35)",
            px: 1.5,
            py: 0.7,
            borderRadius: "12px",
          }}
        >
          <MonetizationOnIcon sx={{ color: TOKENS.best, fontSize: 18 }} />
          <Typography variant="subtitle2" sx={{ color: TOKENS.best, fontWeight: 900 }}>
            {coins}
          </Typography>
        </Box>
      </Box>

      <List
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 1.35,
          mb: 2,
          maxHeight: "56vh",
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
                background: isEquipped
                  ? "linear-gradient(90deg, rgba(168, 85, 247, 0.2) 0%, rgba(11, 13, 28, 0.85) 100%)"
                  : "linear-gradient(180deg, rgba(28, 23, 64, 0.55) 0%, rgba(11, 13, 28, 0.85) 100%)",
                border: isEquipped
                  ? `1.5px solid ${TOKENS.accent}`
                  : `1px solid ${TOKENS.borderSubtle}`,
                borderRadius: "16px",
                px: 2,
                py: 1.35,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <Box display="flex" alignItems="center" gap={1.75} minWidth={0}>
                <IsometricCubeIcon
                  color={skin.color}
                  label={skin.id === "default" ? 4 : skin.id === "neon" ? 8 : skin.id === "gold" ? 64 : skin.id === "magma" ? 32 : 16}
                  labelColor={skin.id === "default" || skin.id === "gold" ? "#422006" : "#ffffff"}
                  size={44}
                />
                <ListItemText
                  primary={skin.name}
                  secondary={
                    skin.unlocked
                      ? SKIN_DESCRIPTIONS[skin.id]
                      : `${SKIN_DESCRIPTIONS[skin.id]} · ${skin.cost} coins`
                  }
                  slotProps={{
                    primary: { sx: { fontWeight: 800, color: "#FFFFFF", fontSize: "0.96rem" } },
                    secondary: { sx: { color: TOKENS.textSecondary, fontSize: "0.76rem" } },
                  }}
                />
              </Box>

              {skin.unlocked ? (
                isEquipped ? (
                  <Button
                    id={`shop-skin-${skin.id}-equipped`}
                    variant="text"
                    size="small"
                    disabled
                    startIcon={<CheckCircleRoundedIcon sx={{ fontSize: 16 }} />}
                    sx={{
                      color: `${TOKENS.success} !important`,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    Equipped
                  </Button>
                ) : (
                  <Button
                    id={`shop-skin-${skin.id}-equip`}
                    variant="contained"
                    size="small"
                    onClick={() => onEquipSkin(skin.id)}
                    sx={{
                      bgcolor: TOKENS.accent,
                      color: "#fff",
                      fontWeight: 800,
                      borderRadius: "10px",
                      px: 2,
                      flexShrink: 0,
                      "&:hover": { bgcolor: "#9333EA" },
                    }}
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
                  startIcon={<LockIcon sx={{ fontSize: 13 }} />}
                  sx={{
                    background: "linear-gradient(135deg, #FBBF24, #F57C00)",
                    color: "#180A00",
                    fontWeight: 900,
                    borderRadius: "10px",
                    px: 2,
                    flexShrink: 0,
                    "&.Mui-disabled": {
                      background: "rgba(255,255,255,0.08)",
                      color: TOKENS.textMuted,
                    },
                  }}
                >
                  {skin.cost}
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
