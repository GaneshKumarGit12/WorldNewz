import React, { useState, useEffect, useCallback } from "react";
import { Link as RouterLink } from "react-router-dom";
import { SEOMeta } from "../seo/SEOMeta";
import {
  fetchFacebookSettings,
  fetchFacebookConfigStatus,
  fetchFacebookLogs,
  fetchFacebookPages,
  saveFacebookSettings,
  updateFacebookPage,
  toggleFacebookPage,
  deleteFacebookPage,
  testFacebookPost
} from "../api/apiClient";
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
import Snackbar from "@mui/material/Snackbar";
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
import ErrorIcon from "@mui/icons-material/Error";
import DeleteIcon from "@mui/icons-material/Delete";
import SendIcon from "@mui/icons-material/Send";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import EditIcon from "@mui/icons-material/Edit";
import LockIcon from "@mui/icons-material/Lock";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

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

const FacebookSettings: React.FC = () => {
  const [authRequired, setAuthRequired] = useState<boolean>(() => {
    try {
      return !window.localStorage.getItem("adminToken");
    } catch {
      return true;
    }
  });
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

  // Snackbar Notification
  const [notification, setNotification] = useState<{ open: boolean; message: string; severity: "success" | "error" | "info" | "warning" }>({
    open: false,
    message: "",
    severity: "info"
  });

  const showMsg = (message: string, severity: "success" | "error" | "info" | "warning" = "success") => {
    setNotification({ open: true, message, severity });
  };

  const handleCloseNotification = () => {
    setNotification(prev => ({ ...prev, open: false }));
  };

  const loadAll = useCallback(async () => {
    let tok: string | null = null;
    try {
      tok = window.localStorage.getItem("adminToken");
    } catch {
      tok = null;
    }
    if (!tok) {
      setAuthRequired(true);
      return;
    }

    setLoading(true);
    setAuthRequired(false);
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
      if (err?.response?.status === 401) {
        setAuthRequired(true);
      } else {
        showMsg("Failed to load existing Facebook settings", "error");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleFetchPages = async () => {
    if (!userToken.trim()) {
      showMsg("Please enter a valid Facebook User Access Token", "error");
      return;
    }

    setLoading(true);
    setFetchWarning(null);
    try {
      const response = await fetchFacebookPages(userToken.trim());
      const rawData = response.data;
      const list = Array.isArray(rawData) ? rawData : (rawData?.pages || []);
      const warning = !Array.isArray(rawData) ? rawData?.warning : null;
      const exchanged = !Array.isArray(rawData) ? Boolean(rawData?.exchangedLongLived) : false;

      if (warning) setFetchWarning(warning);

      const pages: FacebookPage[] = list.map((item: any) => ({
        pageId: item.pageId,
        pageName: item.pageName,
        accessToken: item.accessToken,
        maskedToken: item.maskedToken,
        isActive: true,
        category: item.category,
        assignedCategories: "*",
        keywordFilters: "",
        maxPostsPerDay: 10,
        minIntervalMinutes: 30,
        isLongLivedToken: item.isLongLivedToken ?? exchanged,
        tokenExpiresAtUtc: item.tokenExpiresAtUtc ?? null,
      }));

      if (pages.length === 0) {
        showMsg("No pages found under this Facebook Account", "info");
      } else {
        setFetchedPages(pages);
        setHasFetched(true);
        showMsg(
          exchanged
            ? `Fetched ${pages.length} page(s) with long-lived tokens!`
            : `Fetched ${pages.length} page(s). See warning regarding token expiry.`,
          exchanged ? "success" : "warning"
        );
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setAuthRequired(true);
        return;
      }
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || "Failed to fetch pages";
      showMsg(`Error: ${errorMsg}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (pageId: string) => {
    try {
      const response = await toggleFacebookPage(pageId);
      const updatedIsActive = response.data.isActive;
      setSavedSettings(prev =>
        prev.map(p => (p.pageId === pageId ? { ...p, isActive: updatedIsActive } : p))
      );
      showMsg("Page status updated successfully", "success");
    } catch (err: any) {
      if (err?.response?.status === 401) setAuthRequired(true);
      else showMsg("Failed to update status", "error");
    }
  };

  const handleDeletePage = async (pageId: string) => {
    if (!window.confirm("Are you sure you want to remove this Facebook page configuration?")) return;
    try {
      await deleteFacebookPage(pageId);
      setSavedSettings(prev => prev.filter(p => p.pageId !== pageId));
      showMsg("Page configuration removed successfully", "success");
    } catch (err: any) {
      if (err?.response?.status === 401) setAuthRequired(true);
      else showMsg("Failed to remove page configuration", "error");
    }
  };

  const updateFetchedPageField = (pageId: string, patch: Partial<FacebookPage>) => {
    setFetchedPages(prev => prev.map(p => (p.pageId === pageId ? { ...p, ...patch } : p)));
  };

  const handleSaveSettings = async () => {
    if (fetchedPages.length === 0) return;

    setLoading(true);
    try {
      const payload = fetchedPages.map(p => ({
        pageId: p.pageId,
        pageName: p.pageName,
        accessToken: p.accessToken,
        isActive: p.isActive,
        assignedCategories: p.assignedCategories || "*",
        keywordFilters: p.keywordFilters || "",
        maxPostsPerDay: Number(p.maxPostsPerDay) || 10,
        minIntervalMinutes: Number(p.minIntervalMinutes) || 30,
        isLongLivedToken: Boolean(p.isLongLivedToken),
        tokenExpiresAtUtc: p.tokenExpiresAtUtc || null,
      }));

      await saveFacebookSettings(payload);
      showMsg("Facebook page settings saved successfully!", "success");
      setFetchedPages([]);
      setHasFetched(false);
      setUserToken("");
      setFetchWarning(null);
      await loadAll();
    } catch (err: any) {
      if (err?.response?.status === 401) setAuthRequired(true);
      else showMsg("Failed to save settings: " + (err.response?.data?.error || err.message), "error");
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
      showMsg("Page routing settings updated!", "success");
      setEditingPage(null);
      await loadAll();
    } catch (err: any) {
      if (err?.response?.status === 401) setAuthRequired(true);
      else showMsg("Failed to update page: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleTestPost = async (pageId: string) => {
    showMsg("Sending test post with latest matched article...", "info");
    try {
      const response = await testFacebookPost(pageId);
      showMsg(response.data.message || "Test post succeeded!", "success");
      await loadAll();
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setAuthRequired(true);
        return;
      }
      const details = err.response?.data?.details || err.response?.data?.error || err.message;
      showMsg(`Test post failed: ${details}`, "error");
      await loadAll();
    }
  };

  const formatUtcDate = (value?: string | Date | null) => {
    if (!value) return "Never";
    const str = typeof value === "string" ? value : value.toISOString();
    const d = new Date(str.endsWith("Z") ? str : `${str}Z`);
    return isNaN(d.getTime()) ? str : d.toLocaleString();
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

  return (
    <Box component="main" sx={{ p: { xs: 2, sm: 4 }, maxWidth: 1280, mx: "auto", minHeight: "70vh" }}>
      <SEOMeta
        title="Facebook Automation Integration"
        description="Configure automated news feed posting to Facebook Pages with category routing, UTM tracking, and rate limiting."
        canonical="https://worldnewzs.in/facebook-settings"
        noIndex={true}
      />

      {/* Header */}
      <Box component="section" sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <FacebookIcon color="primary" sx={{ fontSize: 40 }} />
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 800, letterSpacing: 0.5 }}>
            Facebook Automation Settings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Route WorldNewzs articles by category or AI keywords to dedicated Facebook Pages with deep links & UTM tracking.
          </Typography>
        </Box>
        <Box sx={{ ml: "auto", display: "flex", gap: 1 }}>
          <Button
            id="fb-back-to-admin-btn"
            component={RouterLink}
            to="/admin"
            startIcon={<ArrowBackIcon />}
            variant="outlined"
            size="small"
          >
            Admin Panel
          </Button>
          <Button
            id="fb-settings-refresh-btn"
            startIcon={<RefreshIcon />}
            variant="outlined"
            size="small"
            onClick={loadAll}
            disabled={loading || authRequired}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Auth Gate */}
      {authRequired ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: "center", borderRadius: 2, maxWidth: 520, mx: "auto", mt: 6 }}>
          <LockIcon color="primary" sx={{ fontSize: 48, mb: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
            Admin Authentication Required
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Sign in through the WorldNewzs Admin Panel first so your session token can securely manage Facebook Page automation.
          </Typography>
          <Button
            id="fb-go-to-admin-login-btn"
            component={RouterLink}
            to="/admin"
            variant="contained"
            color="primary"
            startIcon={<LockIcon />}
          >
            Go to Admin Login
          </Button>
        </Paper>
      ) : (
        <>
          {/* Server Configuration Status Banner */}
          {configStatus && (
            <Alert
              severity={configStatus.appConfigured ? "success" : "warning"}
              sx={{ mb: 3 }}
            >
              {configStatus.appConfigured
                ? `Meta App credentials configured (Graph API ${configStatus.graphApiVersion}). Newly fetched Page tokens will automatically be exchanged for non-expiring long-lived tokens.`
                : `Meta App credentials missing on backend (${!configStatus.hasAppId ? "FACEBOOK_APP_ID" : ""}${!configStatus.hasAppId && !configStatus.hasAppSecret ? ", " : ""}${!configStatus.hasAppSecret ? "FACEBOOK_APP_SECRET" : ""}). Graph API ${configStatus.graphApiVersion}. Add those env vars on your server before connecting pages so tokens don't expire after ~1–2 hours.`}
            </Alert>
          )}

          <Grid container spacing={3}>
            {/* Left Column: Token Form & Setup Guidance */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Paper component="section" elevation={2} sx={{ p: 3, mb: 3, borderRadius: 2 }}>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
                  Add / Refresh Facebook Token
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                  Paste a Facebook User Access Token to import pages you manage. When <code>FACEBOOK_APP_ID</code> and <code>FACEBOOK_APP_SECRET</code> are set, tokens are exchanged automatically into long-lived Page Access Tokens.
                </Typography>

                <TextField
                  id="fb-user-access-token-input"
                  fullWidth
                  label="Facebook User Access Token"
                  variant="outlined"
                  type={showToken ? "text" : "password"}
                  value={userToken}
                  onChange={(e) => setUserToken(e.target.value)}
                  placeholder="EAAr8NUGXPpQ..."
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
                  startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <FacebookIcon />}
                  sx={{ py: 1.2, fontWeight: "bold" }}
                >
                  {loading ? "Fetching..." : "Fetch Managed Pages"}
                </Button>
              </Paper>

              <Paper component="section" elevation={1} sx={{ p: 3, borderRadius: 2, bgcolor: "action.hover" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                  <HelpOutlineIcon color="primary" />
                  <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
                    Meta Setup Checklist
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Required Graph API scopes:
                </Typography>
                <Box component="ul" sx={{ pl: 2.5, mt: 0, mb: 2, fontSize: "0.875rem", color: "text.secondary" }}>
                  <li><code>pages_show_list</code></li>
                  <li><code>pages_read_engagement</code></li>
                  <li><code>pages_manage_posts</code></li>
                  <li><code>pages_manage_engagement</code></li>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Server environment variables:
                </Typography>
                <Box component="ul" sx={{ pl: 2.5, mt: 0, mb: 2, fontSize: "0.82rem", color: "text.secondary" }}>
                  <li><code>FACEBOOK_APP_ID</code></li>
                  <li><code>FACEBOOK_APP_SECRET</code></li>
                  <li><code>FACEBOOK_GRAPH_API_VERSION</code> (optional, default <code>v20.0</code>)</li>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Generate tokens at the{" "}
                  <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>
                    Facebook Graph API Explorer
                  </a>
                  . Keep your Meta App in <strong>Live</strong> mode so posts are visible to the public.
                </Typography>
              </Paper>
            </Grid>

            {/* Right Column: Fetched & Configured Pages */}
            <Grid size={{ xs: 12, md: 8 }}>
              {hasFetched && fetchedPages.length > 0 && (
                <Paper component="section" elevation={3} sx={{ p: 3, mb: 3, border: "1px solid", borderColor: "primary.main", borderRadius: 2 }}>
                  <Typography variant="h6" component="h2" color="primary" sx={{ fontWeight: 700, mb: 1 }}>
                    New / Refreshed Pages Found ({fetchedPages.length})
                  </Typography>
                  {fetchWarning && (
                    <Alert severity="warning" sx={{ mb: 2 }}>{fetchWarning}</Alert>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Assign which categories route to each page, set daily caps/spacing, then click Save.
                  </Typography>

                  <Grid container spacing={2}>
                    {fetchedPages.map((page) => (
                      <Grid size={{ xs: 12 }} key={page.pageId}>
                        <Card variant="outlined" sx={{ p: 2 }}>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                            <Box>
                              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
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
                                  color="primary"
                                />
                              }
                              label={page.isActive ? "Import Active" : "Import Paused"}
                              labelPlacement="start"
                            />
                          </Box>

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
                                placeholder="e.g. ai,openai,gemini,cricket"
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
                        </Card>
                      </Grid>
                    ))}
                  </Grid>

                  <Box sx={{ display: "flex", gap: 2, mt: 3, justifyContent: "flex-end" }}>
                    <Button
                      id="fb-cancel-fetched-btn"
                      variant="outlined"
                      color="secondary"
                      onClick={() => { setFetchedPages([]); setHasFetched(false); setFetchWarning(null); }}
                    >
                      Cancel
                    </Button>
                    <Button
                      id="fb-save-fetched-btn"
                      variant="contained"
                      color="success"
                      onClick={handleSaveSettings}
                      disabled={loading}
                    >
                      Save Page Configurations
                    </Button>
                  </Box>
                </Paper>
              )}

              {/* Configured Pages */}
              <Paper component="section" elevation={2} sx={{ p: 3, borderRadius: 2 }}>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
                  Configured Pages ({savedSettings.length})
                </Typography>

                {savedSettings.length === 0 ? (
                  <Alert severity="info">
                    No Facebook pages are configured yet. Paste a User Access Token on the left to import your pages.
                  </Alert>
                ) : (
                  <Grid container spacing={2}>
                    {savedSettings.map((page) => {
                      const cats = parseCategories(page.assignedCategories);
                      return (
                        <Grid size={{ xs: 12 }} key={page.pageId}>
                          <Card sx={{ p: 1.5, borderLeft: "4px solid", borderLeftColor: page.isActive ? "success.main" : "text.disabled" }}>
                            <CardContent sx={{ pb: 1 }}>
                              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1, flexWrap: "wrap" }}>
                                <Box>
                                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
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
                                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                                  <FormControlLabel
                                    control={
                                      <Switch
                                        id={`fb-toggle-${page.pageId}`}
                                        checked={page.isActive}
                                        onChange={() => handleToggleActive(page.pageId)}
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
                                      <ErrorIcon color="disabled" fontSize="small" />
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
                                Routing & Limits
                              </Button>
                              <Button
                                id={`fb-delete-${page.pageId}`}
                                size="small"
                                color="error"
                                startIcon={<DeleteIcon />}
                                onClick={() => handleDeletePage(page.pageId)}
                              >
                                Remove
                              </Button>
                              <Button
                                id={`fb-test-${page.pageId}`}
                                size="small"
                                color="primary"
                                variant="outlined"
                                startIcon={<SendIcon />}
                                onClick={() => handleTestPost(page.pageId)}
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
          <Paper component="section" elevation={2} sx={{ p: 3, mt: 3, borderRadius: 2 }}>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
              Recent Automated Post Logs ({postLogs.length})
            </Typography>
            {postLogs.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No automated or test posts recorded yet. Trigger a Test Post after connecting a page to verify delivery.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Time</TableCell>
                      <TableCell>Page</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell>Article & Shared Link</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {postLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell sx={{ whiteSpace: "nowrap", fontSize: "0.78rem" }}>
                          {formatUtcDate(log.postedAtUtc)}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{log.pageName}</TableCell>
                        <TableCell>
                          <Chip size="small" label={log.category} variant="outlined" />
                        </TableCell>
                        <TableCell sx={{ maxWidth: 360 }}>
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
                          <Chip
                            size="small"
                            label={log.status}
                            color={log.status === "Posted" ? "success" : "error"}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </>
      )}

      {/* Edit Routing & Limits Dialog */}
      <Dialog open={Boolean(editingPage)} onClose={() => setEditingPage(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Routing & Limits — {editingPage?.pageName}</DialogTitle>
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
                  Select one or more categories for this Facebook Page. Choosing &quot;AI&quot; filters Technology/Discover stories by AI keywords.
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
                helperText="If set, only articles whose title or description matches at least one keyword will post to this page."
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

      {/* Toast notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert onClose={handleCloseNotification} severity={notification.severity} sx={{ width: "100%" }}>
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default FacebookSettings;
