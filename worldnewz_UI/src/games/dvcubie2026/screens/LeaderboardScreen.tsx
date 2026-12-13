import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import CircularProgress from "@mui/material/CircularProgress";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import RefreshIcon from "@mui/icons-material/Refresh";
import StarIcon from "@mui/icons-material/Star";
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

const TOP3_COLORS = ["#fbbf24", "#cbd5e1", "#d97706"];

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
    <Box sx={{ ...SCREEN_CONTAINER_SX, px: { xs: 1, sm: 2 }, py: 1 }}>
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={1} pr={5}>
          <Typography variant="h5" fontWeight={900} sx={{ color: TOKENS.accent }}>
            LEADERBOARD
          </Typography>
          <Button
            id="leaderboard-sync-btn"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={onSync}
            sx={{ color: TOKENS.accentPink, textTransform: "none", minWidth: 0, fontWeight: 700 }}
          >
            Sync
          </Button>
        </Box>

        <Tabs
          value={activeTab}
          onChange={(_, newVal: number) => onTabChange(newVal)}
          variant="fullWidth"
          textColor="secondary"
          indicatorColor="secondary"
          sx={{ mb: 1.5, borderBottom: "1px solid rgba(255,255,255,0.08)" }}
        >
          <Tab id="leaderboard-tab-global" label="🌍 Global" sx={{ textTransform: "none", fontWeight: 700 }} />
          <Tab id="leaderboard-tab-friends" label="👥 Sample Friends" sx={{ textTransform: "none", fontWeight: 700 }} />
        </Tabs>

        {activeTab === 1 && (
          <Typography variant="caption" sx={{ color: TOKENS.textSecondary, display: "block", mb: 1, textAlign: "center" }}>
            Simulated sample rivals scaled to your local best score & completed time.
          </Typography>
        )}
      </Box>

      {activeTab === 0 && loading ? (
        <Box display="flex" justifyContent="center" py={8} flexGrow={1} alignItems="center">
          <CircularProgress size={30} sx={{ color: TOKENS.accentPink }} />
        </Box>
      ) : (
        <TableContainer
          component={Box}
          id="leaderboard-data-grid"
          sx={{ background: "transparent", maxHeight: "48vh", overflowY: "auto", flexGrow: 1, mb: 2 }}
        >
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ bgcolor: TOKENS.shell, color: TOKENS.textSecondary, fontWeight: 700, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  Rank
                </TableCell>
                <TableCell sx={{ bgcolor: TOKENS.shell, color: TOKENS.textSecondary, fontWeight: 700, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  Player
                </TableCell>
                <TableCell align="right" sx={{ bgcolor: TOKENS.shell, color: TOKENS.textSecondary, fontWeight: 700, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  Score
                </TableCell>
                <TableCell
                  align="right"
                  title="Completed Time"
                  sx={{ bgcolor: TOKENS.shell, color: "#38bdf8", fontWeight: 700, borderBottom: "1px solid rgba(255,255,255,0.08)", whiteSpace: "nowrap" }}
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
                          bgcolor: isSelf ? "rgba(251, 191, 36, 0.14)" : "transparent",
                          boxShadow: isSelf ? "inset 0 0 10px rgba(251, 191, 36, 0.25)" : "none",
                          "&:hover": { bgcolor: "rgba(255,255,255,0.04)" },
                        }}
                      >
                        <TableCell sx={{ borderBottom: "1px solid rgba(255,255,255,0.05)", color: "#cbd5e1" }}>
                          {isTop3 ? <StarIcon sx={{ color: TOP3_COLORS[idx], fontSize: 16 }} /> : idx + 1}
                        </TableCell>
                        <TableCell
                          sx={{
                            fontWeight: isTop3 || isSelf ? 800 : 500,
                            color: isSelf ? TOKENS.best : "#fff",
                            borderBottom: "1px solid rgba(255,255,255,0.05)",
                          }}
                        >
                          {row.username} {isSelf && "(You)"}
                          {hasGoldMedal && (
                            <span style={{ color: TOKENS.best, fontWeight: 800, marginLeft: 6 }}>
                              🥇 Gold Medal
                            </span>
                          )}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 800,
                            color: isSelf ? TOKENS.best : isTop3 ? TOKENS.accentPink : TOKENS.accent,
                            borderBottom: "1px solid rgba(255,255,255,0.05)",
                          }}
                        >
                          {formatCubeValue(row.points)}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 700,
                            fontFamily: '"JetBrains Mono", monospace',
                            fontVariantNumeric: "tabular-nums",
                            fontSize: "0.78rem",
                            color: row.completionTimeMs ? "#38bdf8" : "#64748b",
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
                    <TableCell colSpan={4} align="center" sx={{ color: TOKENS.textSecondary, py: 4, border: 0 }}>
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
                        bgcolor: row.isSelf ? "rgba(251, 191, 36, 0.14)" : "transparent",
                        boxShadow: row.isSelf ? "inset 0 0 10px rgba(251, 191, 36, 0.25)" : "none",
                        "&:hover": { bgcolor: "rgba(255,255,255,0.04)" },
                      }}
                    >
                      <TableCell sx={{ borderBottom: "1px solid rgba(255,255,255,0.05)", color: "#cbd5e1" }}>
                        {isTop3 ? <StarIcon sx={{ color: TOP3_COLORS[idx], fontSize: 16 }} /> : idx + 1}
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 800,
                          color: row.isSelf ? TOKENS.best : "#fff",
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                        }}
                      >
                        {row.username}
                        {hasGoldMedal && (
                          <span style={{ color: TOKENS.best, fontWeight: 800, marginLeft: 6 }}>
                            🥇 Gold Medal
                          </span>
                        )}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 800,
                          color: row.isSelf ? TOKENS.best : isTop3 ? TOKENS.accentPink : TOKENS.accent,
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                        }}
                      >
                        {formatCubeValue(row.points)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 700,
                          fontFamily: '"JetBrains Mono", monospace',
                          fontVariantNumeric: "tabular-nums",
                          fontSize: "0.78rem",
                          color: row.completionTimeMs ? "#38bdf8" : "#64748b",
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
