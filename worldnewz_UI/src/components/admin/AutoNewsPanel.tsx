import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  FormControlLabel,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import SaveIcon from "@mui/icons-material/Save";
import RefreshIcon from "@mui/icons-material/Refresh";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import {
  clearAutoNewsDryRunHistory,
  fetchAutoNewsClusters,
  fetchAutoNewsRecords,
  fetchAutoNewsRuns,
  fetchAutoNewsStatus,
  triggerAutoNewsRun,
  updateAutoNewsConfig,
} from "../../api/apiClient";
import type {
  AutoNewsCluster,
  AutoNewsConfig,
  AutoNewsRecord,
  AutoNewsRunLog,
  AutoNewsStatusResponse,
} from "../../api/apiClient";
import { useToast } from "../../context/ToastContext";

interface AutoNewsPanelProps {
  token: string;
  onUnauthorized?: (err: unknown) => boolean;
}

export const AutoNewsPanel: React.FC<AutoNewsPanelProps> = ({ token, onUnauthorized }) => {
  const { showToast } = useToast();
  const [status, setStatus] = useState<AutoNewsStatusResponse | null>(null);
  const [configDraft, setConfigDraft] = useState<AutoNewsConfig | null>(null);
  const [countriesInput, setCountriesInput] = useState("in, us, gb");
  const [runs, setRuns] = useState<AutoNewsRunLog[]>([]);
  const [records, setRecords] = useState<AutoNewsRecord[]>([]);
  const [clusters, setClusters] = useState<AutoNewsCluster[]>([]);

  const [subTab, setSubTab] = useState(0); // 0: Runs, 1: History, 2: Clusters
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearingDryRun, setClearingDryRun] = useState(false);
  const [runningMode, setRunningMode] = useState<"dry" | "live" | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, runsRes, recordsRes, clustersRes] = await Promise.all([
        fetchAutoNewsStatus(token),
        fetchAutoNewsRuns(token, 15),
        fetchAutoNewsRecords(token, { status: statusFilter, search: searchTerm || undefined, limit: 50 }),
        fetchAutoNewsClusters(token, 72),
      ]);
      setStatus(statusRes.data);
      setConfigDraft(statusRes.data.config);
      setCountriesInput(statusRes.data.config.countries.join(", "));
      setRuns(runsRes.data);
      setRecords(recordsRes.data);
      setClusters(clustersRes.data);
    } catch (err) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to load AutoNews pipeline status.", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, searchTerm, onUnauthorized, showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveConfig = async () => {
    if (!configDraft) return;
    setSaving(true);
    try {
      const parsedCountries = countriesInput
        .split(",")
        .map((c) => c.trim().toLowerCase())
        .filter((c) => c.length >= 2);
      const payload: AutoNewsConfig = {
        ...configDraft,
        countries: parsedCountries.length > 0 ? parsedCountries : ["in", "us"],
      };
      const res = await updateAutoNewsConfig(token, payload);
      setConfigDraft(res.data.config);
      setCountriesInput(res.data.config.countries.join(", "));
      showToast(res.data.message, "success");
      await loadAll();
    } catch (err) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to save AutoNews configuration.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRun = async (dryRun: boolean) => {
    setRunningMode(dryRun ? "dry" : "live");
    try {
      const res = await triggerAutoNewsRun(token, dryRun);
      showToast(res.data.summaryMessage || "AutoNews cycle finished.", res.data.status === "Failed" ? "error" : "success");
      await loadAll();
    } catch (err) {
      if (!onUnauthorized?.(err)) {
        showToast("AutoNews cycle failed.", "error");
      }
    } finally {
      setRunningMode(null);
    }
  };

  const handleClearDryRun = async () => {
    setClearingDryRun(true);
    try {
      const res = await clearAutoNewsDryRunHistory(token);
      showToast(res.data.message || "Dry-run history cleared.", "success");
      await loadAll();
    } catch (err) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to clear dry-run history.", "error");
      }
    } finally {
      setClearingDryRun(false);
    }
  };

  const dynamicSubtitle = status
    ? status.config.enabled
      ? status.config.dryRunMode
        ? `Dry-Run scheduler active · previews every ${status.config.refreshIntervalHours}h without modifying NewsArticles.`
        : `Live Sync active · scheduled every ${status.config.refreshIntervalHours}h via INewsApiService circuit breaker.`
      : status.config.dryRunMode
        ? "Scheduler paused · Dry-Run mode enabled (manual preview only)."
        : "Scheduler paused · Live Sync ready (manual trigger only)."
    : "Modular collector synced with INewsApiService circuit breaker.";

  const statusChipColor = (s: string) =>
    s === "Accepted" || s === "Completed"
      ? "success"
      : s === "Duplicate" || s === "Clustered" || s === "Partial"
        ? "warning"
        : s === "Rejected" || s === "Failed"
          ? "error"
          : "default";

  return (
    <Card id="admin-autonews-panel">
      <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <AutoAwesomeIcon color="primary" />
            <Box>
              <Typography variant="h6" sx={{ lineHeight: 1.2, textTransform: "none" }}>
                AutoNews Pipeline (Deduplication, Clustering &amp; Quality Scoring)
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {dynamicSubtitle}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            <Button
              id="admin-autonews-refresh-btn"
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon />}
              disabled={loading}
              onClick={() => void loadAll()}
            >
              Refresh
            </Button>
            {status && status.dryRunRunsCount > 0 && (
              <Button
                id="admin-autonews-clear-dryrun-btn"
                size="small"
                variant="outlined"
                color="warning"
                startIcon={clearingDryRun ? <CircularProgress size={14} color="inherit" /> : <DeleteSweepIcon />}
                disabled={clearingDryRun || runningMode !== null}
                onClick={() => void handleClearDryRun()}
              >
                {clearingDryRun ? "Clearing..." : `Clear Dry-Run (${status.dryRunRunsCount})`}
              </Button>
            )}
            <Button
              id="admin-autonews-dryrun-btn"
              size="small"
              variant="outlined"
              startIcon={runningMode === "dry" ? <CircularProgress size={14} /> : <PlayArrowIcon />}
              disabled={runningMode !== null || status?.isRunning}
              onClick={() => void handleRun(true)}
            >
              {runningMode === "dry" ? "Running..." : "Run Dry-Run"}
            </Button>
            <Button
              id="admin-autonews-liverun-btn"
              size="small"
              variant="contained"
              startIcon={runningMode === "live" ? <CircularProgress size={14} color="inherit" /> : <PlayArrowIcon />}
              disabled={runningMode !== null || status?.isRunning}
              onClick={() => void handleRun(false)}
            >
              {runningMode === "live" ? "Syncing..." : "Run Live Sync"}
            </Button>
          </Box>
        </Box>

        {status && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
            <Chip
              size="small"
              color="success"
              label={
                status.dryRunRunsCount > 0
                  ? `Live Accepted: ${status.liveAccepted}`
                  : `Accepted: ${status.totalAccepted}`
              }
            />
            {status.dryRunRunsCount > 0 && (
              <Chip
                size="small"
                color="success"
                variant="outlined"
                label={`Dry-Run Preview: ${Math.max(0, status.totalAccepted - status.liveAccepted)}`}
              />
            )}
            <Chip size="small" color="warning" label={`Clustered: ${status.totalClustered}`} />
            <Chip size="small" color="warning" variant="outlined" label={`Duplicates: ${status.totalDuplicates}`} />
            <Chip size="small" color="error" variant="outlined" label={`Rejected: ${status.totalRejected}`} />
            <Chip size="small" variant="outlined" label={`Errors: ${status.totalErrors}`} />
            {status.nextScheduledRunAtUtc && (
              <Chip
                size="small"
                color="info"
                variant="outlined"
                label={`Next run: ${new Date(status.nextScheduledRunAtUtc).toLocaleString()}`}
              />
            )}
          </Box>
        )}

        {status?.lastRun?.summaryMessage && (
          <Alert severity={status.lastRun.status === "Failed" ? "error" : "info"}>
            <strong>Last run ({status.lastRun.status}):</strong> {status.lastRun.summaryMessage}
          </Alert>
        )}

        {configDraft && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              border: "1px solid",
              borderColor: "divider",
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "auto auto 0.7fr 0.8fr 0.8fr 1.2fr auto" },
              gap: 1.25,
              alignItems: "center",
            }}
          >
            <FormControlLabel
              control={
                <Switch
                  id="admin-autonews-enabled-switch"
                  checked={configDraft.enabled}
                  onChange={(e) => setConfigDraft({ ...configDraft, enabled: e.target.checked })}
                />
              }
              label="Auto Schedule"
            />
            <FormControlLabel
              control={
                <Switch
                  id="admin-autonews-dryrun-switch"
                  checked={configDraft.dryRunMode}
                  onChange={(e) => setConfigDraft({ ...configDraft, dryRunMode: e.target.checked })}
                />
              }
              label="Dry-Run"
            />
            <TextField
              id="admin-autonews-interval-input"
              label="Interval (hrs)"
              type="number"
              size="small"
              inputProps={{ min: 1, max: 48 }}
              value={configDraft.refreshIntervalHours}
              onChange={(e) =>
                setConfigDraft({ ...configDraft, refreshIntervalHours: Math.max(1, Number(e.target.value) || 6) })
              }
            />
            <TextField
              id="admin-autonews-minscore-input"
              label="Min Score"
              type="number"
              size="small"
              inputProps={{ min: 0, max: 100 }}
              value={configDraft.minQualityScore}
              onChange={(e) =>
                setConfigDraft({ ...configDraft, minQualityScore: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })
              }
            />
            <TextField
              id="admin-autonews-maxcycle-input"
              label="Max / Cycle"
              type="number"
              size="small"
              inputProps={{ min: 10, max: 300 }}
              value={configDraft.maxArticlesPerCycle}
              onChange={(e) =>
                setConfigDraft({ ...configDraft, maxArticlesPerCycle: Math.min(300, Math.max(10, Number(e.target.value) || 80)) })
              }
            />
            <TextField
              id="admin-autonews-countries-input"
              label="Countries (CSV)"
              size="small"
              value={countriesInput}
              onChange={(e) => setCountriesInput(e.target.value)}
            />
            <Button
              id="admin-autonews-save-config-btn"
              variant="outlined"
              startIcon={<SaveIcon />}
              disabled={saving}
              onClick={() => void handleSaveConfig()}
              sx={{ height: 40, whiteSpace: "nowrap" }}
            >
              {saving ? "Saving..." : "Save"}
            </Button>
          </Box>
        )}

        <Tabs value={subTab} onChange={(_, v) => setSubTab(v)} sx={{ borderBottom: "1px solid", borderColor: "divider" }}>
          <Tab id="admin-autonews-tab-runs" label={`Run Logs (${runs.length})`} />
          <Tab id="admin-autonews-tab-history" label={`Processed History (${records.length})`} />
          <Tab id="admin-autonews-tab-clusters" label={`Event Clusters (${clusters.length})`} />
        </Tabs>

        {subTab === 0 && (
          <TableContainer sx={{ maxHeight: 340 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Started</TableCell>
                  <TableCell>Mode</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Collected</TableCell>
                  <TableCell>Accepted</TableCell>
                  <TableCell>Clustered</TableCell>
                  <TableCell>Duplicates</TableCell>
                  <TableCell>Rejected</TableCell>
                  <TableCell>Errors</TableCell>
                  <TableCell>ms</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {runs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10}>
                      <Typography variant="body2" color="text.secondary">
                        No AutoNews runs recorded yet. Click <strong>Run Dry-Run</strong> to safely preview scoring &amp; deduplication.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  runs.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{new Date(r.startedAtUtc).toLocaleString()}</TableCell>
                      <TableCell>{`${r.triggerSource}${r.dryRun ? " (Dry)" : ""}`}</TableCell>
                      <TableCell>
                        <Chip size="small" color={statusChipColor(r.status)} label={r.status} />
                      </TableCell>
                      <TableCell>{r.collectedCount}</TableCell>
                      <TableCell>{r.acceptedCount}</TableCell>
                      <TableCell>{r.clusteredCount}</TableCell>
                      <TableCell>{r.duplicateCount}</TableCell>
                      <TableCell>{r.rejectedCount}</TableCell>
                      <TableCell>{r.errorCount}</TableCell>
                      <TableCell>{r.durationMs}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {subTab === 1 && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25 }}>
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel id="admin-autonews-filter-label">Status</InputLabel>
                <Select
                  labelId="admin-autonews-filter-label"
                  id="admin-autonews-status-filter"
                  label="Status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <MenuItem value="all">All</MenuItem>
                  <MenuItem value="Accepted">Accepted</MenuItem>
                  <MenuItem value="Clustered">Clustered</MenuItem>
                  <MenuItem value="Duplicate">Duplicate</MenuItem>
                  <MenuItem value="Rejected">Rejected</MenuItem>
                </Select>
              </FormControl>
              <TextField
                id="admin-autonews-search-input"
                size="small"
                placeholder="Search headline or source..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                sx={{ minWidth: 260 }}
              />
            </Box>

            <TableContainer sx={{ maxHeight: 380 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Headline</TableCell>
                    <TableCell>Cat / Country</TableCell>
                    <TableCell>Source</TableCell>
                    <TableCell>Score</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Notes / Attribution</TableCell>
                    <TableCell align="right">Link</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {records.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7}>
                        <Typography variant="body2" color="text.secondary">
                          No processed articles match this filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    records.map((rec) => (
                      <TableRow key={rec.id}>
                        <TableCell sx={{ maxWidth: 320, fontWeight: 600 }}>{rec.headline}</TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>{`${rec.category} (${rec.country.toUpperCase()})`}</TableCell>
                        <TableCell>{rec.sourceName}</TableCell>
                        <TableCell>{rec.qualityScore.toFixed(0)}</TableCell>
                        <TableCell>
                          <Chip size="small" color={statusChipColor(rec.status)} label={rec.status} />
                        </TableCell>
                        <TableCell sx={{ maxWidth: 240 }}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {rec.rejectionReason || rec.imageAttribution || "—"}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          {rec.originalUrl && (
                            <Link href={rec.originalUrl} target="_blank" rel="noopener noreferrer" aria-label="Open original article">
                              <OpenInNewIcon fontSize="small" />
                            </Link>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {subTab === 2 && (
          clusters.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No multi-article event clusters detected in the last 72 hours yet.
            </Typography>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, maxHeight: 380, overflow: "auto" }}>
              {clusters.map((cluster) => (
                <Box
                  key={cluster.eventClusterKey}
                  sx={{ p: 1.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}
                >
                  <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1, mb: 0.75 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {cluster.leadHeadline}
                    </Typography>
                    <Box sx={{ display: "flex", gap: 0.75 }}>
                      <Chip size="small" label={cluster.category} />
                      <Chip size="small" color="primary" variant="outlined" label={`${cluster.articleCount} stories · ${cluster.publisherCount} publishers`} />
                      <Chip size="small" color="success" variant="outlined" label={`Lead score ${cluster.bestQualityScore.toFixed(0)}`} />
                    </Box>
                  </Box>
                  {cluster.articles.map((a) => (
                    <Typography key={a.id} variant="caption" color="text.secondary" display="block">
                      [{a.status} · {a.qualityScore.toFixed(0)}] <strong>{a.sourceName}:</strong> {a.headline}
                    </Typography>
                  ))}
                </Box>
              ))}
            </Box>
          )
        )}
      </CardContent>
    </Card>
  );
};
