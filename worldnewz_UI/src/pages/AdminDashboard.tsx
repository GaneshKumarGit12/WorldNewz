import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams, Link as RouterLink } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  TextField,
  Tabs,
  Tab,
  Chip,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Drawer,
  Divider,
  InputAdornment,
  useMediaQuery,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import type { GridColDef } from "@mui/x-data-grid";

// Icons
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import SearchIcon from "@mui/icons-material/Search";
import ShareIcon from "@mui/icons-material/Share";
import SpeedIcon from "@mui/icons-material/Speed";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import BuildIcon from "@mui/icons-material/Build";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import DeleteIcon from "@mui/icons-material/Delete";
import LockIcon from "@mui/icons-material/Lock";
import StorageIcon from "@mui/icons-material/Storage";
import EmailIcon from "@mui/icons-material/Email";
import PollIcon from "@mui/icons-material/Poll";
import QuizIcon from "@mui/icons-material/Quiz";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadIcon from "@mui/icons-material/Download";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ArticleIcon from "@mui/icons-material/Article";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { useColorMode } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { SEOMeta } from "../seo/SEOMeta";
import { getAdminTheme, ADMIN_TOKENS } from "../components/admin/adminTheme";
import { AdminKpiCard } from "../components/admin/AdminKpiCard";
import {
  AdminBarChart,
  AdminLineChart,
  AdminPieChart,
  IntegrationNotConnectedAlert,
} from "../components/admin/AdminCharts";
import { GscPerformancePanel } from "../components/admin/GscPerformancePanel";
import { Ga4AudiencePanel } from "../components/admin/Ga4AudiencePanel";
import { AdminAccountPanel } from "../components/admin/AdminAccountPanel";
import { FacebookAutomationPanel } from "../components/admin/FacebookAutomationPanel";
import { InstagramAutomationPanel } from "../components/admin/InstagramAutomationPanel";
import { NewsDataIoPanel } from "../components/admin/NewsDataIoPanel";
import { AutoNewsPanel } from "../components/admin/AutoNewsPanel";
import {
  adminLogin,
  fetchAdminMe,
  adminForgotUsername,
  adminForgotPassword,
  adminResetPassword,
  fetchDbStorage,
  fetchSubscribers,
  deleteSubscriber,
  verifySubscriber,
  fetchAdminPollHistory,
  deletePollHistory,
  fetchAdminQuizHistory,
  deleteQuizHistory,
  testSmtpSettings,
  fetchAdminAnalytics,
  fetchAdminSettingsStatus,
  exportAdminReport,
  triggerAdminRefreshAll,
  triggerAdminPreEnrich,
  triggerAdminRefreshSeoKeywords,
  triggerAdminArticleLifecycle,
  resetAdminProviderSuspension,
} from "../api/apiClient";
import type {
  DbStorageResponse,
  NewsletterSubscriber,
  PollSubmissionHistoryItem,
  QuizSubmissionHistoryItem,
  AdminProfileResponse,
} from "../api/apiClient";

type ModuleKey =
  | "overview"
  | "audience"
  | "seo"
  | "social"
  | "pages"
  | "providers"
  | "quality"
  | "technical"
  | "management";

const NAV_ITEMS: Array<{ key: ModuleKey; label: string; icon: React.ReactNode }> = [
  { key: "overview", label: "Overview", icon: <DashboardIcon /> },
  { key: "audience", label: "Audience Analytics", icon: <PeopleIcon /> },
  { key: "seo", label: "SEO Analytics", icon: <SearchIcon /> },
  { key: "social", label: "Social Media", icon: <ShareIcon /> },
  { key: "pages", label: "Page Performance", icon: <SpeedIcon /> },
  { key: "providers", label: "News API Monitoring", icon: <CloudDoneIcon /> },
  { key: "quality", label: "Content Quality", icon: <FactCheckIcon /> },
  { key: "technical", label: "Technical Health", icon: <BuildIcon /> },
  { key: "management", label: "Admin Management", icon: <AdminPanelSettingsIcon /> },
];

const SIDEBAR_WIDTH = 250;

const AdminDashboard: React.FC = () => {
  const { mode, toggleMode } = useColorMode();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const adminTheme = useMemo(() => getAdminTheme(mode), [mode]);
  const isMobile = useMediaQuery(adminTheme.breakpoints.down("md"));

  // Auth & Recovery states
  const [adminToken, setAdminToken] = useState<string | null>(() => localStorage.getItem("adminToken"));
  const [profile, setProfile] = useState<AdminProfileResponse | null>(null);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Unified modal auth view (single sleek popup window for Login, Forgot Username, Forgot Password, Reset)
  const [authView, setAuthView] = useState<"login" | "forgot-username" | "forgot-password">("login");
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [forgotUserEmail, setForgotUserEmail] = useState("");
  const [forgotUserStatus, setForgotUserStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [forgotPwdId, setForgotPwdId] = useState("");
  const [forgotPwdStatus, setForgotPwdStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const resetTokenParam = searchParams.get("resetToken");
  const [resetNewPwd, setResetNewPwd] = useState("");
  const [resetConfirmPwd, setResetConfirmPwd] = useState("");
  const [resetStatus, setResetStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  // Navigation & Filters
  const initialModule = (searchParams.get("module") as ModuleKey) || "overview";
  const validModules: ModuleKey[] = ["overview", "audience", "seo", "social", "pages", "providers", "quality", "technical", "management"];
  const [activeModule, setActiveModule] = useState<ModuleKey>(
    validModules.includes(initialModule) ? initialModule : "overview"
  );
  const [socialTab, setSocialTab] = useState<number>(() => {
    const t = searchParams.get("tab");
    return t === "pages" ? 1 : t === "instagram" ? 2 : 0;
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [days, setDays] = useState<number>(28);
  const [gscSearchType, setGscSearchType] = useState<string>("web");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [autoRefreshSec, setAutoRefreshSec] = useState<number>(0);

  // Module data
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overviewData, setOverviewData] = useState<any>(null);
  const [audienceData, setAudienceData] = useState<any>(null);
  const [seoData, setSeoData] = useState<any>(null);
  const [socialData, setSocialData] = useState<any>(null);
  const [pagesData, setPagesData] = useState<any>(null);
  const [providersData, setProvidersData] = useState<any>(null);
  const [qualityData, setQualityData] = useState<any>(null);
  const [techData, setTechData] = useState<any>(null);
  const [settingsStatus, setSettingsStatus] = useState<any>(null);
  const [storageInfo, setStorageInfo] = useState<DbStorageResponse | null>(null);

  // Management sub-tabs
  const [mgmtTab, setMgmtTab] = useState(0); // 0: Account, 1: Subscribers, 2: Polls, 3: Quiz, 4: Config & Actions
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [polls, setPolls] = useState<PollSubmissionHistoryItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizSubmissionHistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; type: "subscriber" | "poll" | "quiz" } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // SMTP Test
  const [smtpTestEmail, setSmtpTestEmail] = useState("");
  const [smtpTestLoading, setSmtpTestLoading] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [refreshingKeywords, setRefreshingKeywords] = useState(false);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  const [lifecycleNotice, setLifecycleNotice] = useState<string | null>(null);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("adminToken");
    setAdminToken(null);
    setProfile(null);
    setSubscribers([]);
    setPolls([]);
    setQuizzes([]);
  }, []);

  const handleUnauthorized = useCallback((err: any) => {
    if (err?.response?.status === 401) {
      handleLogout();
      setLoginError("Your admin session expired or was revoked. Please sign in again.");
      return true;
    }
    return false;
  }, [handleLogout]);

  const loadProfile = useCallback(async (tok: string) => {
    try {
      const res = await fetchAdminMe(tok);
      setProfile(res.data);
    } catch (err) {
      handleUnauthorized(err);
    }
  }, [handleUnauthorized]);

  const loadActiveModule = useCallback(async (tok: string) => {
    setLoading(true);
    setError(null);
    try {
      switch (activeModule) {
        case "overview": {
          const res = await fetchAdminAnalytics("overview", tok, { days });
          setOverviewData(res.data);
          break;
        }
        case "audience": {
          const res = await fetchAdminAnalytics("audience", tok, { days });
          setAudienceData(res.data);
          break;
        }
        case "seo": {
          const res = await fetchAdminAnalytics("seo", tok, { days, searchType: gscSearchType });
          setSeoData(res.data);
          break;
        }
        case "social": {
          const res = await fetchAdminAnalytics("social", tok, { days });
          setSocialData(res.data);
          break;
        }
        case "pages": {
          const res = await fetchAdminAnalytics("pages", tok, { days, category: categoryFilter });
          setPagesData(res.data);
          break;
        }
        case "providers": {
          const res = await fetchAdminAnalytics("news-api-health", tok);
          setProvidersData(res.data);
          break;
        }
        case "quality": {
          const res = await fetchAdminAnalytics("content-quality", tok);
          setQualityData(res.data);
          break;
        }
        case "technical": {
          const [techRes, storRes] = await Promise.all([
            fetchAdminAnalytics("technical-health", tok, { days }),
            fetchDbStorage(tok),
          ]);
          setTechData(techRes.data);
          setStorageInfo(storRes.data);
          break;
        }
        case "management": {
          const [statusRes, storRes] = await Promise.all([
            fetchAdminSettingsStatus(tok),
            fetchDbStorage(tok),
          ]);
          setSettingsStatus(statusRes.data);
          setStorageInfo(storRes.data);
          if (mgmtTab === 1) {
            setSubscribers((await fetchSubscribers(tok)).data);
          } else if (mgmtTab === 2) {
            setPolls((await fetchAdminPollHistory(tok)).data);
          } else if (mgmtTab === 3) {
            setQuizzes((await fetchAdminQuizHistory(tok)).data);
          }
          break;
        }
      }
    } catch (err: any) {
      if (!handleUnauthorized(err)) {
        setError(err.response?.data?.error || "Failed to load dashboard module data.");
      }
    } finally {
      setLoading(false);
    }
  }, [activeModule, days, gscSearchType, categoryFilter, mgmtTab, handleUnauthorized]);

  useEffect(() => {
    if (adminToken) {
      loadProfile(adminToken);
    }
  }, [adminToken, loadProfile]);

  useEffect(() => {
    if (adminToken) {
      loadActiveModule(adminToken);
    }
  }, [adminToken, loadActiveModule]);

  useEffect(() => {
    if (!adminToken || autoRefreshSec <= 0) return;
    const id = window.setInterval(() => loadActiveModule(adminToken), autoRefreshSec * 1000);
    return () => window.clearInterval(id);
  }, [adminToken, autoRefreshSec, loadActiveModule]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setAuthLoading(true);
    try {
      const res = await adminLogin(adminUsername, adminPassword);
      if (res.data?.token) {
        localStorage.setItem("adminToken", res.data.token);
        setAdminToken(res.data.token);
        setAdminUsername("");
        setAdminPassword("");
      } else {
        setLoginError("Login succeeded but no token was returned.");
      }
    } catch (err: any) {
      setLoginError(err.response?.data?.error || "Invalid administrator credentials.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotUserStatus(null);
    try {
      const res = await adminForgotUsername(forgotUserEmail);
      setForgotUserStatus({
        type: "success",
        text: res.data.emailConfigured === false
          ? `${res.data.message} (Note: No email transport is currently configured in .env.)`
          : res.data.message,
      });
    } catch (err: any) {
      setForgotUserStatus({ type: "error", text: err.response?.data?.error || "Request failed." });
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotPwdStatus(null);
    try {
      const res = await adminForgotPassword(forgotPwdId);
      setForgotPwdStatus({
        type: "success",
        text: res.data.emailConfigured === false
          ? `${res.data.message} (Note: No email transport is currently configured in .env.)`
          : res.data.message,
      });
    } catch (err: any) {
      setForgotPwdStatus({ type: "error", text: err.response?.data?.error || "Request failed." });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTokenParam) return;
    setResetStatus(null);
    if (resetNewPwd !== resetConfirmPwd) {
      setResetStatus({ type: "error", text: "Passwords do not match." });
      return;
    }
    setResetBusy(true);
    try {
      const res = await adminResetPassword(resetTokenParam, resetNewPwd, resetConfirmPwd);
      setResetStatus({ type: "success", text: res.data.message });
      setResetNewPwd("");
      setResetConfirmPwd("");
      const next = new URLSearchParams(searchParams);
      next.delete("resetToken");
      setTimeout(() => setSearchParams(next, { replace: true }), 1500);
    } catch (err: any) {
      setResetStatus({ type: "error", text: err.response?.data?.error || "Reset failed." });
    } finally {
      setResetBusy(false);
    }
  };

  const handleExport = async (format: "csv" | "json") => {
    if (!adminToken) return;
    const section = activeModule === "providers" ? "providers" : activeModule === "quality" ? "content-quality" : "overview";
    try {
      const res = await exportAdminReport(section, format, days, adminToken);
      const blob = new Blob([res.data]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `worldnewzs-${section}-${days}d.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${format.toUpperCase()} report.`, "success");
    } catch {
      showToast("Failed to export report.", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !adminToken) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "subscriber") await deleteSubscriber(deleteTarget.id, adminToken);
      else if (deleteTarget.type === "poll") await deletePollHistory(deleteTarget.id, adminToken);
      else await deleteQuizHistory(deleteTarget.id, adminToken);
      showToast("Record deleted.", "success");
      loadActiveModule(adminToken);
    } catch (err: any) {
      showToast(err.response?.data?.error || "Delete failed.", "error");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleVerifySubscriber = async (id: number) => {
    if (!adminToken) return;
    try {
      await verifySubscriber(id, adminToken);
      showToast("Subscriber verified.", "success");
      loadActiveModule(adminToken);
    } catch {
      showToast("Verification failed.", "error");
    }
  };

  const handleTestSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !smtpTestEmail) return;
    setSmtpTestLoading(true);
    setSmtpTestResult(null);
    try {
      const res = await testSmtpSettings(smtpTestEmail, adminToken);
      setSmtpTestResult({ success: true, message: res.data.message });
    } catch (err: any) {
      setSmtpTestResult({ success: false, message: err.response?.data?.error || "Email delivery failed." });
    } finally {
      setSmtpTestLoading(false);
    }
  };

  const handleRefreshSeoKeywords = async () => {
    if (!adminToken) return;
    setRefreshingKeywords(true);
    try {
      const res = await triggerAdminRefreshSeoKeywords(adminToken);
      showToast(res.data.message || "SEO keywords refreshed.", "success");
      const seoRes = await fetchAdminAnalytics("seo", adminToken, { days, searchType: gscSearchType });
      setSeoData(seoRes.data);
    } catch (err: any) {
      if (!handleUnauthorized(err)) {
        showToast(err.response?.data?.error || "Failed to refresh SEO keywords.", "error");
      }
    } finally {
      setRefreshingKeywords(false);
    }
  };

  const handleRunLifecycle = async (dryRun: boolean) => {
    if (!adminToken) return;
    setLifecycleBusy(true);
    try {
      const res = await triggerAdminArticleLifecycle(adminToken, dryRun, 1000);
      const d = res.data;
      const mb = (d.estimatedBytesFreed / (1024 * 1024)).toFixed(1);
      const msg = `${dryRun ? "[Dry Run Preview]" : "[Completed]"} Slugs backfilled: ${d.slugsBackfilled}, Promoted to evergreen: ${d.promotedToEvergreen}, Hot→Warm: ${d.movedHotToWarm}, Compacted: ${d.fullContentCompacted} (~${mb} MB), Expired: ${d.markedExpired}, Purged: ${d.deletedExpired}.`;
      setLifecycleNotice(msg);
      showToast(dryRun ? "Lifecycle preview ready." : "Article lifecycle executed.", "success");
      if (!dryRun) {
        const seoRes = await fetchAdminAnalytics("seo", adminToken, { days, searchType: gscSearchType });
        setSeoData(seoRes.data);
      }
    } catch (err: any) {
      if (!handleUnauthorized(err)) {
        showToast(err.response?.data?.error || "Lifecycle action failed.", "error");
      }
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleResetProvider = async (provider: string) => {
    if (!adminToken) return;
    setActionBusy(`reset-${provider}`);
    try {
      const res = await resetAdminProviderSuspension(adminToken, provider);
      showToast(res.data.message || `${provider} reset.`, "success");
      const provRes = await fetchAdminAnalytics("news-api-health", adminToken);
      setProvidersData(provRes.data);
    } catch (err: any) {
      if (!handleUnauthorized(err)) {
        showToast(err.response?.data?.error || "Failed to reset provider.", "error");
      }
    } finally {
      setActionBusy(null);
    }
  };

  const handleRunAdminAction = async (kind: "refresh" | "enrich") => {
    if (!adminToken) return;
    setActionBusy(kind);
    try {
      if (kind === "refresh") await triggerAdminRefreshAll(adminToken);
      else await triggerAdminPreEnrich(adminToken);
      showToast(kind === "refresh" ? "All feeds refreshed." : "Pre-enrichment completed.", "success");
    } catch (err: any) {
      showToast(err.response?.data?.error || "Action failed.", "error");
    } finally {
      setActionBusy(null);
    }
  };

  const formatDateTime = (s?: string) => {
    if (!s) return "N/A";
    const d = new Date(s.endsWith("Z") ? s : `${s}Z`);
    return isNaN(d.getTime()) ? s : d.toLocaleString();
  };

  const q = searchQuery.toLowerCase().trim();
  const filteredSubscribers = subscribers.filter((s) => !q || `${s.email} ${s.name} ${s.subscriptionType}`.toLowerCase().includes(q));
  const filteredPolls = polls.filter((p) => !q || `${p.name} ${p.email} ${p.status}`.toLowerCase().includes(q));
  const filteredQuizzes = quizzes.filter((z) => !q || `${z.name} ${z.email} ${z.status}`.toLowerCase().includes(q));

  const subscriberColumns: GridColDef[] = [
    { field: "id", headerName: "ID", width: 70 },
    { field: "email", headerName: "Email", flex: 1.5 },
    { field: "name", headerName: "Name", flex: 1 },
    { field: "subscriptionType", headerName: "Method", width: 110 },
    {
      field: "isVerified",
      headerName: "Status",
      width: 110,
      renderCell: (p) => <Chip size="small" label={p.value ? "Verified" : "Pending"} color={p.value ? "success" : "warning"} />,
    },
    { field: "subscribedAt", headerName: "Date", width: 180, valueFormatter: (v: any) => formatDateTime(v) },
    {
      field: "actions",
      headerName: "Actions",
      width: 110,
      sortable: false,
      renderCell: (p) => (
        <Box sx={{ display: "flex", gap: 0.5 }}>
          {!p.row.isVerified && (
            <Tooltip title="Verify">
              <IconButton id={`verify-sub-${p.row.id}`} size="small" color="success" onClick={() => handleVerifySubscriber(p.row.id)}>
                <CheckCircleIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          <IconButton id={`delete-sub-${p.row.id}`} size="small" color="error" onClick={() => setDeleteTarget({ id: p.row.id, type: "subscriber" })}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ];

  const pollColumns: GridColDef[] = [
    { field: "id", headerName: "ID", width: 70 },
    { field: "name", headerName: "Participant", flex: 1 },
    { field: "email", headerName: "Email", flex: 1.5 },
    { field: "percentage", headerName: "Score %", width: 100 },
    { field: "status", headerName: "Status", width: 110 },
    { field: "submittedAt", headerName: "Submitted", width: 180, valueFormatter: (v: any) => formatDateTime(v) },
    {
      field: "actions",
      headerName: "Action",
      width: 80,
      sortable: false,
      renderCell: (p) => (
        <IconButton id={`delete-poll-${p.row.id}`} size="small" color="error" onClick={() => setDeleteTarget({ id: p.row.id, type: "poll" })}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      ),
    },
  ];

  const quizColumns: GridColDef[] = [
    { field: "id", headerName: "ID", width: 70 },
    { field: "name", headerName: "Player", flex: 1 },
    { field: "email", headerName: "Email", flex: 1.5 },
    { field: "score", headerName: "Score", width: 80 },
    { field: "coins", headerName: "Coins", width: 85 },
    { field: "percentage", headerName: "%", width: 75 },
    { field: "submittedAt", headerName: "Date", width: 180, valueFormatter: (v: any) => formatDateTime(v) },
    {
      field: "actions",
      headerName: "Action",
      width: 80,
      sortable: false,
      renderCell: (p) => (
        <IconButton id={`delete-quiz-${p.row.id}`} size="small" color="error" onClick={() => setDeleteTarget({ id: p.row.id, type: "quiz" })}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      ),
    },
  ];

  const sidebarContent = (
    <Box
      sx={{
        height: "100%",
        bgcolor: mode === "dark" ? ADMIN_TOKENS.navyDeep : ADMIN_TOKENS.navy,
        color: "#F8FAFC",
        display: "flex",
        flexDirection: "column",
        width: SIDEBAR_WIDTH,
      }}
    >
      <Box sx={{ p: 2.5, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.02em" }}>
          WorldNewzs
        </Typography>
        <Typography variant="caption" sx={{ color: ADMIN_TOKENS.cyanLight, fontWeight: 600 }}>
          Analytics & Admin Console
        </Typography>
      </Box>

      <List sx={{ flexGrow: 1, px: 1.25, py: 1.5 }}>
        {NAV_ITEMS.map((item) => {
          const selected = activeModule === item.key;
          return (
            <ListItemButton
              key={item.key}
              id={`admin-nav-${item.key}`}
              selected={selected}
              onClick={() => {
                setActiveModule(item.key);
                setMobileDrawerOpen(false);
              }}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                color: selected ? "#FFFFFF" : "#CBD5E1",
                bgcolor: selected ? "rgba(37, 99, 235, 0.28) !important" : "transparent",
                borderLeft: selected ? `3px solid ${ADMIN_TOKENS.cyanLight}` : "3px solid transparent",
                "&:hover": { bgcolor: "rgba(255,255,255,0.07)" },
              }}
            >
              <ListItemIcon sx={{ color: selected ? ADMIN_TOKENS.cyanLight : "#94A3B8", minWidth: 36 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: "0.86rem", fontWeight: selected ? 700 : 500 }} />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />
      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography variant="caption" sx={{ color: "#94A3B8" }}>
          Signed in as <strong style={{ color: "#FFFFFF" }}>{profile?.username || "Admin"}</strong>
        </Typography>
        <Button
          id="admin-logout-btn"
          size="small"
          variant="outlined"
          color="error"
          startIcon={<LogoutIcon />}
          onClick={handleLogout}
          sx={{ borderColor: "rgba(239,68,68,0.5)", color: "#FCA5A5" }}
        >
          Sign Out
        </Button>
      </Box>
    </Box>
  );

  // ---------------- RENDER ----------------
  return (
    <ThemeProvider theme={adminTheme}>
      <SEOMeta
        title="Admin Analytics & Control Center | WorldNewzs"
        description="Authenticated WorldNewzs administrator analytics and management portal."
        canonical="https://worldnewzs.in/admin"
        noIndex={true}
      />

      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "background.default",
          color: "text.primary",
          display: "flex",
          backgroundImage: !adminToken
            ? mode === "dark"
              ? "radial-gradient(circle at 20% 20%, rgba(37,99,235,0.16), transparent 45%), radial-gradient(circle at 80% 80%, rgba(6,182,212,0.14), transparent 45%)"
              : "radial-gradient(circle at 20% 20%, rgba(37,99,235,0.10), transparent 45%), radial-gradient(circle at 80% 80%, rgba(6,182,212,0.10), transparent 45%)"
            : "none",
        }}
      >
        {!adminToken ? (
          /* ---------- UNIFIED MODAL POPUP FOR ALL ADMIN LOGIN / RECOVERY UI ---------- */
          <Dialog
            open={true}
            maxWidth="xs"
            fullWidth
            PaperProps={{
              sx: {
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "background.paper",
                boxShadow:
                  mode === "dark"
                    ? "0 24px 60px rgba(0,0,0,0.65)"
                    : "0 24px 60px rgba(15,23,42,0.18)",
                overflow: "hidden",
              },
            }}
            slotProps={{
              backdrop: {
                sx: {
                  backdropFilter: "blur(10px)",
                  backgroundColor:
                    mode === "dark" ? "rgba(2,6,23,0.72)" : "rgba(15,23,42,0.35)",
                },
              },
            }}
          >
            {/* Compact Navy accent bar */}
            <Box
              sx={{
                height: 4,
                background: `linear-gradient(90deg, ${ADMIN_TOKENS.navy}, ${ADMIN_TOKENS.blue}, ${ADMIN_TOKENS.cyan})`,
              }}
            />

            <DialogContent sx={{ p: { xs: 2.75, sm: 3.5 } }}>
              {/* Modal Header */}
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2.5 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Box
                    sx={{
                      p: 1.1,
                      borderRadius: 2,
                      bgcolor: ADMIN_TOKENS.navy,
                      color: ADMIN_TOKENS.cyanLight,
                      display: "flex",
                    }}
                  >
                    <LockIcon fontSize="small" />
                  </Box>
                  <Box>
                    <Typography component="h1" variant="h6" sx={{ lineHeight: 1.2 }}>
                      {resetTokenParam
                        ? "Reset Password"
                        : authView === "forgot-username"
                          ? "Forgot Username"
                          : authView === "forgot-password"
                            ? "Forgot Password"
                            : "WorldNewzs Admin"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {resetTokenParam
                        ? "Create a strong new password."
                        : authView === "forgot-username"
                          ? "Recover via your registered email."
                          : authView === "forgot-password"
                            ? "Receive a 15-minute reset link."
                            : "Authorized administrator access only."}
                    </Typography>
                  </Box>
                </Box>
                <Tooltip title={`Switch to ${mode === "dark" ? "Light" : "Dark"} mode`}>
                  <IconButton id="admin-login-theme-toggle" size="small" onClick={() => toggleMode(false)}>
                    {mode === "dark" ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>
              </Box>

              {/* Active Modal View */}
              {resetTokenParam ? (
                <Box component="form" onSubmit={handleResetPassword} sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
                  {resetStatus && <Alert severity={resetStatus.type}>{resetStatus.text}</Alert>}
                  <TextField
                    id="reset-new-password"
                    label="New Password"
                    type={showLoginPwd ? "text" : "password"}
                    size="small"
                    required
                    fullWidth
                    value={resetNewPwd}
                    onChange={(e) => setResetNewPwd(e.target.value)}
                    helperText="Min 10 chars with uppercase, lowercase, number & symbol."
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton size="small" onClick={() => setShowLoginPwd((v) => !v)} aria-label="Toggle password visibility">
                            {showLoginPwd ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <TextField
                    id="reset-confirm-password"
                    label="Confirm New Password"
                    type={showLoginPwd ? "text" : "password"}
                    size="small"
                    required
                    fullWidth
                    value={resetConfirmPwd}
                    onChange={(e) => setResetConfirmPwd(e.target.value)}
                    error={resetConfirmPwd.length > 0 && resetConfirmPwd !== resetNewPwd}
                    helperText={resetConfirmPwd.length > 0 && resetConfirmPwd !== resetNewPwd ? "Passwords do not match." : ""}
                  />
                  <Button id="reset-password-submit" type="submit" variant="contained" fullWidth disabled={resetBusy} sx={{ py: 1.1 }}>
                    {resetBusy ? <CircularProgress size={20} color="inherit" /> : "Set New Password"}
                  </Button>
                </Box>
              ) : authView === "forgot-username" ? (
                <Box component="form" onSubmit={handleForgotUsername} sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
                  <Typography variant="body2" color="text.secondary">
                    Enter your recovery email address (e.g. Gmail) and we will send your admin username reminder.
                  </Typography>
                  {forgotUserStatus && <Alert severity={forgotUserStatus.type}>{forgotUserStatus.text}</Alert>}
                  <TextField
                    id="forgot-username-email"
                    label="Recovery Email"
                    type="email"
                    size="small"
                    required
                    fullWidth
                    value={forgotUserEmail}
                    onChange={(e) => setForgotUserEmail(e.target.value)}
                  />
                  <Button id="forgot-username-submit" type="submit" variant="contained" fullWidth sx={{ py: 1.1 }}>
                    Send Username Reminder
                  </Button>
                  <Button
                    size="small"
                    startIcon={<ArrowBackIcon />}
                    onClick={() => { setForgotUserStatus(null); setAuthView("login"); }}
                  >
                    Back to Sign In
                  </Button>
                </Box>
              ) : authView === "forgot-password" ? (
                <Box component="form" onSubmit={handleForgotPassword} sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
                  <Typography variant="body2" color="text.secondary">
                    Enter your username or recovery email to receive a single-use 15-minute reset link.
                  </Typography>
                  {forgotPwdStatus && <Alert severity={forgotPwdStatus.type}>{forgotPwdStatus.text}</Alert>}
                  <TextField
                    id="forgot-password-identifier"
                    label="Username or Recovery Email"
                    size="small"
                    required
                    fullWidth
                    value={forgotPwdId}
                    onChange={(e) => setForgotPwdId(e.target.value)}
                  />
                  <Button id="forgot-password-submit" type="submit" variant="contained" fullWidth sx={{ py: 1.1 }}>
                    Send Reset Link
                  </Button>
                  <Button
                    size="small"
                    startIcon={<ArrowBackIcon />}
                    onClick={() => { setForgotPwdStatus(null); setAuthView("login"); }}
                  >
                    Back to Sign In
                  </Button>
                </Box>
              ) : (
                <Box component="form" onSubmit={handleLoginSubmit} sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
                  {loginError && <Alert severity="error">{loginError}</Alert>}
                  <TextField
                    id="admin-username-input"
                    label="Username"
                    size="small"
                    fullWidth
                    required
                    autoFocus
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    autoComplete="username"
                  />
                  <TextField
                    id="admin-password-input"
                    label="Password"
                    type={showLoginPwd ? "text" : "password"}
                    size="small"
                    fullWidth
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    autoComplete="current-password"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            id="admin-login-toggle-password"
                            size="small"
                            onClick={() => setShowLoginPwd((v) => !v)}
                            aria-label={showLoginPwd ? "Hide password" : "Show password"}
                          >
                            {showLoginPwd ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button id="admin-login-submit-btn" type="submit" variant="contained" fullWidth disabled={authLoading} sx={{ py: 1.1, mt: 0.5 }}>
                    {authLoading ? <CircularProgress size={20} color="inherit" /> : "Sign In Securely"}
                  </Button>

                  <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.25 }}>
                    <Button
                      id="admin-forgot-username-btn"
                      size="small"
                      onClick={() => { setForgotUserStatus(null); setAuthView("forgot-username"); }}
                    >
                      Forgot Username?
                    </Button>
                    <Button
                      id="admin-forgot-password-btn"
                      size="small"
                      onClick={() => { setForgotPwdStatus(null); setAuthView("forgot-password"); }}
                    >
                      Forgot Password?
                    </Button>
                  </Box>
                </Box>
              )}

              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: "flex", justifyContent: "center" }}>
                <Button
                  id="admin-back-to-site-btn"
                  component={RouterLink}
                  to="/"
                  size="small"
                  color="inherit"
                  startIcon={<ArrowBackIcon fontSize="small" />}
                  sx={{ color: "text.secondary" }}
                >
                  Back to WorldNewzs
                </Button>
              </Box>
            </DialogContent>
          </Dialog>
        ) : (
          /* ---------- AUTHENTICATED ANALYTICS CONSOLE ---------- */
          <>
            {!isMobile ? (
              <Box sx={{ width: SIDEBAR_WIDTH, flexShrink: 0 }}>{sidebarContent}</Box>
            ) : (
              <Drawer open={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)}>
                {sidebarContent}
              </Drawer>
            )}

            <Box sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              {/* Top Bar */}
              <Box
                sx={{
                  px: { xs: 2, md: 3 },
                  py: 1.75,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  bgcolor: "background.paper",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1.5,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                  {isMobile && (
                    <IconButton id="admin-mobile-menu-btn" onClick={() => setMobileDrawerOpen(true)}>
                      <MenuIcon />
                    </IconButton>
                  )}
                  <Box>
                    <Typography component="h1" variant="h5">
                      {NAV_ITEMS.find((i) => i.key === activeModule)?.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Live telemetry & database records only — zero simulated statistics.
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
                  <FormControl size="small" sx={{ minWidth: 105 }}>
                    <InputLabel id="admin-range-label">Range</InputLabel>
                    <Select
                      labelId="admin-range-label"
                      id="admin-range-select"
                      label="Range"
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                    >
                      <MenuItem value={1}>Last 24h</MenuItem>
                      <MenuItem value={7}>Last 7d</MenuItem>
                      <MenuItem value={14}>Last 14d</MenuItem>
                      <MenuItem value={28}>Last 28d</MenuItem>
                      <MenuItem value={30}>Last 30d</MenuItem>
                      <MenuItem value={90}>Last 3m (90d)</MenuItem>
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 115 }}>
                    <InputLabel id="admin-refresh-label">Auto-Refresh</InputLabel>
                    <Select
                      labelId="admin-refresh-label"
                      id="admin-autorefresh-select"
                      label="Auto-Refresh"
                      value={autoRefreshSec}
                      onChange={(e) => setAutoRefreshSec(Number(e.target.value))}
                    >
                      <MenuItem value={0}>Off</MenuItem>
                      <MenuItem value={30}>Every 30s</MenuItem>
                      <MenuItem value={60}>Every 60s</MenuItem>
                    </Select>
                  </FormControl>

                  <Tooltip title="Refresh now">
                    <IconButton id="admin-manual-refresh-btn" onClick={() => loadActiveModule(adminToken)}>
                      <RefreshIcon />
                    </IconButton>
                  </Tooltip>
                  <Button id="admin-export-csv-btn" size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={() => handleExport("csv")}>
                    CSV
                  </Button>
                  <Button id="admin-export-json-btn" size="small" variant="outlined" onClick={() => handleExport("json")}>
                    JSON
                  </Button>
                  <Tooltip title={`Switch to ${mode === "dark" ? "Light" : "Dark"} mode`}>
                    <IconButton id="admin-theme-toggle-btn" onClick={() => toggleMode(false)}>
                      {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>

              {/* Main Module Body */}
              <Box sx={{ p: { xs: 2, md: 3 }, flexGrow: 1, display: "flex", flexDirection: "column", gap: 2.5 }}>
                {loading && <LinearProgress />}
                {error && <Alert severity="error">{error}</Alert>}

                {/* 1. OVERVIEW */}
                {activeModule === "overview" && overviewData && (
                  <>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, 1fr)" }, gap: 2 }}>
                      <AdminKpiCard
                        title={overviewData.ga4?.configured ? "GA4 Active Users" : "API Requests (Live)"}
                        value={overviewData.ga4?.configured ? overviewData.ga4.totalUsers : overviewData.kpis.totalRequests}
                        subtitle={overviewData.ga4?.configured ? `${overviewData.ga4.pageViews} page views` : `Avg latency ${overviewData.kpis.avgLatencyMs} ms`}
                        icon={<TrendingUpIcon />}
                        color="primary"
                      />
                      <AdminKpiCard
                        title={overviewData.gsc?.configured ? "Organic Clicks (GSC)" : "Verified Subscribers"}
                        value={overviewData.gsc?.configured ? overviewData.gsc.totalClicks : overviewData.kpis.verifiedSubscribers}
                        subtitle={overviewData.gsc?.configured ? `${overviewData.gsc.totalImpressions} impressions` : `${overviewData.kpis.totalSubscribers} total subscribers`}
                        icon={<PeopleIcon />}
                        color="secondary"
                      />
                      <AdminKpiCard
                        title="Cached / Enriched Articles"
                        value={`${overviewData.kpis.totalNewsArticles} / ${overviewData.kpis.totalEnriched}`}
                        subtitle={`${overviewData.kpis.seoKeywordsCount} daily SEO keyword sets`}
                        icon={<ArticleIcon />}
                        color="success"
                      />
                      <AdminKpiCard
                        title="API Health & Errors"
                        value={`${overviewData.kpis.healthyProviders}/${overviewData.kpis.activeProviders || 0}`}
                        subtitle={`Error rate: ${overviewData.kpis.errorRate}% (${overviewData.kpis.errorCount} failed)`}
                        icon={<CloudDoneIcon />}
                        color={overviewData.kpis.errorRate > 5 ? "error" : "success"}
                      />
                    </Box>

                    {!overviewData.ga4?.configured && (
                      <IntegrationNotConnectedAlert
                        title="Google Analytics 4"
                        message={overviewData.ga4?.message || "Add GA4 credentials to display visitor sessions."}
                        requiredEnvVars={overviewData.ga4?.requiredEnvVars}
                      />
                    )}

                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.4fr 1fr" }, gap: 2.5 }}>
                      <Card><CardContent>
                        <Typography variant="h6" sx={{ mb: 1.5 }}>Daily Request & Error Trend</Typography>
                        <AdminLineChart
                          data={overviewData.dailySeries}
                          xKey="date"
                          lines={[
                            { key: "requests", label: "Requests", colorIndex: 0 },
                            { key: "errors", label: "4xx/5xx Errors", colorIndex: 4 },
                          ]}
                        />
                      </CardContent></Card>
                      <Card><CardContent>
                        <Typography variant="h6" sx={{ mb: 1.5 }}>Requests by Category</Typography>
                        <AdminBarChart data={overviewData.byCategory} xKey="category" yKey="requests" yLabel="Requests" colorIndex={1} />
                      </CardContent></Card>
                    </Box>
                  </>
                )}

                {/* 2. AUDIENCE ANALYTICS (Google Analytics 4-style Home & Realtime Console) */}
                {activeModule === "audience" && audienceData && (
                  <Ga4AudiencePanel
                    audienceData={audienceData}
                    days={days}
                    onDaysChange={setDays}
                    formatDateTime={formatDateTime}
                  />
                )}

                {/* 3. SEO ANALYTICS (Google Search Console-style Performance Console) */}
                {activeModule === "seo" && seoData && (
                  <GscPerformancePanel
                    seoData={seoData}
                    days={days}
                    onDaysChange={setDays}
                    searchType={gscSearchType}
                    onSearchTypeChange={setGscSearchType}
                    formatDateTime={formatDateTime}
                    onRefreshKeywords={handleRefreshSeoKeywords}
                    refreshingKeywords={refreshingKeywords}
                    onRunLifecycle={handleRunLifecycle}
                    lifecycleBusy={lifecycleBusy}
                    lifecycleNotice={lifecycleNotice}
                  />
                )}

                {/* 4. SOCIAL MEDIA */}
                {activeModule === "social" && (
                  <>
                    <Tabs
                      value={socialTab}
                      onChange={(_, v) => setSocialTab(v)}
                      sx={{ borderBottom: "1px solid", borderColor: "divider" }}
                    >
                      <Tab id="admin-social-tab-overview" label="Overview & Referrers" />
                      <Tab id="admin-social-tab-pages" label="Manage Facebook Pages" />
                      <Tab id="admin-social-tab-instagram" label="Manage Instagram" />
                    </Tabs>

                    {socialTab === 0 && socialData && (
                      <>
                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.2fr 1fr" }, gap: 2.5 }}>
                          <Card><CardContent>
                            <Typography variant="h6" sx={{ mb: 1.5 }}>Referrer Hosts (Live Telemetry)</Typography>
                            <AdminBarChart data={socialData.referrers} xKey="source" yKey="requests" yLabel="Requests" colorIndex={0} />
                          </CardContent></Card>
                          <Card><CardContent>
                            <Typography variant="h6" sx={{ mb: 1.5 }}>Traffic Sources Distribution</Typography>
                            <AdminPieChart data={socialData.referrers.map((r: any) => ({ name: r.source, value: r.requests }))} />
                          </CardContent></Card>
                        </Box>
                        <Card><CardContent>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5, flexWrap: "wrap", gap: 1 }}>
                            <Box>
                              <Typography variant="h6">Connected Facebook Pages</Typography>
                              {socialData.facebookSummary && (
                                <Typography variant="caption" color="text.secondary">
                                  {socialData.facebookSummary.activePages}/{socialData.facebookSummary.totalPages} active · {socialData.facebookSummary.postedToday} posted today · {socialData.facebookSummary.failedToday} failed today
                                </Typography>
                              )}
                            </Box>
                            <Button id="admin-social-manage-pages-btn" size="small" onClick={() => setSocialTab(1)} variant="contained">
                              Manage Pages
                            </Button>
                          </Box>
                          {socialData.facebookPages.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">No Facebook pages configured yet.</Typography>
                          ) : (
                            <TableContainer><Table size="small">
                              <TableHead><TableRow><TableCell>Page Name</TableCell><TableCell>Categories</TableCell><TableCell>Today / Cap</TableCell><TableCell>Token</TableCell><TableCell>Status</TableCell><TableCell>Last Post</TableCell></TableRow></TableHead>
                              <TableBody>
                                {socialData.facebookPages.map((p: any) => (
                                  <TableRow key={p.pageId}>
                                    <TableCell sx={{ fontWeight: 600 }}>
                                      {p.pageName}
                                      {p.lastError && (
                                        <Typography variant="caption" color="error" display="block">
                                          {p.lastError}
                                        </Typography>
                                      )}
                                    </TableCell>
                                    <TableCell>{p.assignedCategories === "*" ? "All" : p.assignedCategories}</TableCell>
                                    <TableCell>{p.postsToday ?? 0}/{p.maxPostsPerDay === 0 ? "∞" : (p.maxPostsPerDay ?? 10)}</TableCell>
                                    <TableCell>
                                      <Chip size="small" variant="outlined" color={p.isLongLivedToken ? "success" : "warning"} label={p.isLongLivedToken ? "Long-lived" : "Verify"} />
                                    </TableCell>
                                    <TableCell><Chip size="small" color={p.isActive ? "success" : "default"} label={p.isActive ? "Active" : "Paused"} /></TableCell>
                                    <TableCell>{formatDateTime(p.lastPostTime)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table></TableContainer>
                          )}
                        </CardContent></Card>

                        <Card><CardContent>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5, flexWrap: "wrap", gap: 1 }}>
                            <Box>
                              <Typography variant="h6">Connected Instagram Accounts</Typography>
                              {socialData.instagramSummary && (
                                <Typography variant="caption" color="text.secondary">
                                  {socialData.instagramSummary.activeAccounts}/{socialData.instagramSummary.totalAccounts} active · {socialData.instagramSummary.postedToday} posted today · {socialData.instagramSummary.failedToday} failed today
                                </Typography>
                              )}
                            </Box>
                            <Button id="admin-social-manage-instagram-btn" size="small" onClick={() => setSocialTab(2)} variant="contained" sx={{ bgcolor: "#E4405F", "&:hover": { bgcolor: "#C13584" } }}>
                              Manage Instagram
                            </Button>
                          </Box>
                          {!socialData.instagramAccounts || socialData.instagramAccounts.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">No Instagram accounts configured yet.</Typography>
                          ) : (
                            <TableContainer><Table size="small">
                              <TableHead><TableRow><TableCell>Account</TableCell><TableCell>Categories</TableCell><TableCell>Today / Cap</TableCell><TableCell>Gap</TableCell><TableCell>Status</TableCell><TableCell>Last Post</TableCell></TableRow></TableHead>
                              <TableBody>
                                {socialData.instagramAccounts.map((a: any) => (
                                  <TableRow key={a.igUserId}>
                                    <TableCell sx={{ fontWeight: 600 }}>
                                      @{a.username || a.name}
                                      {a.lastError && (
                                        <Typography variant="caption" color="error" display="block">
                                          {a.lastError}
                                        </Typography>
                                      )}
                                    </TableCell>
                                    <TableCell>{a.assignedCategories === "*" ? "All" : a.assignedCategories}</TableCell>
                                    <TableCell>{a.postsToday ?? 0}/{a.maxPostsPerDay === 0 ? "∞" : (a.maxPostsPerDay ?? 6)}</TableCell>
                                    <TableCell>{a.minIntervalMinutes}m</TableCell>
                                    <TableCell><Chip size="small" color={a.isActive ? "success" : "default"} label={a.isActive ? "Active" : "Paused"} /></TableCell>
                                    <TableCell>{formatDateTime(a.lastPostTime)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table></TableContainer>
                          )}
                        </CardContent></Card>
                      </>
                    )}

                    {socialTab === 1 && (
                      <FacebookAutomationPanel
                        onUnauthorized={handleUnauthorized}
                        onSettingsChanged={() => adminToken && loadActiveModule(adminToken)}
                      />
                    )}

                    {socialTab === 2 && (
                      <InstagramAutomationPanel
                        onUnauthorized={handleUnauthorized}
                        onSettingsChanged={() => adminToken && loadActiveModule(adminToken)}
                      />
                    )}
                  </>
                )}

                {/* 5. PAGE PERFORMANCE */}
                {activeModule === "pages" && pagesData && (
                  <>
                    <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
                      <FormControl size="small" sx={{ minWidth: 180 }}>
                        <InputLabel id="page-cat-filter-label">Category Filter</InputLabel>
                        <Select labelId="page-cat-filter-label" id="admin-page-category-filter" label="Category Filter" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                          <MenuItem value="all">All Categories</MenuItem>
                          <MenuItem value="discover">Discover</MenuItem>
                          <MenuItem value="politics">Politics</MenuItem>
                          <MenuItem value="local-news">Local News</MenuItem>
                          <MenuItem value="technology">Technology</MenuItem>
                          <MenuItem value="business">Business</MenuItem>
                          <MenuItem value="sports">Sports</MenuItem>
                          <MenuItem value="science-health">Science & Health</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                    <Card><CardContent>
                      <Typography variant="h6" sx={{ mb: 1.5 }}>Top Endpoints by Traffic</Typography>
                      <AdminBarChart data={pagesData.pages.slice(0, 10)} xKey="path" yKey="requests" yLabel="Requests" colorIndex={0} />
                    </CardContent></Card>
                    <Card><CardContent>
                      <TableContainer><Table size="small">
                        <TableHead><TableRow><TableCell>Path</TableCell><TableCell>Category</TableCell><TableCell>Requests</TableCell><TableCell>Errors</TableCell><TableCell>Avg ms</TableCell><TableCell>Max ms</TableCell></TableRow></TableHead>
                        <TableBody>
                          {pagesData.pages.map((p: any) => (
                            <TableRow key={p.path}>
                              <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{p.path}</TableCell>
                              <TableCell>{p.category}</TableCell>
                              <TableCell>{p.requests}</TableCell>
                              <TableCell>{p.errors}</TableCell>
                              <TableCell>{p.avgLatencyMs}</TableCell>
                              <TableCell>{p.maxLatencyMs}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table></TableContainer>
                    </CardContent></Card>
                  </>
                )}

                {/* 6. NEWS API MONITORING */}
                {activeModule === "providers" && providersData && (
                  <>
                    <AutoNewsPanel
                      token={adminToken}
                      onUnauthorized={handleUnauthorized}
                    />
                    <NewsDataIoPanel
                      token={adminToken}
                      configInfo={providersData.worldNewzsDataIo}
                      providerSnapshot={providersData.providers?.find(
                        (p: any) => p.provider === "WorldNewzs Data IO"
                      )}
                      onUnauthorized={handleUnauthorized}
                      onRefreshHealth={() => loadActiveModule(adminToken)}
                    />
                    <Card><CardContent>
                      <Typography variant="h6" sx={{ mb: 1.5 }}>Provider Average Response Time (ms)</Typography>
                      <AdminBarChart data={providersData.providers} xKey="provider" yKey="avgLatencyMs" yLabel="Avg ms" colorIndex={1} />
                    </CardContent></Card>
                    <Card><CardContent>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
                        <Box>
                          <Typography variant="h6">Provider Health & Circuit Breaker</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Auto-cooldown skips suspended APIs with 0 wasted calls — HTTP 429: 1h · 402: 6h · 401/403: 24h · 5xx: 5m.
                          </Typography>
                        </Box>
                        <Button
                          id="admin-providers-reset-all-btn"
                          size="small"
                          variant="outlined"
                          disabled={actionBusy === "reset-all"}
                          onClick={() => handleResetProvider("all")}
                        >
                          {actionBusy === "reset-all" ? "Resetting..." : "Reset All Suspensions"}
                        </Button>
                      </Box>
                      <TableContainer><Table size="small">
                        <TableHead><TableRow><TableCell>Provider</TableCell><TableCell>Status</TableCell><TableCell>Calls</TableCell><TableCell>Success</TableCell><TableCell>Errors</TableCell><TableCell>Avg ms</TableCell><TableCell>Last Status</TableCell><TableCell>Suspended Until</TableCell><TableCell align="right">Action</TableCell></TableRow></TableHead>
                        <TableBody>
                          {providersData.providers.map((p: any) => (
                            <TableRow key={p.provider}>
                              <TableCell sx={{ fontWeight: 700 }}>{p.provider}</TableCell>
                              <TableCell>
                                <Chip
                                  size="small"
                                  label={p.status}
                                  color={p.status === "Healthy" ? "success" : p.status === "Suspended" ? "error" : p.status === "Degraded" || p.status === "Not Configured" ? "warning" : "default"}
                                />
                              </TableCell>
                              <TableCell>{p.totalCalls}</TableCell>
                              <TableCell>{p.successCount}</TableCell>
                              <TableCell>{p.errorCount}</TableCell>
                              <TableCell>{p.avgLatencyMs}</TableCell>
                              <TableCell>{p.lastStatusCode ?? "—"}</TableCell>
                              <TableCell sx={{ whiteSpace: "nowrap" }}>
                                {p.suspendedUntilUtc ? formatDateTime(p.suspendedUntilUtc) : "—"}
                              </TableCell>
                              <TableCell align="right">
                                {p.status === "Suspended" ? (
                                  <Button
                                    id={`admin-reset-provider-${String(p.provider).toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
                                    size="small"
                                    variant="text"
                                    disabled={actionBusy === `reset-${p.provider}`}
                                    onClick={() => handleResetProvider(p.provider)}
                                  >
                                    {actionBusy === `reset-${p.provider}` ? "..." : "Reset"}
                                  </Button>
                                ) : "—"}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table></TableContainer>
                    </CardContent></Card>
                  </>
                )}

                {/* 7. CONTENT QUALITY */}
                {activeModule === "quality" && qualityData && (
                  <>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(4, 1fr)" }, gap: 2 }}>
                      <AdminKpiCard title="Duplicate Titles" value={qualityData.duplicateTitleGroups} icon={<FactCheckIcon />} color={qualityData.duplicateTitleGroups > 0 ? "warning" : "success"} />
                      <AdminKpiCard title="Missing Images" value={qualityData.missingImages} icon={<WarningAmberIcon />} color={qualityData.missingImages > 0 ? "warning" : "success"} />
                      <AdminKpiCard title="Thin Enriched (<300w)" value={qualityData.thinEnrichedArticles} icon={<ArticleIcon />} color={qualityData.thinEnrichedArticles > 0 ? "warning" : "success"} />
                      <AdminKpiCard title="Suspected Miscategorized" value={qualityData.suspectedMiscategorized.length} icon={<ErrorOutlineIcon />} color={qualityData.suspectedMiscategorized.length > 0 ? "error" : "success"} />
                    </Box>
                    <Card><CardContent>
                      <Typography variant="h6" sx={{ mb: 1.5 }}>Articles by Category (Sampled {qualityData.sampledNewsCount})</Typography>
                      <AdminBarChart data={qualityData.categoryCounts} xKey="category" yKey="count" yLabel="Articles" colorIndex={0} />
                    </CardContent></Card>
                    {qualityData.suspectedMiscategorized.length > 0 && (
                      <Card><CardContent>
                        <Typography variant="h6" sx={{ mb: 1.5 }}>Suspected Miscategorized Articles</Typography>
                        <TableContainer><Table size="small">
                          <TableHead><TableRow><TableCell>Category</TableCell><TableCell>Title</TableCell><TableCell>Reason</TableCell></TableRow></TableHead>
                          <TableBody>
                            {qualityData.suspectedMiscategorized.map((a: any, i: number) => (
                              <TableRow key={i}>
                                <TableCell><Chip size="small" color="error" label={a.category} /></TableCell>
                                <TableCell>{a.title}</TableCell>
                                <TableCell>{a.reason}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table></TableContainer>
                      </CardContent></Card>
                    )}
                  </>
                )}

                {/* 8. TECHNICAL HEALTH */}
                {activeModule === "technical" && techData && (
                  <>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(4, 1fr)" }, gap: 2 }}>
                      <AdminKpiCard title="Failed Requests (4xx/5xx)" value={techData.totalFailed} icon={<ErrorOutlineIcon />} color={techData.totalFailed > 0 ? "error" : "success"} />
                      <AdminKpiCard title="Slow Requests (≥1s)" value={techData.totalSlow} icon={<SpeedIcon />} color={techData.totalSlow > 0 ? "warning" : "success"} />
                      <AdminKpiCard title="Process Memory" value={`${techData.workingSetMb} MB`} icon={<BuildIcon />} color="primary" />
                      <AdminKpiCard title="DB Storage Used" value={storageInfo?.formattedSize || "—"} subtitle={storageInfo?.dbProvider || ""} icon={<StorageIcon />} color="secondary" />
                    </Box>
                    <Card><CardContent>
                      <Typography variant="h6" sx={{ mb: 1.5 }}>Recent Failed Requests (4xx/5xx)</Typography>
                      {techData.failedRequests.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">No failed requests recorded since server startup.</Typography>
                      ) : (
                        <TableContainer><Table size="small">
                          <TableHead><TableRow><TableCell>Time</TableCell><TableCell>Method</TableCell><TableCell>Path</TableCell><TableCell>Status</TableCell><TableCell>ms</TableCell></TableRow></TableHead>
                          <TableBody>
                            {techData.failedRequests.map((r: any, idx: number) => (
                              <TableRow key={idx}>
                                <TableCell>{formatDateTime(r.timestampUtc)}</TableCell>
                                <TableCell>{r.method}</TableCell>
                                <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{r.path}</TableCell>
                                <TableCell><Chip size="small" color="error" label={r.statusCode} /></TableCell>
                                <TableCell>{r.durationMs}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table></TableContainer>
                      )}
                    </CardContent></Card>
                  </>
                )}

                {/* 9. ADMIN MANAGEMENT */}
                {activeModule === "management" && (
                  <>
                    <Tabs value={mgmtTab} onChange={(_, v) => setMgmtTab(v)} variant="scrollable" scrollButtons="auto">
                      <Tab icon={<AdminPanelSettingsIcon />} iconPosition="start" label="Account & Security" />
                      <Tab icon={<EmailIcon />} iconPosition="start" label="Subscribers" />
                      <Tab icon={<PollIcon />} iconPosition="start" label="Polls History" />
                      <Tab icon={<QuizIcon />} iconPosition="start" label="Quiz History" />
                      <Tab icon={<BuildIcon />} iconPosition="start" label="Config & Diagnostics" />
                    </Tabs>

                    {mgmtTab === 0 && (
                      <AdminAccountPanel
                        token={adminToken}
                        profile={profile}
                        onTokenRefreshed={(newTok) => { localStorage.setItem("adminToken", newTok); setAdminToken(newTok); }}
                        onProfileChanged={(overrideToken) => loadProfile(overrideToken || adminToken)}
                      />
                    )}

                    {(mgmtTab === 1 || mgmtTab === 2 || mgmtTab === 3) && (
                      <Card><CardContent>
                        <TextField
                          id="admin-table-search"
                          size="small"
                          placeholder="Filter records..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          sx={{ mb: 2, width: { xs: "100%", sm: 320 } }}
                        />
                        <Box sx={{ height: 480, width: "100%" }}>
                          {mgmtTab === 1 && <DataGrid rows={filteredSubscribers} columns={subscriberColumns} pageSizeOptions={[10, 25, 50]} />}
                          {mgmtTab === 2 && <DataGrid rows={filteredPolls} columns={pollColumns} pageSizeOptions={[10, 25, 50]} />}
                          {mgmtTab === 3 && <DataGrid rows={filteredQuizzes} columns={quizColumns} pageSizeOptions={[10, 25, 50]} />}
                        </Box>
                      </CardContent></Card>
                    )}

                    {mgmtTab === 4 && (
                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.2fr 1fr" }, gap: 2.5 }}>
                        <Card><CardContent>
                          <Typography variant="h6" sx={{ mb: 1 }}>Environment Configuration Status</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
                            Presence flags only — secret values are never transmitted or displayed.
                          </Typography>
                          <TableContainer><Table size="small">
                            <TableHead><TableRow><TableCell>Setting</TableCell><TableCell>Group</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
                            <TableBody>
                              {(settingsStatus?.items || []).map((item: any) => (
                                <TableRow key={item.key}>
                                  <TableCell sx={{ fontWeight: 600 }}>{item.label} <Typography variant="caption" color="text.secondary">({item.key})</Typography></TableCell>
                                  <TableCell>{item.group}</TableCell>
                                  <TableCell><Chip size="small" color={item.configured ? "success" : "warning"} label={item.configured ? "Configured" : "Missing"} /></TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table></TableContainer>
                        </CardContent></Card>

                        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                          <Card><CardContent>
                            <Typography variant="h6" sx={{ mb: 1 }}>Test Email Delivery</Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
                              Active transport: <strong>{settingsStatus?.activeEmailTransport || "Not Configured"}</strong>
                            </Typography>
                            {smtpTestResult && <Alert severity={smtpTestResult.success ? "success" : "error"} sx={{ mb: 1.5 }}>{smtpTestResult.message}</Alert>}
                            <Box component="form" onSubmit={handleTestSmtp} sx={{ display: "flex", gap: 1 }}>
                              <TextField
                                id="admin-smtp-test-email"
                                size="small"
                                type="email"
                                required
                                fullWidth
                                placeholder={profile?.recoveryEmail || "admin@example.com"}
                                value={smtpTestEmail}
                                onChange={(e) => setSmtpTestEmail(e.target.value)}
                              />
                              <Button id="admin-smtp-test-btn" type="submit" variant="contained" disabled={smtpTestLoading}>
                                {smtpTestLoading ? "..." : "Send"}
                              </Button>
                            </Box>
                          </CardContent></Card>

                          <Card><CardContent>
                            <Typography variant="h6" sx={{ mb: 1.5 }}>Feed Operations</Typography>
                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
                              <Button id="admin-refresh-feeds-btn" variant="contained" disabled={Boolean(actionBusy)} onClick={() => handleRunAdminAction("refresh")}>
                                {actionBusy === "refresh" ? "Refreshing..." : "Refresh All Feeds"}
                              </Button>
                              <Button id="admin-pre-enrich-btn" variant="outlined" disabled={Boolean(actionBusy)} onClick={() => handleRunAdminAction("enrich")}>
                                {actionBusy === "enrich" ? "Enriching..." : "Run Pre-Enrichment"}
                              </Button>
                            </Box>
                          </CardContent></Card>
                        </Box>
                      </Box>
                    )}
                  </>
                )}
              </Box>
            </Box>
          </>
        )}

        {/* Delete Confirm Dialog */}
        <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogContent>
            <Typography variant="body2">Are you sure you want to permanently delete this record?</Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button id="admin-confirm-delete-btn" color="error" variant="contained" disabled={deleting} onClick={handleConfirmDelete}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </ThemeProvider>
  );
};

export default AdminDashboard;
