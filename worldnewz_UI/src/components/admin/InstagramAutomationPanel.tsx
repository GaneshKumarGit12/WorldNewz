import React, { useState, useEffect, useCallback } from "react";
import {
  fetchInstagramConfigStatus,
  fetchInstagramAccounts,
  discoverInstagramAccounts,
  saveInstagramAccounts,
  updateInstagramAccount,
  toggleInstagramAccount,
  deleteInstagramAccount,
  testInstagramPost,
  fetchInstagramLogs,
  runInstagramAutoPostNow,
} from "../../api/apiClient";
import { useToast } from "../../context/ToastContext";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardActions from "@mui/material/CardActions";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import Avatar from "@mui/material/Avatar";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Table from "@mui/material/Table";
import TableHead from "@mui/material/TableHead";
import TableBody from "@mui/material/TableBody";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";

import InstagramIcon from "@mui/icons-material/Instagram";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import DeleteIcon from "@mui/icons-material/Delete";
import SendIcon from "@mui/icons-material/Send";
import EditIcon from "@mui/icons-material/Edit";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

const CATEGORY_OPTIONS: Array<{ slug: string; label: string }> = [
  { slug: "*", label: "All Categories" },
  { slug: "discover", label: "Top Stories (Discover)" },
  { slug: "politics", label: "Politics" },
  { slug: "local-news", label: "Local News (India)" },
  { slug: "technology", label: "Technology" },
  { slug: "ai", label: "AI (Keyword-filtered)" },
  { slug: "business", label: "Business" },
  { slug: "money", label: "Money & Markets" },
  { slug: "sports", label: "Sports" },
  { slug: "science-health", label: "Science & Health" },
  { slug: "entertainment", label: "Entertainment" },
  { slug: "education", label: "Education" },
  { slug: "lifestyle", label: "Lifestyle" },
  { slug: "food", label: "Food" },
  { slug: "travel", label: "Travel" },
  { slug: "opinion", label: "Opinion" },
  { slug: "trending", label: "Trending" },
];

interface InstagramAccount {
  igUserId: string;
  username: string;
  name: string;
  profilePictureUrl?: string | null;
  linkedPageId: string;
  linkedPageName?: string;
  hasLinkedToken?: boolean;
  isActive: boolean;
  assignedCategories: string;
  keywordFilters: string;
  maxPostsPerDay: number;
  minIntervalMinutes: number;
  lastPostTime?: string | null;
  lastError?: string | null;
  postsToday?: number;
  includeOnSave?: boolean;
  alreadySaved?: boolean;
}

interface IgConfigStatus {
  graphApiVersion: string;
  linkedFacebookPagesAvailable: number;
  connectedInstagramAccounts: number;
  requiredPermissions: string[];
}

interface IgPostLog {
  id: number;
  igUserId: string;
  username: string;
  category: string;
  articleTitle: string;
  imageUrl: string;
  sharedLink: string;
  containerId?: string | null;
  instagramMediaId?: string | null;
  status: string;
  retryCount: number;
  errorMessage?: string | null;
  postedAtUtc: string;
}

interface Props {
  onUnauthorized?: (err: any) => boolean;
  onSettingsChanged?: () => void;
}

const parseCategories = (raw?: string): string[] => {
  if (!raw || raw.trim() === "" || raw.trim() === "*") return ["*"];
  const parts = raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return parts.length === 0 ? ["*"] : parts;
};

const toggleCategorySelection = (currentRaw: string, slug: string): string => {
  if (slug === "*") return "*";
  const current = parseCategories(currentRaw).filter((c) => c !== "*");
  const next = current.includes(slug) ? current.filter((c) => c !== slug) : [...current, slug];
  return next.length === 0 ? "*" : next.join(",");
};

const formatUtcDate = (value?: string | null) => {
  if (!value) return "Never";
  const d = new Date(value.endsWith("Z") ? value : `${value}Z`);
  return isNaN(d.getTime()) ? value : d.toLocaleString();
};

export const InstagramAutomationPanel: React.FC<Props> = ({ onUnauthorized, onSettingsChanged }) => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [runningCheck, setRunningCheck] = useState(false);
  const [configStatus, setConfigStatus] = useState<IgConfigStatus | null>(null);
  const [accounts, setAccounts] = useState<InstagramAccount[]>([]);
  const [discovered, setDiscovered] = useState<InstagramAccount[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [logs, setLogs] = useState<IgPostLog[]>([]);
  const [editing, setEditing] = useState<InstagramAccount | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ type: "activate" | "test" | "delete"; account: InstagramAccount } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, accRes, logRes] = await Promise.all([
        fetchInstagramConfigStatus().catch(() => ({ data: null })),
        fetchInstagramAccounts(),
        fetchInstagramLogs(undefined, 50).catch(() => ({ data: [] })),
      ]);
      if (statusRes.data) setConfigStatus(statusRes.data);
      setAccounts(Array.isArray(accRes.data) ? accRes.data : []);
      setLogs(Array.isArray(logRes.data) ? logRes.data : []);
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to load Instagram settings.", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDiscover = async () => {
    setDiscovering(true);
    setWarnings([]);
    try {
      const res = await discoverInstagramAccounts();
      const found: InstagramAccount[] = (res.data?.accounts || []).map((a: any) => ({
        ...a,
        // Safe Test-First default: new IG accounts are saved PAUSED until tested
        isActive: false,
        assignedCategories: "*",
        keywordFilters: "",
        maxPostsPerDay: 6,
        minIntervalMinutes: 60,
        includeOnSave: !a.alreadySaved,
      }));
      setDiscovered(found);
      setWarnings(Array.isArray(res.data?.warnings) ? res.data.warnings : []);
      showToast(
        found.length > 0
          ? `Found ${found.length} linked Instagram account(s)! Saved paused so you can test first.`
          : "No linked Instagram Business/Creator accounts found. Check warnings below.",
        found.length > 0 ? "success" : "warning"
      );
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Discovery failed: " + (err.response?.data?.details || err.response?.data?.error || err.message), "error");
      }
    } finally {
      setDiscovering(false);
    }
  };

  const toSave = discovered.filter((a) => a.includeOnSave);

  const handleSaveDiscovered = async () => {
    if (toSave.length === 0) {
      showToast("Select at least one Instagram account to save.", "warning");
      return;
    }
    setLoading(true);
    try {
      await saveInstagramAccounts(
        toSave.map((a) => ({
          igUserId: a.igUserId,
          username: a.username,
          name: a.name,
          profilePictureUrl: a.profilePictureUrl,
          linkedPageId: a.linkedPageId,
          isActive: false, // Test-First safety: always start paused
          assignedCategories: a.assignedCategories || "*",
          keywordFilters: a.keywordFilters || "",
          maxPostsPerDay: Number(a.maxPostsPerDay) || 6,
          minIntervalMinutes: Number(a.minIntervalMinutes) || 60,
        }))
      );
      showToast(`Saved ${toSave.length} Instagram account(s) (Paused). Run a Test Post before activating!`, "success");
      setDiscovered([]);
      setWarnings([]);
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to save Instagram accounts: " + (err.response?.data?.error || err.message), "error");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRequest = async (acc: InstagramAccount) => {
    if (!acc.isActive) {
      setConfirmAction({ type: "activate", account: acc });
    } else {
      try {
        await toggleInstagramAccount(acc.igUserId);
        setAccounts((prev) => prev.map((a) => (a.igUserId === acc.igUserId ? { ...a, isActive: false } : a)));
        showToast(`@${acc.username} paused.`, "success");
        onSettingsChanged?.();
      } catch (err: any) {
        if (!onUnauthorized?.(err)) showToast("Failed to pause account.", "error");
      }
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.type === "activate") {
        await toggleInstagramAccount(confirmAction.account.igUserId);
        setAccounts((prev) => prev.map((a) => (a.igUserId === confirmAction.account.igUserId ? { ...a, isActive: true } : a)));
        showToast(`@${confirmAction.account.username} auto-publishing activated!`, "success");
      } else if (confirmAction.type === "delete") {
        await deleteInstagramAccount(confirmAction.account.igUserId);
        setAccounts((prev) => prev.filter((a) => a.igUserId !== confirmAction.account.igUserId));
        showToast(`@${confirmAction.account.username} removed (Facebook untouched).`, "success");
      } else if (confirmAction.type === "test") {
        showToast("Publishing live Instagram image test post...", "info");
        const res = await testInstagramPost(confirmAction.account.igUserId);
        showToast(res.data?.message || "Test post published!", "success");
      }
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast(err.response?.data?.details || err.response?.data?.error || err.message || "Action failed.", "error");
        await loadAll();
      }
    } finally {
      setConfirmBusy(false);
      setConfirmAction(null);
    }
  };

  const handleRunManualCheck = async () => {
    setRunningCheck(true);
    try {
      const res = await runInstagramAutoPostNow(false);
      showToast(res.data?.summary || "Instagram auto-post check finished.", res.data?.failed > 0 ? "warning" : res.data?.posted > 0 ? "success" : "info");
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) showToast("Check failed: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setRunningCheck(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setSavingEdit(true);
    try {
      await updateInstagramAccount(editing.igUserId, {
        isActive: editing.isActive,
        assignedCategories: editing.assignedCategories || "*",
        keywordFilters: editing.keywordFilters || "",
        maxPostsPerDay: Math.max(0, Math.min(50, Number(editing.maxPostsPerDay) || 0)),
        minIntervalMinutes: Math.max(0, Math.min(1440, Number(editing.minIntervalMinutes) || 0)),
      });
      showToast("Instagram routing & limits updated.", "success");
      setEditing(null);
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) showToast("Failed to update: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const renderCategorySelector = (selectedRaw: string, onChange: (next: string) => void, idPrefix: string) => {
    const selected = parseCategories(selectedRaw);
    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1 }}>
        {CATEGORY_OPTIONS.map((opt) => {
          const isSelected = selected.includes(opt.slug);
          return (
            <Chip
              key={opt.slug}
              id={`${idPrefix}-cat-${opt.slug}`}
              label={opt.label}
              size="small"
              clickable
              color={isSelected ? "secondary" : "default"}
              variant={isSelected ? "filled" : "outlined"}
              onClick={() => onChange(toggleCategorySelection(selectedRaw, opt.slug))}
            />
          );
        })}
      </Box>
    );
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
          <InstagramIcon sx={{ color: "#E4405F" }} />
          <Typography variant="h6">Instagram Publishing &amp; Routing</Typography>
          <Chip size="small" color="success" variant="outlined" label="Unified scheduler (reuses Facebook tokens)" />
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Tooltip title="Instagram shares the same 10-minute background scheduler as Facebook, with completely independent caps, gaps, logs, and active toggles.">
            <span>
              <Button
                id="ig-manual-check-btn"
                size="small"
                variant="outlined"
                startIcon={runningCheck ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
                onClick={handleRunManualCheck}
                disabled={loading || runningCheck || accounts.filter((a) => a.isActive).length === 0}
              >
                {runningCheck ? "Checking..." : "Manual Check"}
              </Button>
            </span>
          </Tooltip>
          <Button id="ig-refresh-btn" size="small" variant="outlined" startIcon={<RefreshIcon />} onClick={loadAll} disabled={loading}>
            Refresh Accounts &amp; Logs
          </Button>
        </Box>
      </Box>

      {configStatus && (
        <Alert severity={configStatus.linkedFacebookPagesAvailable > 0 ? "info" : "warning"}>
          Graph API <strong>{configStatus.graphApiVersion}</strong> ·{" "}
          <strong>{configStatus.linkedFacebookPagesAvailable}</strong> connected Facebook Page(s) available for token reuse (zero duplicate credentials stored).
          {configStatus.linkedFacebookPagesAvailable === 0 && " Connect a Facebook Page first under Manage Facebook Pages."}
        </Alert>
      )}

      <Grid container spacing={2.5}>
        {/* Left: Discover + Setup Checklist */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper elevation={1} sx={{ p: 2.5, mb: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
              Discover Linked Instagram Accounts
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Scans your saved Facebook Pages for linked <strong>Instagram Business / Creator</strong> accounts using the stored server-side Page tokens.
            </Typography>
            <Button
              id="ig-discover-btn"
              fullWidth
              variant="contained"
              sx={{ bgcolor: "#E4405F", "&:hover": { bgcolor: "#C13584" } }}
              startIcon={discovering ? <CircularProgress size={18} color="inherit" /> : <SearchIcon />}
              onClick={handleDiscover}
              disabled={discovering || (configStatus?.linkedFacebookPagesAvailable ?? 0) === 0}
            >
              {discovering ? "Scanning Pages..." : "Discover Linked Accounts"}
            </Button>
          </Paper>

          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, bgcolor: "action.hover", border: "1px solid", borderColor: "divider" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
              <HelpOutlineIcon color="primary" fontSize="small" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Instagram Requirements</Typography>
            </Box>
            <Box component="ul" sx={{ pl: 2.25, m: 0, fontSize: "0.82rem", color: "text.secondary", display: "flex", flexDirection: "column", gap: 0.75 }}>
              <li>Instagram must be a <strong>Business or Creator</strong> account linked to one of your connected Facebook Pages.</li>
              <li>Token permissions required: <code>instagram_basic</code> &amp; <code>instagram_content_publish</code> (in addition to Facebook Page permissions).</li>
              <li><strong>Images only:</strong> Auto-publishing validates public HTTPS <strong>JPEG / PNG</strong> images (no link-only or WebP/SVG posts).</li>
              <li><strong>Test-First Safety:</strong> Newly imported accounts start <strong>Paused</strong> — run a <strong>Test Post</strong> before turning Active.</li>
              <li>Default safe limits: <strong>6 posts/day</strong>, <strong>60 min gap</strong>, clean caption + <em>link in bio</em> + max 6 hashtags.</li>
            </Box>
          </Paper>
        </Grid>

        {/* Right: Discovered + Connected */}
        <Grid size={{ xs: 12, lg: 8 }}>
          {warnings.length > 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              <Box component="ul" sx={{ m: 0, pl: 2 }}>
                {warnings.map((w, i) => <li key={i}>{w}</li>)}
              </Box>
            </Alert>
          )}

          {discovered.length > 0 && (
            <Paper elevation={2} sx={{ p: 2.5, mb: 2.5, border: "1px solid", borderColor: "#E4405F", borderRadius: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#E4405F", mb: 1 }}>
                Linked Instagram Accounts Found ({discovered.length})
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Accounts are imported <strong>Paused</strong> so you can verify with a Test Post first. Uncheck any account to skip saving it.
              </Typography>
              <Grid container spacing={2}>
                {discovered.map((acc) => (
                  <Grid size={{ xs: 12 }} key={acc.igUserId}>
                    <Card variant="outlined" sx={{ p: 2, opacity: acc.includeOnSave ? 1 : 0.7 }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                          <Avatar src={acc.profilePictureUrl || undefined} sx={{ bgcolor: "#E4405F" }}>
                            <InstagramIcon fontSize="small" />
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                              @{acc.username || acc.name} {acc.alreadySaved && <Chip size="small" label="Already Saved" sx={{ ml: 0.5 }} />}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              IG ID: {acc.igUserId} · Linked Page: {acc.linkedPageName}
                            </Typography>
                          </Box>
                        </Box>
                        <FormControlLabel
                          control={
                            <Switch
                              id={`ig-import-${acc.igUserId}`}
                              checked={Boolean(acc.includeOnSave)}
                              onChange={() => setDiscovered((prev) => prev.map((x) => x.igUserId === acc.igUserId ? { ...x, includeOnSave: !x.includeOnSave } : x))}
                            />
                          }
                          label={acc.includeOnSave ? "Import Paused" : "Skip (Do Not Save)"}
                          labelPlacement="start"
                        />
                      </Box>

                      {acc.includeOnSave && (
                        <>
                          {renderCategorySelector(
                            acc.assignedCategories,
                            (next) => setDiscovered((prev) => prev.map((x) => x.igUserId === acc.igUserId ? { ...x, assignedCategories: next } : x)),
                            `ig-new-${acc.igUserId}`
                          )}
                          <Grid container spacing={1.5} sx={{ mt: 1 }}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <TextField
                                id={`ig-new-kw-${acc.igUserId}`}
                                size="small"
                                fullWidth
                                label="Optional Keyword Filters"
                                value={acc.keywordFilters}
                                onChange={(e) => setDiscovered((prev) => prev.map((x) => x.igUserId === acc.igUserId ? { ...x, keywordFilters: e.target.value } : x))}
                              />
                            </Grid>
                            <Grid size={{ xs: 6, sm: 3 }}>
                              <TextField
                                id={`ig-new-cap-${acc.igUserId}`}
                                size="small"
                                fullWidth
                                type="number"
                                label="Max Posts/Day"
                                value={acc.maxPostsPerDay}
                                onChange={(e) => setDiscovered((prev) => prev.map((x) => x.igUserId === acc.igUserId ? { ...x, maxPostsPerDay: Number(e.target.value) } : x))}
                              />
                            </Grid>
                            <Grid size={{ xs: 6, sm: 3 }}>
                              <TextField
                                id={`ig-new-gap-${acc.igUserId}`}
                                size="small"
                                fullWidth
                                type="number"
                                label="Min Gap (min)"
                                value={acc.minIntervalMinutes}
                                onChange={(e) => setDiscovered((prev) => prev.map((x) => x.igUserId === acc.igUserId ? { ...x, minIntervalMinutes: Number(e.target.value) } : x))}
                              />
                            </Grid>
                          </Grid>
                        </>
                      )}
                    </Card>
                  </Grid>
                ))}
              </Grid>
              <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5, mt: 2 }}>
                <Button id="ig-cancel-discovered-btn" variant="outlined" color="inherit" onClick={() => setDiscovered([])}>Cancel</Button>
                <Button id="ig-save-discovered-btn" variant="contained" color="success" onClick={handleSaveDiscovered} disabled={loading || toSave.length === 0}>
                  Save Selected ({toSave.length}) — Start Paused
                </Button>
              </Box>
            </Paper>
          )}

          {/* Configured Accounts */}
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              Configured Instagram Accounts ({accounts.length})
            </Typography>
            {accounts.length === 0 ? (
              <Alert severity="info">
                No Instagram accounts configured yet. Link an Instagram Business/Creator account to one of your Facebook Pages, ensure your token includes <code>instagram_basic</code> and <code>instagram_content_publish</code>, and click <strong>Discover Linked Accounts</strong>.
              </Alert>
            ) : (
              <Grid container spacing={2}>
                {accounts.map((acc) => {
                  const cats = parseCategories(acc.assignedCategories);
                  return (
                    <Grid size={{ xs: 12 }} key={acc.igUserId}>
                      <Card variant="outlined" sx={{ borderLeft: "4px solid", borderLeftColor: acc.isActive ? "#E4405F" : "text.disabled" }}>
                        <CardContent sx={{ pb: 1 }}>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, flexWrap: "wrap" }}>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                                <Avatar src={acc.profilePictureUrl || undefined} sx={{ width: 28, height: 28, bgcolor: "#E4405F" }}>
                                  <InstagramIcon sx={{ fontSize: 16 }} />
                                </Avatar>
                                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                  @{acc.username || acc.name}
                                </Typography>
                                <Chip size="small" label={acc.hasLinkedToken ? "Token Linked (via FB)" : "FB Page Missing"} color={acc.hasLinkedToken ? "success" : "error"} variant="outlined" />
                                <Chip size="small" label={`${acc.postsToday ?? 0}/${acc.maxPostsPerDay === 0 ? "∞" : acc.maxPostsPerDay} today`} variant="outlined" />
                                <Chip size="small" label={`Gap: ${acc.minIntervalMinutes}m`} variant="outlined" />
                              </Box>
                              <Typography variant="body2" color="text.secondary" sx={{ fontFamily: "monospace", fontSize: "0.78rem", mt: 0.5 }}>
                                IG ID: {acc.igUserId} · Linked Page: {acc.linkedPageName}
                              </Typography>
                              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 1 }}>
                                {cats.map((c) => (
                                  <Chip key={c} size="small" color="secondary" label={c === "*" ? "All Categories" : c} />
                                ))}
                              </Box>
                              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                                Last Post: {formatUtcDate(acc.lastPostTime)}
                              </Typography>
                            </Box>
                            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    id={`ig-toggle-${acc.igUserId}`}
                                    checked={acc.isActive}
                                    onChange={() => handleToggleRequest(acc)}
                                    color="success"
                                    size="small"
                                  />
                                }
                                label={acc.isActive ? "Active" : "Paused"}
                                labelPlacement="start"
                                sx={{ mr: 0, mb: 0.5 }}
                              />
                              {acc.isActive ? <CheckCircleIcon color="success" fontSize="small" /> : <PauseCircleOutlineIcon color="disabled" fontSize="small" />}
                            </Box>
                          </Box>
                          {acc.lastError && (
                            <Alert severity="error" sx={{ mt: 1.5, py: 0.25, fontSize: "0.78rem" }}>
                              Last error: {acc.lastError}
                            </Alert>
                          )}
                        </CardContent>
                        <Divider />
                        <CardActions sx={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 1 }}>
                          <Button id={`ig-edit-${acc.igUserId}`} size="small" startIcon={<EditIcon />} onClick={() => setEditing({ ...acc })}>
                            Routing &amp; Limits
                          </Button>
                          <Button id={`ig-delete-${acc.igUserId}`} size="small" color="error" startIcon={<DeleteIcon />} onClick={() => setConfirmAction({ type: "delete", account: acc })}>
                            Remove
                          </Button>
                          <Button id={`ig-test-${acc.igUserId}`} size="small" variant="outlined" startIcon={<SendIcon />} onClick={() => setConfirmAction({ type: "test", account: acc })}>
                            Test Post
                          </Button>
                        </CardActions>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Publishing Logs */}
      <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
          Recent Instagram Publishing Logs ({logs.length})
        </Typography>
        {logs.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No Instagram posts recorded yet.</Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Time</TableCell>
                  <TableCell>Account</TableCell>
                  <TableCell>Image</TableCell>
                  <TableCell>Article</TableCell>
                  <TableCell>Retries</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell sx={{ whiteSpace: "nowrap", fontSize: "0.78rem" }}>{formatUtcDate(log.postedAtUtc)}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>@{log.username}</TableCell>
                    <TableCell>
                      {log.imageUrl && (
                        <Avatar variant="rounded" src={log.imageUrl} sx={{ width: 44, height: 32 }} />
                      )}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 340 }}>
                      <a href={log.sharedLink} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600, textDecoration: "none" }}>
                        {log.articleTitle}
                      </a>
                      {log.errorMessage && (
                        <Typography variant="caption" color="error" display="block">{log.errorMessage}</Typography>
                      )}
                    </TableCell>
                    <TableCell>{log.retryCount}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={log.status}
                        color={log.status === "Posted" ? "success" : log.status === "Retrying" ? "warning" : "error"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Edit Dialog */}
      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Instagram Routing &amp; Limits — @{editing?.username}</DialogTitle>
        <DialogContent dividers>
          {editing && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <FormControlLabel
                control={<Switch id="ig-edit-active" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} color="success" />}
                label={editing.isActive ? "Active" : "Paused"}
              />
              {renderCategorySelector(
                editing.assignedCategories,
                (next) => setEditing({ ...editing, assignedCategories: next }),
                "ig-edit"
              )}
              <TextField
                id="ig-edit-keywords"
                size="small"
                fullWidth
                label="Optional Keyword Filters (comma-separated)"
                value={editing.keywordFilters}
                onChange={(e) => setEditing({ ...editing, keywordFilters: e.target.value })}
              />
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    id="ig-edit-cap"
                    size="small"
                    fullWidth
                    type="number"
                    label="Max Posts / Day (0 = unlimited)"
                    value={editing.maxPostsPerDay}
                    onChange={(e) => setEditing({ ...editing, maxPostsPerDay: Number(e.target.value) })}
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    id="ig-edit-gap"
                    size="small"
                    fullWidth
                    type="number"
                    label="Min Gap (minutes)"
                    value={editing.minIntervalMinutes}
                    onChange={(e) => setEditing({ ...editing, minIntervalMinutes: Number(e.target.value) })}
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button id="ig-edit-save-btn" variant="contained" onClick={handleSaveEdit} disabled={savingEdit}>
            {savingEdit ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Dialog */}
      <Dialog open={Boolean(confirmAction)} onClose={() => !confirmBusy && setConfirmAction(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <WarningAmberIcon color={confirmAction?.type === "delete" ? "error" : "warning"} />
          {confirmAction?.type === "activate"
            ? "Confirm Activate Instagram"
            : confirmAction?.type === "test"
              ? "Confirm Live Instagram Test Post"
              : "Confirm Remove Instagram Account"}
        </DialogTitle>
        <DialogContent dividers>
          {confirmAction?.type === "activate" && (
            <Typography variant="body2">
              Enable automatic image-based publishing to <strong>@{confirmAction.account.username}</strong>?
              <br /><br />
              Make sure you ran a successful <strong>Test Post</strong> first. Daily cap: <strong>{confirmAction.account.maxPostsPerDay}/day</strong> · Gap: <strong>{confirmAction.account.minIntervalMinutes}m</strong>.
            </Typography>
          )}
          {confirmAction?.type === "test" && (
            <Typography variant="body2">
              Publish a <strong>LIVE test image post</strong> to <strong>@{confirmAction.account.username}</strong> right now using the newest matching article with a valid HTTPS JPEG/PNG image?
            </Typography>
          )}
          {confirmAction?.type === "delete" && (
            <Typography variant="body2">
              Remove <strong>@{confirmAction.account.username}</strong> from WorldNewzs automation? Your linked Facebook Page will <strong>not</strong> be affected.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmAction(null)} disabled={confirmBusy}>Cancel</Button>
          <Button
            id="ig-confirm-proceed-btn"
            variant="contained"
            color={confirmAction?.type === "delete" ? "error" : confirmAction?.type === "activate" ? "success" : "primary"}
            onClick={handleConfirm}
            disabled={confirmBusy}
          >
            {confirmBusy ? "Working..." : confirmAction?.type === "activate" ? "Yes, Activate" : confirmAction?.type === "test" ? "Publish Test Post" : "Remove"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
