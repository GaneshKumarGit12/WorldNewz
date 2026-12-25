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
  santa: "Festive crimson, holly green & snow ivory holiday blocks",
  ny2027: "Champagne gold, royal indigo & 2027 gala brilliance",
  frost: "Glacial crystal cyan & winter frosted bevels",
  aurora: "Northern lights emerald, polar aqua & cosmic violet",
  default: "Original isometric arcade palette",
  neon: "High-contrast cyber neon blocks",
  gold: "Championship gilded finish",
  magma: "Molten volcanic ember tones",
  matrix: "Emerald terminal code aesthetic",
};

const SKIN_PREVIEW_LABELS: Record<SkinId, string | number> = {
  santa: 4,
  ny2027: 2027,
  frost: 8,
  aurora: 16,
  default: 4,
  neon: 8,
  gold: 64,
  magma: 32,
  matrix: 16,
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
    <Box sx={{ ...SCREEN_CONTAINER_SX, px: { xs: 1, sm: 2.5 }, py: 1.5, maxWidth: 680, mx: "auto", position: "relative", zIndex: 2 }}>
      {/* Header / Coins Balance */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} pr={5}>
        <Box>
          <Typography variant="h5" sx={{ color: "#FFFFFF", fontWeight: 900 }}>
            🎄 Holiday & Cubie Skins
          </Typography>
          <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 600 }}>
            9 premium 3D isometric finishes · 2 Free Holiday Gifts unlocked!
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
          gap: 1.25,
          mb: 2,
          maxHeight: "58vh",
          overflowY: "auto",
          flexGrow: 1,
          pr: 0.5,
        }}
      >
        {skins.map((skin) => {
          const isEquipped = equippedSkin === skin.id;
          const isLightLabel = skin.id === "default" || skin.id === "gold" || skin.id === "ny2027";
          return (
            <ListItem
              key={skin.id}
              sx={{
                background: isEquipped
                  ? "linear-gradient(90deg, rgba(251, 191, 36, 0.18) 0%, rgba(11, 13, 28, 0.88) 100%)"
                  : "linear-gradient(180deg, rgba(28, 23, 64, 0.55) 0%, rgba(11, 13, 28, 0.85) 100%)",
                border: isEquipped
                  ? `1.5px solid ${TOKENS.best}`
                  : skin.badge
                    ? "1px solid rgba(251, 191, 36, 0.28)"
                    : `1px solid ${TOKENS.borderSubtle}`,
                borderRadius: "16px",
                px: 2,
                py: 1.25,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <Box display="flex" alignItems="center" gap={1.6} minWidth={0}>
                <IsometricCubeIcon
                  color={skin.color}
                  label={SKIN_PREVIEW_LABELS[skin.id]}
                  labelColor={isLightLabel ? "#422006" : "#ffffff"}
                  size={44}
                />
                <ListItemText
                  primary={
                    <Box display="flex" alignItems="center" gap={0.8} flexWrap="wrap">
                      <span>{skin.name}</span>
                      {skin.badge && (
                        <Box
                          component="span"
                          sx={{
                            px: 0.8,
                            py: 0.15,
                            borderRadius: "6px",
                            fontSize: "0.62rem",
                            fontWeight: 900,
                            letterSpacing: "0.04em",
                            bgcolor:
                              skin.badge === "FREE GIFT"
                                ? "rgba(16, 185, 129, 0.22)"
                                : "rgba(251, 191, 36, 0.2)",
                            color: skin.badge === "FREE GIFT" ? "#34D399" : "#FDE047",
                            border:
                              skin.badge === "FREE GIFT"
                                ? "1px solid rgba(52, 211, 153, 0.4)"
                                : "1px solid rgba(253, 224, 71, 0.4)",
                          }}
                        >
                          {skin.badge}
                        </Box>
                      )}
                    </Box>
                  }
                  secondary={
                    skin.unlocked
                      ? SKIN_DESCRIPTIONS[skin.id]
                      : `${SKIN_DESCRIPTIONS[skin.id]} · ${skin.cost} coins`
                  }
                  slotProps={{
                    primary: { sx: { fontWeight: 800, color: "#FFFFFF", fontSize: "0.94rem" } },
                    secondary: { sx: { color: TOKENS.textSecondary, fontSize: "0.74rem" } },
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
