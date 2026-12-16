import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import RefreshIcon from "@mui/icons-material/Refresh";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import type { LeaderboardScore } from "../hooks/useLeaderboard";
import { OUTLINED_BACK_BTN_SX, SCREEN_CONTAINER_SX, TOKENS } from "../styles";
import { formatCompletionTime, formatCubeValue } from "../utils/format";

interface LeaderboardScreenProps {
  leaderboard: LeaderboardScore[];
  loading: boolean;
  activeTab: number;
  score: number;
  highScore: number;
  bestCompletionTimeMs: number | null;
  bestScorerName: string;
  submittedName: string;
  onTabChange: (tab: number) => void;
  onSync: () => void;
  onBack: () => void;
}

const TOP3_COLORS = ["#FBBF24", "#CBD5E1", "#D97706"];

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  leaderboard,
  loading,
  activeTab,
  score,
  highScore,
  bestCompletionTimeMs,
  bestScorerName,
  submittedName,
  onTabChange,
  onSync,
  onBack,
}) => {
  const selfBest = Math.max(score, highScore);
  const sampleFriends = [
    {
      username: bestScorerName ? `${bestScorerName} (Local Best)` : "You (Local Best)",
      points: selfBest,
      completionTimeMs: bestCompletionTimeMs,
      isSelf: true,
    },
    {
      username: "Ganesh_Kumar (Sample)",
      points: 550_000_000,
      completionTimeMs: 108_450,
      isSelf: false,
    },
    {
      username: "AlphaSnake (Sample)",
      points: Math.floor(selfBest * 0.7 + 20),
      completionTimeMs: 64_200,
      isSelf: false,
    },
    {
      username: "BlitzCubes (Sample)",
      points: Math.floor(selfBest * 0.5 + 10),
      completionTimeMs: 49_850,
      isSelf: false,
    },
  ].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const ctA = a.completionTimeMs && a.completionTimeMs > 0 ? a.completionTimeMs : Number.MAX_SAFE_INTEGER;
    const ctB = b.completionTimeMs && b.completionTimeMs > 0 ? b.completionTimeMs : Number.MAX_SAFE_INTEGER;
    return ctA - ctB;
  });

  return (
    <Box sx={{ ...SCREEN_CONTAINER_SX, px: { xs: 1, sm: 2.5 }, py: 1.5, maxWidth: 820, mx: "auto" }}>
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.25} pr={5}>
          <Box>
            <Typography variant="h5" sx={{ color: "#FFFFFF", fontWeight: 900 }}>
              Leaderboard
            </Typography>
            <Typography variant="caption" sx={{ color: TOKENS.textSecondary, fontWeight: 600 }}>
              Ranked by score · ties broken by fastest Completed Time (CT)
            </Typography>
          </Box>
          <Button
            id="leaderboard-sync-btn"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={onSync}
            sx={{
              color: TOKENS.accentLight,
              bgcolor: "rgba(168, 85, 247, 0.14)",
              border: "1px solid rgba(168, 85, 247, 0.3)",
              borderRadius: "10px",
              px: 1.4,
              fontWeight: 700,
              "&:hover": { bgcolor: "rgba(168, 85, 247, 0.25)" },
            }}
          >
            Sync
          </Button>
        </Box>

        {/* Symmetric 50/50 Segmented Pill Switcher */}
        <Box
          role="tablist"
          sx={{
            mb: 1.5,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 0.6,
            bgcolor: "rgba(11, 13, 28, 0.78)",
            borderRadius: "13px",
            p: 0.5,
            border: `1px solid ${TOKENS.borderSubtle}`,
          }}
        >
          {[
            { id: "leaderboard-tab-global", label: "🌍 Global Rankings", value: 0 },
            { id: "leaderboard-tab-friends", label: "👥 Sample Friends", value: 1 },
          ].map((tab) => {
            const selected = activeTab === tab.value;
            return (
              <Button
                key={tab.id}
                id={tab.id}
                role="tab"
                aria-selected={selected}
                onClick={() => onTabChange(tab.value)}
                sx={{
                  borderRadius: "9px",
                  py: 0.85,
                  fontSize: "0.86rem",
                  fontWeight: 800,
                  color: selected ? "#FFFFFF" : TOKENS.textSecondary,
                  bgcolor: selected ? "rgba(168, 85, 247, 0.28)" : "transparent",
                  border: selected ? "1px solid rgba(168, 85, 247, 0.55)" : "1px solid transparent",
                  "&:hover": {
                    bgcolor: selected ? "rgba(168, 85, 247, 0.34)" : "rgba(255, 255, 255, 0.05)",
                    color: "#FFFFFF",
                  },
                }}
              >
                {tab.label}
              </Button>
            );
          })}
        </Box>

        {activeTab === 1 && (
          <Typography variant="caption" sx={{ color: TOKENS.textSecondary, display: "block", mb: 1, textAlign: "center" }}>
            Simulated sample rivals scaled to your local best score & completed time.
          </Typography>
        )}
      </Box>

      {activeTab === 0 && loading ? (
        <Box display="flex" justifyContent="center" py={8} flexGrow={1} alignItems="center">
          <CircularProgress size={30} sx={{ color: TOKENS.accent }} />
        </Box>
      ) : (
        <TableContainer
          component={Box}
          id="leaderboard-data-grid"
          sx={{
            bgcolor: "rgba(11, 13, 28, 0.78)",
            borderRadius: "16px",
            border: `1px solid ${TOKENS.borderSubtle}`,
            maxHeight: "52vh",
            overflowY: "auto",
            flexGrow: 1,
            mb: 2,
          }}
        >
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ bgcolor: TOKENS.shell, color: TOKENS.textSecondary, fontWeight: 800, fontSize: "0.72rem", letterSpacing: "0.05em", borderBottom: `1px solid ${TOKENS.borderSubtle}` }}>
                  RANK
                </TableCell>
                <TableCell sx={{ bgcolor: TOKENS.shell, color: TOKENS.textSecondary, fontWeight: 800, fontSize: "0.72rem", letterSpacing: "0.05em", borderBottom: `1px solid ${TOKENS.borderSubtle}` }}>
                  PLAYER
                </TableCell>
                <TableCell align="right" sx={{ bgcolor: TOKENS.shell, color: TOKENS.textSecondary, fontWeight: 800, fontSize: "0.72rem", letterSpacing: "0.05em", borderBottom: `1px solid ${TOKENS.borderSubtle}` }}>
                  SCORE
                </TableCell>
                <TableCell
                  align="right"
                  title="Completed Time"
                  sx={{ bgcolor: TOKENS.shell, color: TOKENS.cyan, fontWeight: 800, fontSize: "0.72rem", letterSpacing: "0.05em", borderBottom: `1px solid ${TOKENS.borderSubtle}`, whiteSpace: "nowrap" }}
                >
                  CT
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {activeTab === 0 ? (
                leaderboard.length > 0 ? (
                  leaderboard.map((row, idx) => {
                    const isTop3 = idx < 3;
                    const isSelf = Boolean(submittedName && row.username === submittedName);
                    const hasGoldMedal = row.points >= 500_000_000;
                    return (
                      <TableRow
                        key={row.id}
                        sx={{
                          bgcolor: isSelf ? "rgba(251, 191, 36, 0.12)" : "transparent",
                          boxShadow: isSelf ? "inset 3px 0 0 #FBBF24" : "none",
                          "&:hover": { bgcolor: "rgba(168, 85, 247, 0.09)" },
                        }}
                      >
                        <TableCell sx={{ borderBottom: "1px solid rgba(255,255,255,0.05)", color: "#CBD5E1", fontWeight: 800 }}>
                          {isTop3 ? (
                            <Box display="inline-flex" alignItems="center" gap={0.4}>
                              <StarRoundedIcon sx={{ color: TOP3_COLORS[idx], fontSize: 18 }} />
                            </Box>
                          ) : (
                            idx + 1
                          )}
                        </TableCell>
                        <TableCell
                          sx={{
                            fontWeight: isTop3 || isSelf ? 800 : 600,
                            color: isSelf ? TOKENS.best : "#F8FAFC",
                            borderBottom: "1px solid rgba(255,255,255,0.05)",
                          }}
                        >
                          {row.username} {isSelf && "(You)"}
                          {hasGoldMedal && (
                            <span style={{ color: TOKENS.best, fontWeight: 800, marginLeft: 6, fontSize: "0.78rem" }}>
                              🥇 Gold Medal
                            </span>
                          )}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 800,
                            color: isSelf ? TOKENS.best : isTop3 ? TOKENS.accentPink : TOKENS.accentLight,
                            borderBottom: "1px solid rgba(255,255,255,0.05)",
                          }}
                        >
                          {formatCubeValue(row.points)}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 700,
                            fontFamily: TOKENS.fontMono,
                            fontVariantNumeric: "tabular-nums",
                            fontSize: "0.78rem",
                            color: row.completionTimeMs ? TOKENS.cyan : TOKENS.textMuted,
                            borderBottom: "1px solid rgba(255,255,255,0.05)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {formatCompletionTime(row.completionTimeMs)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ color: TOKENS.textSecondary, py: 5, border: 0 }}>
                      No global scores yet. Play a round and claim #1!
                    </TableCell>
                  </TableRow>
                )
              ) : (
                sampleFriends.map((row, idx) => {
                  const isTop3 = idx < 3;
                  const hasGoldMedal = row.points >= 500_000_000;
                  return (
                    <TableRow
                      key={row.username}
                      sx={{
                        bgcolor: row.isSelf ? "rgba(251, 191, 36, 0.12)" : "transparent",
                        boxShadow: row.isSelf ? "inset 3px 0 0 #FBBF24" : "none",
                        "&:hover": { bgcolor: "rgba(168, 85, 247, 0.09)" },
                      }}
                    >
                      <TableCell sx={{ borderBottom: "1px solid rgba(255,255,255,0.05)", color: "#CBD5E1", fontWeight: 800 }}>
                        {isTop3 ? <StarRoundedIcon sx={{ color: TOP3_COLORS[idx], fontSize: 18 }} /> : idx + 1}
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 800,
                          color: row.isSelf ? TOKENS.best : "#F8FAFC",
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                        }}
                      >
                        {row.username}
                        {hasGoldMedal && (
                          <span style={{ color: TOKENS.best, fontWeight: 800, marginLeft: 6, fontSize: "0.78rem" }}>
                            🥇 Gold Medal
                          </span>
                        )}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 800,
                          color: row.isSelf ? TOKENS.best : isTop3 ? TOKENS.accentPink : TOKENS.accentLight,
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                        }}
                      >
                        {formatCubeValue(row.points)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 700,
                          fontFamily: TOKENS.fontMono,
                          fontVariantNumeric: "tabular-nums",
                          fontSize: "0.78rem",
                          color: row.completionTimeMs ? TOKENS.cyan : TOKENS.textMuted,
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatCompletionTime(row.completionTimeMs)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Button id="leaderboard-back-btn" onClick={onBack} variant="outlined" fullWidth sx={OUTLINED_BACK_BTN_SX}>
        Back to Menu
      </Button>
    </Box>
  );
};
