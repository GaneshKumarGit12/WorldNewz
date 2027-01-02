import React, { useState, useEffect, useCallback } from "react";
import {
  fetchFacebookSettings,
  fetchFacebookConfigStatus,
  fetchFacebookLogs,
  fetchFacebookPages,
  saveFacebookSettings,
  updateFacebookPage,
  toggleFacebookPage,
  deleteFacebookPage,
  testFacebookPost,
  runFacebookAutoPostNow,
} from "../../api/apiClient";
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
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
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

// Icons
import FacebookIcon from "@mui/icons-material/Facebook";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import RefreshIcon from "@mui/icons-material/Refresh";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import DeleteIcon from "@mui/icons-material/Delete";
import SendIcon from "@mui/icons-material/Send";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import EditIcon from "@mui/icons-material/Edit";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { useToast } from "../../context/ToastContext";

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
  { slug: "shopping", label: "Shopping & Deals" },
  { slug: "opinion", label: "Opinion" },
  { slug: "trending", label: "Trending" },
  { slug: "weather", label: "Weather" },
  { slug: "gaming", label: "Gaming" },
  { slug: "cartoons", label: "Cartoons" },
  { slug: "services", label: "Services" },
];

interface FacebookPage {
  pageId: string;
  pageName: string;
  accessToken: string;
  maskedToken: string;
  isActive: boolean;
  category?: string;
  lastPostTime?: string | Date;
  assignedCategories: string;
  keywordFilters: string;
  maxPostsPerDay: number;
  minIntervalMinutes: number;
  isLongLivedToken?: boolean;
  tokenExpiresAtUtc?: string | null;
  lastError?: string | null;
  postsToday?: number;
}

interface ConfigStatus {
  appConfigured: boolean;
  hasAppId: boolean;
  hasAppSecret: boolean;
  hasEnvFallback: boolean;
  graphApiVersion: string;
}

interface PostLogItem {
  id: number;
  pageId: string;
  pageName: string;
  category: string;
  articleTitle: string;
  articleUrl: string;
  sharedLink: string;
  facebookPostId?: string | null;
  status: string;
  errorMessage?: string | null;
  postedAtUtc: string;
}

interface ConfirmActionState {
  type: "activate" | "test" | "delete";
  page: FacebookPage;
}

interface Props {
  onUnauthorized?: (err: any) => boolean;
  onSettingsChanged?: () => void;
}

const parseCategories = (raw?: string): string[] => {
  if (!raw || raw.trim() === "" || raw.trim() === "*") return ["*"];
  const parts = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return parts.length === 0 ? ["*"] : parts;
};

const toggleCategorySelection = (currentRaw: string, slug: string): string => {
  if (slug === "*") return "*";
  const current = parseCategories(currentRaw).filter((c) => c !== "*");
  const next = current.includes(slug)
    ? current.filter((c) => c !== slug)
    : [...current, slug];
  return next.length === 0 ? "*" : next.join(",");
};

const formatUtcDate = (value?: string | Date | null) => {
  if (!value) return "Never";
  const str = typeof value === "string" ? value : value.toISOString();
  const d = new Date(str.endsWith("Z") ? str : `${str}Z`);
  return isNaN(d.getTime()) ? str : d.toLocaleString();
};

export const FacebookAutomationPanel: React.FC<Props> = ({ onUnauthorized, onSettingsChanged }) => {
  const { showToast } = useToast();
  const [userToken, setUserToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savedSettings, setSavedSettings] = useState<FacebookPage[]>([]);
  const [fetchedPages, setFetchedPages] = useState<FacebookPage[]>([]);
  const [hasFetched, setHasFetched] = useState(false);
  const [configStatus, setConfigStatus] = useState<ConfigStatus | null>(null);
  const [postLogs, setPostLogs] = useState<PostLogItem[]>([]);
  const [fetchWarning, setFetchWarning] = useState<string | null>(null);

  // Edit dialog for already-saved page
  const [editingPage, setEditingPage] = useState<FacebookPage | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Safety Guard 2: Confirmation dialog before activating, test posting, or deleting
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [runningAutoPost, setRunningAutoPost] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, statusRes, logsRes] = await Promise.all([
        fetchFacebookSettings(),
        fetchFacebookConfigStatus().catch(() => ({ data: null })),
        fetchFacebookLogs(undefined, 50).catch(() => ({ data: [] })),
      ]);

      const data: FacebookPage[] = (settingsRes.data || []).map((item: any) => ({
        pageId: item.pageId,
        pageName: item.pageName,
        accessToken: item.maskedToken,
        maskedToken: item.maskedToken,
        isActive: item.isActive,
        lastPostTime: item.lastPostTime,
        assignedCategories: item.assignedCategories || "*",
        keywordFilters: item.keywordFilters || "",
        maxPostsPerDay: item.maxPostsPerDay ?? 10,
        minIntervalMinutes: item.minIntervalMinutes ?? 30,
        isLongLivedToken: item.isLongLivedToken,
        tokenExpiresAtUtc: item.tokenExpiresAtUtc,
        lastError: item.lastError,
        postsToday: item.postsToday ?? 0,
      }));
      setSavedSettings(data);
      if (statusRes.data) setConfigStatus(statusRes.data);
      setPostLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to load Facebook settings.", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleFetchPages = async () => {
    if (!userToken.trim()) {
      showToast("Please enter a valid Facebook User Access Token.", "error");
      return;
    }

    setLoading(true);
    setFetchWarning(null);
    try {
      const response = await fetchFacebookPages(userToken.trim());
      const rawData = response.data;
      const list = Array.isArray(rawData) ? rawData : rawData?.pages || [];
      const warning = !Array.isArray(rawData) ? rawData?.warning : null;
      const exchanged = !Array.isArray(rawData) ? Boolean(rawData?.exchangedLongLived) : false;

      if (warning) setFetchWarning(warning);

      const pages: FacebookPage[] = list.map((item: any) => {
        const nameLower = String(item.pageName || "").toLowerCase();
        // Guard 1: Default Amazon affiliate pages to Skip (isActive = false, NOT saved)
        const isAmazonPage = nameLower.includes("amazon");
        // Preserve existing routing, filters, caps, gap, and active state when refreshing a saved Page token!
        const existing = savedSettings.find((s) => s.pageId === item.pageId);
        return {
          pageId: item.pageId,
          pageName: item.pageName,
          accessToken: item.accessToken,
          maskedToken: item.maskedToken,
          isActive: existing ? existing.isActive : !isAmazonPage,
          category: item.category,
          assignedCategories: existing ? existing.assignedCategories : "*",
          keywordFilters: existing ? existing.keywordFilters : "",
          maxPostsPerDay: existing ? existing.maxPostsPerDay : 10,
          minIntervalMinutes: existing ? existing.minIntervalMinutes : 30,
          isLongLivedToken: item.isLongLivedToken ?? exchanged,
          tokenExpiresAtUtc: item.tokenExpiresAtUtc ?? null,
        };
      });

      if (pages.length === 0) {
        showToast("No pages found under this Facebook Account.", "info");
      } else {
        setFetchedPages(pages);
        setHasFetched(true);
        showToast(
          exchanged
            ? `Fetched ${pages.length} page(s) with long-lived tokens! Review & choose which to save.`
            : `Fetched ${pages.length} page(s). Check the token warning before saving.`,
          exchanged ? "success" : "warning"
        );
      }
    } catch (err: any) {
      if (onUnauthorized?.(err)) return;
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || "Failed to fetch pages";
      showToast(`Error: ${errorMsg}`, "error");
    } finally {
      setLoading(false);
    }
  };

  // Safety Guard 2: Activating a paused page asks for confirmation; pausing stops immediately.
  const handleToggleRequest = (page: FacebookPage) => {
    if (!page.isActive) {
      setConfirmAction({ type: "activate", page });
    } else {
      executeToggle(page.pageId);
    }
  };

  const executeToggle = async (pageId: string) => {
    try {
      const response = await toggleFacebookPage(pageId);
      const updatedIsActive = response.data.isActive;
      setSavedSettings((prev) =>
        prev.map((p) => (p.pageId === pageId ? { ...p, isActive: updatedIsActive } : p))
      );
      showToast(updatedIsActive ? "Page auto-posting activated." : "Page auto-posting paused.", "success");
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to update page status.", "error");
      }
    }
  };

  const executeDelete = async (pageId: string) => {
    try {
      await deleteFacebookPage(pageId);
      setSavedSettings((prev) => prev.filter((p) => p.pageId !== pageId));
      showToast("Page removed from WorldNewzs automation.", "success");
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to remove page configuration.", "error");
      }
    }
  };

  const executeTestPost = async (pageId: string) => {
    showToast("Sending live test post...", "info");
    try {
      const response = await testFacebookPost(pageId);
      showToast(response.data.message || "Test post succeeded!", "success");
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (onUnauthorized?.(err)) return;
      const details = err.response?.data?.details || err.response?.data?.error || err.message;
      showToast(`Test post failed: ${details}`, "error");
      await loadAll();
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.type === "activate") {
        await executeToggle(confirmAction.page.pageId);
      } else if (confirmAction.type === "delete") {
        await executeDelete(confirmAction.page.pageId);
      } else if (confirmAction.type === "test") {
        await executeTestPost(confirmAction.page.pageId);
      }
    } finally {
      setConfirmBusy(false);
      setConfirmAction(null);
    }
  };

  const updateFetchedPageField = (pageId: string, patch: Partial<FacebookPage>) => {
    setFetchedPages((prev) => prev.map((p) => (p.pageId === pageId ? { ...p, ...patch } : p)));
  };

  // Safety Guard 1: ONLY save pages marked "Include & Activate" — skipped pages are never written to DB.
  const pagesToSave = fetchedPages.filter((p) => p.isActive);
  const skippedCount = fetchedPages.length - pagesToSave.length;

  const handleSaveSettings = async () => {
    if (pagesToSave.length === 0) {
      showToast("All fetched pages are skipped. Turn on at least one page to save.", "warning");
      return;
    }

    setLoading(true);
    try {
      const payload = pagesToSave.map((p) => ({
        pageId: p.pageId,
        pageName: p.pageName,
        accessToken: p.accessToken,
        isActive: true,
        assignedCategories: p.assignedCategories || "*",
        keywordFilters: p.keywordFilters || "",
        maxPostsPerDay: Number(p.maxPostsPerDay) || 10,
        minIntervalMinutes: Number(p.minIntervalMinutes) || 30,
        isLongLivedToken: Boolean(p.isLongLivedToken),
        tokenExpiresAtUtc: p.tokenExpiresAtUtc || null,
      }));

      await saveFacebookSettings(payload);
      showToast(
        skippedCount > 0
          ? `Saved ${pagesToSave.length} page(s). ${skippedCount} skipped page(s) were NOT stored.`
          : `Saved ${pagesToSave.length} page configuration(s)!`,
        "success"
      );
      setFetchedPages([]);
      setHasFetched(false);
      setUserToken("");
      setFetchWarning(null);
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to save settings: " + (err.response?.data?.error || err.message), "error");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEditPage = async () => {
    if (!editingPage) return;
    setSavingEdit(true);
    try {
      await updateFacebookPage(editingPage.pageId, {
        isActive: editingPage.isActive,
        assignedCategories: editingPage.assignedCategories || "*",
        keywordFilters: editingPage.keywordFilters || "",
        maxPostsPerDay: Math.max(0, Math.min(100, Number(editingPage.maxPostsPerDay) || 0)),
        minIntervalMinutes: Math.max(0, Math.min(1440, Number(editingPage.minIntervalMinutes) || 0)),
      });
      showToast("Page routing settings updated!", "success");
      setEditingPage(null);
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Failed to update page: " + (err.response?.data?.error || err.message), "error");
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const renderCategorySelector = (
    selectedRaw: string,
    onChange: (nextRaw: string) => void,
    idPrefix: string
  ) => {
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
              color={isSelected ? "primary" : "default"}
              variant={isSelected ? "filled" : "outlined"}
              onClick={() => onChange(toggleCategorySelection(selectedRaw, opt.slug))}
            />
          );
        })}
      </Box>
    );
  };

  const handleRunAutoPostNow = async () => {
    setRunningAutoPost(true);
    try {
      const res = await runFacebookAutoPostNow(false);
      const summary = res.data?.summary || "Auto-post check completed.";
      const sev = res.data?.failed > 0 ? "warning" : res.data?.posted > 0 ? "success" : "info";
      showToast(summary, sev);
      await loadAll();
      onSettingsChanged?.();
    } catch (err: any) {
      if (!onUnauthorized?.(err)) {
        showToast("Auto-post check failed: " + (err.response?.data?.details || err.response?.data?.error || err.message), "error");
      }
    } finally {
      setRunningAutoPost(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      {/* Top Row: Meta Status + Actions */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
          <FacebookIcon color="primary" />
          <Typography variant="h6">
            Facebook Page Automation &amp; Routing
          </Typography>
          <Chip
            size="small"
            color="success"
            variant="outlined"
            label="Auto-posting hands-free (10m scheduler)"
          />
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Tooltip title="Auto-posting already runs automatically in the background respecting each Page's Gap & Daily Cap. Click only for an immediate manual check.">
            <span>
              <Button
                id="fb-run-autopost-now-btn"
                startIcon={runningAutoPost ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
                variant="outlined"
                size="small"
                onClick={handleRunAutoPostNow}
                disabled={loading || runningAutoPost || savedSettings.filter((p) => p.isActive).length === 0}
              >
                {runningAutoPost ? "Checking..." : "Manual Check"}
              </Button>
            </span>
          </Tooltip>
          <Button
            id="fb-settings-refresh-btn"
            startIcon={<RefreshIcon />}
            variant="outlined"
            size="small"
            onClick={loadAll}
            disabled={loading}
          >
            Refresh Pages &amp; Logs
          </Button>
        </Box>
      </Box>

      {configStatus && (
        <Alert severity={configStatus.appConfigured ? "success" : "warning"}>
          {configStatus.appConfigured
            ? `Meta App credentials configured (Graph API ${configStatus.graphApiVersion}). Newly fetched Page tokens are automatically exchanged for long-lived tokens.`
            : `Meta App credentials missing on backend (${!configStatus.hasAppId ? "FACEBOOK_APP_ID" : ""}${!configStatus.hasAppId && !configStatus.hasAppSecret ? ", " : ""}${!configStatus.hasAppSecret ? "FACEBOOK_APP_SECRET" : ""}). Graph API ${configStatus.graphApiVersion}.`}
        </Alert>
      )}

      <Grid container spacing={2.5}>
        {/* Left Column: Token Form & Setup Checklist */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper elevation={1} sx={{ p: 2.5, mb: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
              Add / Refresh Facebook Token
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Paste a Facebook User Access Token to discover your managed Pages. Only Pages switched to{" "}
              <strong>Include &amp; Activate</strong> are saved — skipped Pages (like <em>Amazon Products</em>) are never stored.
            </Typography>

            <TextField
              id="fb-user-access-token-input"
              fullWidth
              size="small"
              label="Facebook User Access Token"
              variant="outlined"
              type={showToken ? "text" : "password"}
              value={userToken}
              onChange={(e) => setUserToken(e.target.value)}
              placeholder="EAAV..."
              disabled={loading}
              sx={{ mb: 2 }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      id="fb-toggle-token-visibility-btn"
                      aria-label="toggle token visibility"
                      onClick={() => setShowToken(!showToken)}
                      edge="end"
                      size="small"
                    >
                      {showToken ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              id="fb-fetch-pages-btn"
              fullWidth
              variant="contained"
              color="primary"
              onClick={handleFetchPages}
              disabled={loading || !userToken.trim()}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <FacebookIcon />}
            >
              {loading ? "Fetching..." : "Fetch Managed Pages"}
            </Button>
          </Paper>

          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, bgcolor: "action.hover", border: "1px solid", borderColor: "divider" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
              <HelpOutlineIcon color="primary" fontSize="small" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Safety Guards Enabled
              </Typography>
            </Box>
            <Box component="ul" sx={{ pl: 2.25, m: 0, fontSize: "0.82rem", color: "text.secondary", display: "flex", flexDirection: "column", gap: 0.75 }}>
              <li>
                <strong>Skip Unwanted Pages:</strong> Pages toggled to <em>Skip</em> are never saved to WorldNewzs (Amazon affiliate Pages auto-default to <em>Skip</em>).
              </li>
              <li>
                <strong>Confirmation Popups:</strong> Turning a paused Page <em>Active</em>, sending a live <em>Test Post</em>, or removing a Page always asks for confirmation first.
              </li>
              <li>
                <strong>Token Scopes:</strong> <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>pages_manage_posts</code> via{" "}
                <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>
                  Graph API Explorer
                </a>.
              </li>
            </Box>
          </Paper>
        </Grid>

        {/* Right Column: Fetched & Configured Pages */}
        <Grid size={{ xs: 12, lg: 8 }}>
          {hasFetched && fetchedPages.length > 0 && (
            <Paper elevation={2} sx={{ p: 2.5, mb: 2.5, border: "1px solid", borderColor: "primary.main", borderRadius: 2 }}>
              <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 700, mb: 0.5 }}>
                New / Refreshed Pages Found ({fetchedPages.length})
              </Typography>
              {fetchWarning && (
                <Alert severity="warning" sx={{ mb: 1.5 }}>{fetchWarning}</Alert>
              )}
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                <strong>Guard 1:</strong> Only Pages switched to <strong>Include &amp; Activate</strong> will be saved. Pages set to <strong>Skip (Do Not Save)</strong> are ignored completely.
              </Typography>

              <Grid container spacing={2}>
                {fetchedPages.map((page) => (
                  <Grid size={{ xs: 12 }} key={page.pageId}>
                    <Card
                      variant="outlined"
                      sx={{
                        p: 2,
                        opacity: page.isActive ? 1 : 0.72,
                        borderColor: page.isActive ? "success.main" : "divider",
                      }}
                    >
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {page.pageName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Page ID: {page.pageId} | Meta Category: {page.category || "N/A"}
                          </Typography>
                        </Box>
                        <FormControlLabel
                          control={
                            <Switch
                              id={`fb-import-switch-${page.pageId}`}
                              checked={page.isActive}
                              onChange={() => updateFetchedPageField(page.pageId, { isActive: !page.isActive })}
                              color="success"
                            />
                          }
                          label={page.isActive ? "Include & Activate" : "Skip (Do Not Save)"}
                          labelPlacement="start"
                        />
                      </Box>

                      {page.isActive && (
                        <>
                          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5, fontWeight: 600 }}>
                            Assigned Categories:
                          </Typography>
                          {renderCategorySelector(
                            page.assignedCategories,
                            (nextRaw) => updateFetchedPageField(page.pageId, { assignedCategories: nextRaw }),
                            `fb-new-${page.pageId}`
                          )}

                          <Grid container spacing={1.5} sx={{ mt: 1 }}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <TextField
                                id={`fb-new-keywords-${page.pageId}`}
                                size="small"
                                fullWidth
                                label="Optional Keyword Filters (comma-separated)"
                                placeholder="e.g. openai,gemini,cricket"
                                value={page.keywordFilters}
                                onChange={(e) => updateFetchedPageField(page.pageId, { keywordFilters: e.target.value })}
                              />
                            </Grid>
                            <Grid size={{ xs: 6, sm: 3 }}>
                              <TextField
                                id={`fb-new-cap-${page.pageId}`}
                                size="small"
                                fullWidth
                                type="number"
                                label="Max Posts/Day"
                                value={page.maxPostsPerDay}
                                onChange={(e) => updateFetchedPageField(page.pageId, { maxPostsPerDay: Number(e.target.value) })}
                              />
                            </Grid>
                            <Grid size={{ xs: 6, sm: 3 }}>
                              <TextField
                                id={`fb-new-interval-${page.pageId}`}
                                size="small"
                                fullWidth
                                type="number"
                                label="Min Gap (min)"
                                value={page.minIntervalMinutes}
                                onChange={(e) => updateFetchedPageField(page.pageId, { minIntervalMinutes: Number(e.target.value) })}
                              />
                            </Grid>
                          </Grid>
                        </>
                      )}
                    </Card>
                  </Grid>
                ))}
              </Grid>

              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5, mt: 2.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {pagesToSave.length} page(s) will be saved · {skippedCount} skipped (not stored in DB)
                </Typography>
                <Box sx={{ display: "flex", gap: 1.5 }}>
                  <Button
                    id="fb-cancel-fetched-btn"
                    variant="outlined"
                    color="inherit"
                    onClick={() => {
                      setFetchedPages([]);
                      setHasFetched(false);
                      setFetchWarning(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    id="fb-save-fetched-btn"
                    variant="contained"
                    color="success"
                    onClick={handleSaveSettings}
                    disabled={loading || pagesToSave.length === 0}
                  >
                    Save Selected Pages ({pagesToSave.length})
                  </Button>
                </Box>
              </Box>
            </Paper>
          )}

          {/* Configured Pages */}
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              Configured Pages ({savedSettings.length})
            </Typography>

            {savedSettings.length === 0 ? (
              <Alert severity="info">
                No Facebook pages are saved yet. Paste a User Access Token on the left to import your WorldNewzs news Pages.
              </Alert>
            ) : (
              <Grid container spacing={2}>
                {savedSettings.map((page) => {
                  const cats = parseCategories(page.assignedCategories);
                  return (
                    <Grid size={{ xs: 12 }} key={page.pageId}>
                      <Card
                        variant="outlined"
                        sx={{ borderLeft: "4px solid", borderLeftColor: page.isActive ? "success.main" : "text.disabled" }}
                      >
                        <CardContent sx={{ pb: 1 }}>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, flexWrap: { xs: "wrap", sm: "nowrap" } }}>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                  {page.pageName}
                                </Typography>
                                <Chip
                                  size="small"
                                  label={page.isLongLivedToken ? "Long-lived Token" : "Verify Token"}
                                  color={page.isLongLivedToken ? "success" : "warning"}
                                  variant="outlined"
                                />
                                <Chip
                                  size="small"
                                  label={`${page.postsToday ?? 0}/${page.maxPostsPerDay === 0 ? "∞" : page.maxPostsPerDay} today`}
                                  variant="outlined"
                                />
                                <Chip
                                  size="small"
                                  label={`Gap: ${page.minIntervalMinutes}m`}
                                  variant="outlined"
                                />
                              </Box>
                              <Typography variant="body2" color="text.secondary" sx={{ fontFamily: "monospace", fontSize: "0.78rem", mt: 0.5 }}>
                                ID: {page.pageId} · Token: {page.maskedToken}
                              </Typography>
                              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 1 }}>
                                {cats.map((c) => (
                                  <Chip key={c} size="small" color="primary" label={c === "*" ? "All Categories" : c} />
                                ))}
                              </Box>
                              {page.keywordFilters && (
                                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75 }}>
                                  Keyword Filter: <code>{page.keywordFilters}</code>
                                </Typography>
                              )}
                              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                                Last Post: {formatUtcDate(page.lastPostTime)}
                              </Typography>
                            </Box>
                            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    id={`fb-toggle-${page.pageId}`}
                                    checked={page.isActive}
                                    onChange={() => handleToggleRequest(page)}
                                    color="success"
                                    size="small"
                                  />
                                }
                                label={page.isActive ? "Active" : "Paused"}
                                labelPlacement="start"
                                sx={{ mr: 0, mb: 0.5 }}
                              />
                              {page.isActive ? (
                                <Tooltip title="Page automation is active">
                                  <CheckCircleIcon color="success" fontSize="small" />
                                </Tooltip>
                              ) : (
                                <Tooltip title="Page automation paused">
                                  <PauseCircleOutlineIcon color="disabled" fontSize="small" />
                                </Tooltip>
                              )}
                            </Box>
                          </Box>

                          {page.lastError && (
                            <Alert severity="error" sx={{ mt: 1.5, py: 0.25, fontSize: "0.78rem" }}>
                              Last error: {page.lastError}
                            </Alert>
                          )}
                        </CardContent>
                        <Divider />
                        <CardActions sx={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 1 }}>
                          <Button
                            id={`fb-edit-${page.pageId}`}
                            size="small"
                            startIcon={<EditIcon />}
                            onClick={() => setEditingPage({ ...page })}
                          >
                            Routing &amp; Limits
                          </Button>
                          <Button
                            id={`fb-delete-${page.pageId}`}
                            size="small"
                            color="error"
                            startIcon={<DeleteIcon />}
                            onClick={() => setConfirmAction({ type: "delete", page })}
                          >
                            Remove
                          </Button>
                          <Button
                            id={`fb-test-${page.pageId}`}
                            size="small"
                            color="primary"
                            variant="outlined"
                            startIcon={<SendIcon />}
                            onClick={() => setConfirmAction({ type: "test", page })}
                            disabled={!page.isActive}
                          >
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

      {/* Recent Post Logs */}
      <Paper
        id="fb-recent-post-logs-panel"
        elevation={1}
        sx={{ p: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, textTransform: "none" }}>
            Recent Automated Post Logs ({postLogs.length})
          </Typography>
          {postLogs.length > 0 && (
            <Typography variant="caption" color="text.secondary">
              Scroll inside table to inspect older entries
            </Typography>
          )}
        </Box>
        {postLogs.length === 0 ? (
          <Box
            sx={{
              minHeight: 200,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px dashed",
              borderColor: "divider",
              borderRadius: 1.5,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              No automated or test posts recorded yet.
            </Typography>
          </Box>
        ) : (
          <TableContainer
            sx={{
              minHeight: 280,
              maxHeight: 420,
              overflow: "auto",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 1.5,
              "&::-webkit-scrollbar": { width: 6, height: 6 },
              "&::-webkit-scrollbar-track": { bgcolor: "transparent" },
              "&::-webkit-scrollbar-thumb": {
                bgcolor: "divider",
                borderRadius: 3,
                "&:hover": { bgcolor: "text.disabled" },
              },
            }}
          >
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ bgcolor: "background.paper", zIndex: 2 }}>Time</TableCell>
                  <TableCell sx={{ bgcolor: "background.paper", zIndex: 2 }}>Page</TableCell>
                  <TableCell sx={{ bgcolor: "background.paper", zIndex: 2 }}>Category</TableCell>
                  <TableCell sx={{ bgcolor: "background.paper", zIndex: 2 }}>Article &amp; Shared Link</TableCell>
                  <TableCell sx={{ bgcolor: "background.paper", zIndex: 2 }}>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {postLogs.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell sx={{ whiteSpace: "nowrap", fontSize: "0.78rem" }}>
                      {formatUtcDate(log.postedAtUtc)}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>{log.pageName}</TableCell>
                    <TableCell>
                      <Chip size="small" label={log.category} variant="outlined" />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 420 }}>
                      <a href={log.sharedLink} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600, textDecoration: "none" }}>
                        {log.articleTitle}
                      </a>
                      {log.errorMessage && (
                        <Typography variant="caption" color="error" display="block">
                          {log.errorMessage}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5 }}>
                        <Chip
                          size="small"
                          label={log.status}
                          color={log.status === "Posted" ? "success" : "error"}
                        />
                        {log.status === "Posted" && log.facebookPostId && (
                          <a
                            href={`https://www.facebook.com/${log.facebookPostId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: "0.72rem", fontWeight: 600, textDecoration: "none" }}
                          >
                            View on FB ↗
                          </a>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Edit Routing & Limits Dialog */}
      <Dialog open={Boolean(editingPage)} onClose={() => setEditingPage(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Routing &amp; Limits — {editingPage?.pageName}</DialogTitle>
        <DialogContent dividers>
          {editingPage && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <FormControlLabel
                control={
                  <Switch
                    id="fb-edit-active-switch"
                    checked={editingPage.isActive}
                    onChange={(e) => setEditingPage({ ...editingPage, isActive: e.target.checked })}
                    color="success"
                  />
                }
                label={editingPage.isActive ? "Active (auto-posting enabled)" : "Paused"}
              />

              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Assigned Categories
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Choosing &quot;AI&quot; smart-filters Technology/Discover stories by AI keywords without blocking regular Tech articles.
                </Typography>
                {renderCategorySelector(
                  editingPage.assignedCategories,
                  (nextRaw) => setEditingPage({ ...editingPage, assignedCategories: nextRaw }),
                  "fb-edit"
                )}
              </Box>

              <TextField
                id="fb-edit-keywords-input"
                fullWidth
                size="small"
                label="Optional Keyword Filters (comma-separated)"
                helperText="Only used when you want an extra strict keyword requirement across every article for this page."
                value={editingPage.keywordFilters}
                onChange={(e) => setEditingPage({ ...editingPage, keywordFilters: e.target.value })}
              />

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    id="fb-edit-max-posts-input"
                    fullWidth
                    size="small"
                    type="number"
                    label="Max Posts / Day (0 = unlimited)"
                    value={editingPage.maxPostsPerDay}
                    onChange={(e) => setEditingPage({ ...editingPage, maxPostsPerDay: Number(e.target.value) })}
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    id="fb-edit-interval-input"
                    fullWidth
                    size="small"
                    type="number"
                    label="Min Gap Between Posts (minutes)"
                    value={editingPage.minIntervalMinutes}
                    onChange={(e) => setEditingPage({ ...editingPage, minIntervalMinutes: Number(e.target.value) })}
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button id="fb-edit-cancel-btn" onClick={() => setEditingPage(null)}>Cancel</Button>
          <Button id="fb-edit-save-btn" variant="contained" onClick={handleSaveEditPage} disabled={savingEdit}>
            {savingEdit ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Safety Guard 2: Confirmation Dialog */}
      <Dialog open={Boolean(confirmAction)} onClose={() => !confirmBusy && setConfirmAction(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <WarningAmberIcon color={confirmAction?.type === "delete" ? "error" : "warning"} />
          {confirmAction?.type === "activate"
            ? "Confirm Activate Page"
            : confirmAction?.type === "test"
              ? "Confirm Live Test Post"
              : "Confirm Remove Page"}
        </DialogTitle>
        <DialogContent dividers>
          {confirmAction?.type === "activate" && (
            <Typography variant="body2">
              Enable automatic WorldNewzs news posting to <strong>{confirmAction.page.pageName}</strong> ({confirmAction.page.pageId})?
              <br /><br />
              Categories: <strong>{confirmAction.page.assignedCategories === "*" ? "All Categories" : confirmAction.page.assignedCategories}</strong> · Daily cap: <strong>{confirmAction.page.maxPostsPerDay === 0 ? "Unlimited" : confirmAction.page.maxPostsPerDay}/day</strong>.
            </Typography>
          )}
          {confirmAction?.type === "test" && (
            <Typography variant="body2">
              Send a <strong>LIVE test post</strong> to <strong>{confirmAction.page.pageName}</strong> ({confirmAction.page.pageId}) right now?
              <br /><br />
              If your Meta App is in Live mode, this post will be visible to the public on Facebook.
            </Typography>
          )}
          {confirmAction?.type === "delete" && (
            <Typography variant="body2">
              Remove <strong>{confirmAction.page.pageName}</strong> ({confirmAction.page.pageId}) from WorldNewzs automation?
              <br /><br />
              This does <strong>not</strong> delete your Facebook Page or affect <code>AmazonProductPost</code>.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button id="fb-confirm-cancel-btn" onClick={() => setConfirmAction(null)} disabled={confirmBusy}>
            Cancel
          </Button>
          <Button
            id="fb-confirm-proceed-btn"
            variant="contained"
            color={confirmAction?.type === "delete" ? "error" : confirmAction?.type === "activate" ? "success" : "primary"}
            onClick={handleConfirmAction}
            disabled={confirmBusy}
          >
            {confirmBusy
              ? "Working..."
              : confirmAction?.type === "activate"
                ? "Yes, Activate"
                : confirmAction?.type === "test"
                  ? "Send Live Test Post"
                  : "Remove Page"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
