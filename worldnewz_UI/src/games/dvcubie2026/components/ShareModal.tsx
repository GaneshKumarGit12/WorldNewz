import React, { useMemo, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import FacebookIcon from "@mui/icons-material/Facebook";
import XIcon from "@mui/icons-material/X";
import YouTubeIcon from "@mui/icons-material/YouTube";
import PinterestIcon from "@mui/icons-material/Pinterest";
import InstagramIcon from "@mui/icons-material/Instagram";
import {
  buildFestiveShareCaption,
  generateScoreCardBlob,
  generateScoreCardDataUrl,
  type ShareCardData,
} from "../utils/scoreCard";
import { GAME_THEMES } from "../themes";
import { TOKENS } from "../styles";

interface ShareModalProps {
  open: boolean;
  data: ShareCardData;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const GAME_URL = "https://worldnewzs.in/games/dvcubie2026";
const OG_IMAGE_URL = "https://worldnewzs.in/og-image.png";

export const ShareModal: React.FC<ShareModalProps> = ({ open, data, onClose, onToast }) => {
  const [downloading, setDownloading] = useState(false);
  const theme = GAME_THEMES[data.themeId];

  const previewUrl = useMemo(() => {
    if (!open || typeof document === "undefined") return "";
    try {
      return generateScoreCardDataUrl(data);
    } catch {
      return "";
    }
  }, [open, data]);

  const caption = useMemo(() => buildFestiveShareCaption(data), [data]);

  const copyCaption = async (): Promise<boolean> => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(caption);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = caption;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  };

  const downloadScoreCard = async (): Promise<void> => {
    setDownloading(true);
    try {
      const url = previewUrl || generateScoreCardDataUrl(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `DVCubie2026-Holiday-2027-Score.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast("📸 Festive Score Card PNG downloaded!");
    } catch {
      onToast("⚠️ Could not generate PNG on this browser.");
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async (): Promise<boolean> => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return false;
    }
    try {
      const blob = await generateScoreCardBlob(data);
      if (blob && typeof File !== "undefined") {
        const file = new File([blob], "DVCubie2026-Holiday-2027-Score.png", { type: "image/png" });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "DVCubie2026 — Merry Christmas & Happy New Year 2027",
            text: caption,
            url: GAME_URL,
            files: [file],
          });
          return true;
        }
      }
      await navigator.share({
        title: "DVCubie2026 — Merry Christmas & Happy New Year 2027",
        text: caption,
        url: GAME_URL,
      });
      return true;
    } catch {
      return false;
    }
  };

  const handlePlatformShare = async (
    platform: "facebook" | "x" | "pinterest" | "instagram" | "youtube"
  ) => {
    if (platform === "facebook") {
      const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(GAME_URL)}&quote=${encodeURIComponent(caption)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    if (platform === "x") {
      const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    if (platform === "pinterest") {
      const url = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(GAME_URL)}&media=${encodeURIComponent(OG_IMAGE_URL)}&description=${encodeURIComponent(caption)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    // Instagram & YouTube: try native share with PNG file on mobile, else download PNG + copy caption + open platform
    const sharedNatively = await handleNativeShare();
    if (sharedNatively) return;

    await downloadScoreCard();
    await copyCaption();

    if (platform === "instagram") {
      onToast("📸 Score Card saved & caption copied — ready to post on Instagram!");
      window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    } else {
      onToast("🎬 Score Card saved & caption copied — ready for YouTube Community / Shorts!");
      window.open("https://www.youtube.com/", "_blank", "noopener,noreferrer");
    }
  };

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            background: theme.shellGradient,
            border: `1.5px solid ${theme.borderGlow}`,
            borderRadius: "22px",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.72)",
            color: "#FFFFFF",
            overflow: "hidden",
          },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pb: 1,
          borderBottom: `1px solid ${TOKENS.borderSubtle}`,
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 900, color: "#FFFFFF" }}>
            🎉 Share Festive Achievement
          </Typography>
          <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 600 }}>
            Share your score, CT & Holiday 2027 card with friends
          </Typography>
        </Box>
        <IconButton
          id="share-modal-close-btn"
          onClick={onClose}
          aria-label="Close share modal"
          sx={{ color: TOKENS.textSecondary, "&:hover": { color: "#FFFFFF" } }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2, pb: 2.5 }}>
        {/* Live HD Festive Score Card Preview */}
        {previewUrl && (
          <Box
            sx={{
              mb: 2,
              borderRadius: "14px",
              overflow: "hidden",
              border: `1px solid ${theme.borderGlow}`,
              boxShadow: "0 10px 28px rgba(0, 0, 0, 0.45)",
              bgcolor: theme.arenaBgHex,
            }}
          >
            <img
              id="share-card-preview-img"
              src={previewUrl}
              alt="DVCubie2026 Festive Score Card Preview"
              style={{ width: "100%", height: "auto", display: "block" }}
            />
          </Box>
        )}

        {/* 5 Social Platforms Grid */}
        <Typography
          variant="caption"
          sx={{
            color: TOKENS.textSecondary,
            fontWeight: 800,
            letterSpacing: "0.06em",
            display: "block",
            mb: 1,
          }}
        >
          SHARE TO SOCIAL MEDIA
        </Typography>

        <Grid container spacing={1.1} sx={{ mb: 2 }}>
          <Grid size={{ xs: 6, sm: 4 }}>
            <Button
              id="share-facebook-btn"
              fullWidth
              variant="contained"
              startIcon={<FacebookIcon />}
              onClick={() => void handlePlatformShare("facebook")}
              sx={{
                bgcolor: "#1877F2",
                color: "#FFFFFF",
                fontWeight: 800,
                py: 1,
                borderRadius: "12px",
                "&:hover": { bgcolor: "#166FE5" },
              }}
            >
              Facebook
            </Button>
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <Button
              id="share-x-btn"
              fullWidth
              variant="contained"
              startIcon={<XIcon sx={{ fontSize: "1rem !important" }} />}
              onClick={() => void handlePlatformShare("x")}
              sx={{
                bgcolor: "#111827",
                border: "1px solid rgba(255,255,255,0.22)",
                color: "#FFFFFF",
                fontWeight: 800,
                py: 1,
                borderRadius: "12px",
                "&:hover": { bgcolor: "#1F2937" },
              }}
            >
              Twitter / X
            </Button>
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <Button
              id="share-pinterest-btn"
              fullWidth
              variant="contained"
              startIcon={<PinterestIcon />}
              onClick={() => void handlePlatformShare("pinterest")}
              sx={{
                bgcolor: "#E60023",
                color: "#FFFFFF",
                fontWeight: 800,
                py: 1,
                borderRadius: "12px",
                "&:hover": { bgcolor: "#CC001F" },
              }}
            >
              Pinterest
            </Button>
          </Grid>
          <Grid size={{ xs: 6, sm: 6 }}>
            <Button
              id="share-instagram-btn"
              fullWidth
              variant="contained"
              startIcon={<InstagramIcon />}
              onClick={() => void handlePlatformShare("instagram")}
              sx={{
                background: "linear-gradient(135deg, #F58529 0%, #DD2A7B 52%, #8134AF 100%)",
                color: "#FFFFFF",
                fontWeight: 800,
                py: 1,
                borderRadius: "12px",
                "&:hover": { filter: "brightness(1.08)" },
              }}
            >
              Instagram
            </Button>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Button
              id="share-youtube-btn"
              fullWidth
              variant="contained"
              startIcon={<YouTubeIcon />}
              onClick={() => void handlePlatformShare("youtube")}
              sx={{
                bgcolor: "#FF0000",
                color: "#FFFFFF",
                fontWeight: 800,
                py: 1,
                borderRadius: "12px",
                "&:hover": { bgcolor: "#DC2626" },
              }}
            >
              YouTube
            </Button>
          </Grid>
        </Grid>

        {/* Utility Actions: Download PNG, Copy Caption, Native Share */}
        <Box display="flex" flexWrap="wrap" gap={1}>
          <Button
            id="share-download-png-btn"
            variant="outlined"
            disabled={downloading}
            startIcon={<DownloadRoundedIcon />}
            onClick={() => void downloadScoreCard()}
            sx={{
              flex: 1,
              minWidth: 140,
              borderRadius: "11px",
              borderColor: "rgba(251, 191, 36, 0.45)",
              color: "#FDE047",
              fontWeight: 800,
              "&:hover": { borderColor: "#FDE047", bgcolor: "rgba(251, 191, 36, 0.12)" },
            }}
          >
            {downloading ? "Saving..." : "Download PNG"}
          </Button>
          <Button
            id="share-copy-caption-btn"
            variant="outlined"
            startIcon={<ContentCopyRoundedIcon />}
            onClick={async () => {
              const ok = await copyCaption();
              onToast(ok ? "📋 Festive share caption copied!" : "⚠️ Copy failed — please copy manually.");
            }}
            sx={{
              flex: 1,
              minWidth: 140,
              borderRadius: "11px",
              borderColor: "rgba(56, 189, 248, 0.45)",
              color: "#38BDF8",
              fontWeight: 800,
              "&:hover": { borderColor: "#38BDF8", bgcolor: "rgba(56, 189, 248, 0.12)" },
            }}
          >
            Copy Caption
          </Button>
          {canNativeShare && (
            <Button
              id="share-native-btn"
              variant="outlined"
              startIcon={<ShareRoundedIcon />}
              onClick={() => void handleNativeShare()}
              sx={{
                flex: 1,
                minWidth: 140,
                borderRadius: "11px",
                borderColor: "rgba(168, 85, 247, 0.45)",
                color: "#C084FC",
                fontWeight: 800,
                "&:hover": { borderColor: "#C084FC", bgcolor: "rgba(168, 85, 247, 0.12)" },
              }}
            >
              Device Share
            </Button>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
};
