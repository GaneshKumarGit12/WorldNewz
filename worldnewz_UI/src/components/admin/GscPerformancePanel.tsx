import React, { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  FormControl,
  IconButton,
  InputAdornment,
  LinearProgress,
  Menu,
  MenuItem,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import DownloadIcon from "@mui/icons-material/Download";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import SearchIcon from "@mui/icons-material/Search";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingFlatIcon from "@mui/icons-material/TrendingFlat";
import InsightsIcon from "@mui/icons-material/Insights";
import TipsAndUpdatesIcon from "@mui/icons-material/TipsAndUpdates";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ArticleIcon from "@mui/icons-material/Article";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IntegrationNotConnectedAlert } from "./AdminCharts";

interface GscDailyRow {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number | null;
}

interface GscBreakdownRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface GscReport {
  configured?: boolean;
  message?: string;
  requiredEnvVars?: string[];
  error?: string;
  errorCode?: number;
  hint?: string;
  searchType?: string;
  startDate?: string;
  endDate?: string;
  dataThroughDate?: string | null;
  lagDays?: number;
  days?: number;
  fetchedAtUtc?: string;
  totalClicks?: number;
  totalImpressions?: number;
  avgCtr?: number;
  avgPosition?: number;
  insights?: {
    activeDays: number;
    totalDays: number;
    consistencyScore: number;
    bestStreakDays: number;
    firstHalfImpressions: number;
    secondHalfImpressions: number;
    momentumPct: number | null;
    peakImpressionsDate: string | null;
    peakImpressions: number;
    peakClicksDate: string | null;
    peakClicks: number;
    bestPositionDate: string | null;
    bestPosition: number | null;
    topOpportunity?: {
      query: string;
      impressions: number;
      clicks: number;
      ctr: number;
      position: number;
    } | null;
  };
  daily?: GscDailyRow[];
  queries?: GscBreakdownRow[];
  pages?: GscBreakdownRow[];
  countries?: GscBreakdownRow[];
  devices?: GscBreakdownRow[];
  searchAppearance?: GscBreakdownRow[];
}

interface KeywordCoverageRow {
  category: string;
  entries: number;
  lastUpdated: string;
  isFreshToday: boolean;
  isEvergreen?: boolean;
  status?: "Fresh Today" | "Evergreen" | "Stale";
}

interface ArticleLifecycleSummary {
  policy?: {
    compactDays: number;
    retentionDays: number;
    evergreenMinViews: number;
    deleteGraceDaysAfterExpire: number;
  };
  counts?: {
    total: number;
    hot: number;
    warm: number;
    evergreen: number;
    expired: number;
    compacted: number;
    withFullContent: number;
    pendingSlugBackfill: number;
  };
}

interface SeoDataPayload {
  gsc?: GscReport;
  keywordsCoverage?: KeywordCoverageRow[];
  lifecycle?: ArticleLifecycleSummary;
  metadataAudit?: {
    enrichedTotal: number;
    missingSummary: number;
    missingImage: number;
    sitemapEndpoints?: Array<{ name: string; url: string; status: string }>;
  };
}

interface Props {
  seoData: SeoDataPayload;
  days: number;
  onDaysChange: (days: number) => void;
  searchType: string;
  onSearchTypeChange: (searchType: string) => void;
  formatDateTime: (s?: string) => string;
  onRefreshKeywords?: () => void;
  refreshingKeywords?: boolean;
  onRunLifecycle?: (dryRun: boolean) => void;
  lifecycleBusy?: boolean;
  lifecycleNotice?: string | null;
}

const METRIC_COLORS = {
  clicks: "#2563EB", // Blue (matches GSC)
  impressions: "#7C3AED", // Purple (matches GSC)
  ctr: "#0D9488", // Teal
  position: "#D97706", // Amber
  trend: "#06B6D4", // Cyan dashed rolling avg
};

const COUNTRY_NAMES: Record<string, string> = {
  ind: "India",
  usa: "United States",
  gbr: "United Kingdom",
  can: "Canada",
  aus: "Australia",
  pak: "Pakistan",
  bgd: "Bangladesh",
  npl: "Nepal",
  lka: "Sri Lanka",
  are: "United Arab Emirates",
  sgp: "Singapore",
  deu: "Germany",
  fra: "France",
  ita: "Italy",
  esp: "Spain",
  nld: "Netherlands",
  jpn: "Japan",
  kor: "South Korea",
  idn: "Indonesia",
  mys: "Malaysia",
  phl: "Philippines",
  sau: "Saudi Arabia",
  zaf: "South Africa",
  nga: "Nigeria",
  bra: "Brazil",
  mex: "Mexico",
  rus: "Russia",
  tur: "Turkey",
  irl: "Ireland",
  nzl: "New Zealand",
  che: "Switzerland",
  swe: "Sweden",
  nor: "Norway",
  qat: "Qatar",
  kwt: "Kuwait",
  omn: "Oman",
};

const formatCompact = (n?: number) => {
  const val = Number(n || 0);
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 10_000) return `${(val / 1_000).toFixed(1)}K`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(2)}K`;
  return val.toLocaleString();
};

const formatShortDate = (iso?: string | null) => {
  if (!iso) return "—";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const y = parts[0].slice(2);
  return `${m}/${d}/${y}`;
};

const formatFullDate = (iso?: string | null) => {
  if (!iso) return "—";
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
};

const formatDevice = (raw: string) =>
  raw ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() : "Unknown";

const formatAppearance = (raw: string) =>
  raw
    ? raw
        .toLowerCase()
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : raw;

const GSC_RESOURCE_ID = "sc-domain:worldnewzs.in";

const buildGscReportUrl = (opts?: { days?: number; searchType?: string; query?: string; page?: string }) => {
  const base = "https://search.google.com/search-console/performance/search-analytics";
  const params = new URLSearchParams();
  params.set("resource_id", GSC_RESOURCE_ID);
  if (opts?.days) {
    params.set("num_of_days", String(opts.days === 1 ? 1 : opts.days <= 7 ? 7 : opts.days <= 28 ? 28 : 90));
  }
  if (opts?.searchType && opts.searchType !== "web") {
    params.set("search_type", opts.searchType.toUpperCase());
  }
  if (opts?.query) {
    params.set("query", `*${opts.query}`);
  }
  if (opts?.page) {
    params.set("page", `*${opts.page}`);
  }
  return `${base}?${params.toString()}`;
};

const escapeCsvCell = (value: string | number | null | undefined) => {
  let s = String(value ?? "");
  // Prevent CSV formula injection when opening in Excel / Google Sheets
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const triggerDownload = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const shortPagePath = (url: string) => {
  try {
    const parsed = new URL(url);
    return parsed.pathname + parsed.search;
  } catch {
    return url;
  }
};

type BreakdownTab = "queries" | "pages" | "countries" | "devices" | "appearance" | "days";
type SortKey = "key" | "clicks" | "impressions" | "ctr" | "position";

export const GscPerformancePanel: React.FC<Props> = ({
  seoData,
  days,
  onDaysChange,
  searchType,
  onSearchTypeChange,
  formatDateTime,
  onRefreshKeywords,
  refreshingKeywords = false,
  onRunLifecycle,
  lifecycleBusy = false,
  lifecycleNotice = null,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const gsc = seoData.gsc || {};

  // Active series toggles (default Clicks + Impressions like Google Search Console)
  const [visibleMetrics, setVisibleMetrics] = useState({
    clicks: true,
    impressions: true,
    ctr: false,
    position: false,
  });
  const [granularity, setGranularity] = useState<"daily" | "weekly">("daily");
  const [showTrendLine, setShowTrendLine] = useState(false);
  const [exportAnchorEl, setExportAnchorEl] = useState<null | HTMLElement>(null);

  // Breakdown table controls
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>("queries");
  const [breakdownSearch, setBreakdownSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("clicks");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Keyword coverage filters
  const [kwFilter, setKwFilter] = useState<"all" | "fresh" | "evergreen" | "stale">("all");
  const [kwSearch, setKwSearch] = useState("");

  const toggleMetric = (key: keyof typeof visibleMetrics) => {
    setVisibleMetrics((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Prevent turning off all 4 series
      if (!next.clicks && !next.impressions && !next.ctr && !next.position) return prev;
      return next;
    });
  };

  // Aggregate daily -> weekly when requested, and add 7-day rolling impressions average
  const chartData = useMemo(() => {
    const daily = gsc.daily || [];
    if (daily.length === 0) return [];

    let series: Array<{
      date: string;
      label: string;
      clicks: number;
      impressions: number;
      ctr: number;
      position: number | null;
      impAvg7?: number;
    }> = [];

    if (granularity === "weekly" && daily.length > 7) {
      const buckets: GscDailyRow[][] = [];
      for (let i = 0; i < daily.length; i += 7) {
        buckets.push(daily.slice(i, i + 7));
      }
      series = buckets.map((bucket) => {
        const clicks = bucket.reduce((s, r) => s + r.clicks, 0);
        const impressions = bucket.reduce((s, r) => s + r.impressions, 0);
        const weightedPos = bucket.reduce((s, r) => (r.position && r.impressions > 0 ? s + r.position * r.impressions : s), 0);
        const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
        const pos = impressions > 0 ? Number((weightedPos / impressions).toFixed(1)) : null;
        return {
          date: bucket[0].date,
          label: `${formatShortDate(bucket[0].date)}`,
          clicks,
          impressions,
          ctr,
          position: pos,
        };
      });
    } else {
      series = daily.map((r) => ({
        date: r.date,
        label: formatShortDate(r.date),
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      }));
    }

    // 7-point (or 3-week) moving average for visibility consistency
    const win = granularity === "weekly" ? 3 : 7;
    return series.map((row, idx) => {
      const start = Math.max(0, idx - win + 1);
      const slice = series.slice(start, idx + 1);
      const avg = slice.reduce((s, x) => s + x.impressions, 0) / slice.length;
      return { ...row, impAvg7: Number(avg.toFixed(1)) };
    });
  }, [gsc.daily, granularity]);

  // Active breakdown rows
  const breakdownRows = useMemo(() => {
    let raw: GscBreakdownRow[] = [];
    switch (breakdownTab) {
      case "queries":
        raw = gsc.queries || [];
        break;
      case "pages":
        raw = gsc.pages || [];
        break;
      case "countries":
        raw = gsc.countries || [];
        break;
      case "devices":
        raw = gsc.devices || [];
        break;
      case "appearance":
        raw = gsc.searchAppearance || [];
        break;
      case "days":
        raw = (gsc.daily || [])
          .filter((d) => d.impressions > 0 || d.clicks > 0)
          .map((d) => ({
            key: d.date,
            clicks: d.clicks,
            impressions: d.impressions,
            ctr: d.ctr,
            position: d.position ?? 0,
          }));
        break;
    }

    const q = breakdownSearch.trim().toLowerCase();
    const filtered = q
      ? raw.filter((r) => {
          const display =
            breakdownTab === "countries"
              ? `${r.key} ${COUNTRY_NAMES[r.key.toLowerCase()] || ""}`
              : r.key;
          return display.toLowerCase().includes(q);
        })
      : raw;

    return [...filtered].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortBy === "key") return a.key.localeCompare(b.key) * dir;
      return (Number(a[sortBy] || 0) - Number(b[sortBy] || 0)) * dir;
    });
  }, [breakdownTab, gsc, breakdownSearch, sortBy, sortDir]);

  const maxBreakdownImpressions = useMemo(
    () => Math.max(1, ...breakdownRows.map((r) => r.impressions || 0)),
    [breakdownRows]
  );

  const handleSort = (col: SortKey) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(col);
      setSortDir(col === "key" || col === "position" ? "asc" : "desc");
    }
  };

  const handleExportGsc = (mode: "tab-csv" | "daily-csv" | "full-json") => {
    setExportAnchorEl(null);
    const stamp = `${days}d-${searchType}`;

    if (mode === "full-json") {
      triggerDownload(
        JSON.stringify(gsc, null, 2),
        `worldnewzs-gsc-report-${stamp}.json`,
        "application/json;charset=utf-8"
      );
      return;
    }

    if (mode === "daily-csv") {
      const header = "Date,Clicks,Impressions,CTR (%),Average Position";
      const lines = (gsc.daily || []).map((r) =>
        [r.date, r.clicks, r.impressions, r.ctr, r.position ?? ""].map(escapeCsvCell).join(",")
      );
      triggerDownload([header, ...lines].join("\r\n"), `worldnewzs-gsc-daily-${stamp}.csv`, "text/csv;charset=utf-8");
      return;
    }

    const colHeader =
      breakdownTab === "queries"
        ? "Query"
        : breakdownTab === "pages"
          ? "Page URL"
          : breakdownTab === "countries"
            ? "Country"
            : breakdownTab === "devices"
              ? "Device"
              : breakdownTab === "appearance"
                ? "Search Appearance"
                : "Date";
    const header = `${colHeader},Clicks,Impressions,CTR (%),Position`;
    const lines = breakdownRows.map((r) => {
      const label = breakdownTab === "countries" ? COUNTRY_NAMES[r.key.toLowerCase()] || r.key.toUpperCase() : r.key;
      return [label, r.clicks, r.impressions, r.ctr, r.position > 0 ? r.position : ""].map(escapeCsvCell).join(",");
    });
    triggerDownload(
      [header, ...lines].join("\r\n"),
      `worldnewzs-gsc-${breakdownTab}-${stamp}.csv`,
      "text/csv;charset=utf-8"
    );
  };

  // Keyword coverage summary (health % counts dynamic daily categories; static legal/about pages are Evergreen)
  const kwAll = seoData.keywordsCoverage || [];
  const kwEvergreenCount = kwAll.filter((k) => k.isEvergreen || k.status === "Evergreen").length;
  const kwDynamicAll = kwAll.filter((k) => !(k.isEvergreen || k.status === "Evergreen"));
  const kwFreshCount = kwDynamicAll.filter((k) => k.isFreshToday).length;
  const kwStaleCount = kwDynamicAll.length - kwFreshCount;
  const kwFreshPct = kwDynamicAll.length > 0 ? Math.round((kwFreshCount / kwDynamicAll.length) * 100) : 100;
  const kwFiltered = kwAll.filter((k) => {
    const isEg = Boolean(k.isEvergreen || k.status === "Evergreen");
    if (kwFilter === "evergreen" && !isEg) return false;
    if (kwFilter === "fresh" && (isEg || !k.isFreshToday)) return false;
    if (kwFilter === "stale" && (isEg || k.isFreshToday)) return false;
    if (kwSearch.trim() && !k.category.toLowerCase().includes(kwSearch.trim().toLowerCase())) return false;
    return true;
  });

  const insights = gsc.insights;
  const momentumPct = insights?.momentumPct;

  const gridStroke = isDark ? "rgba(148,163,184,0.16)" : "rgba(15,23,42,0.10)";
  const axisColor = isDark ? "#94A3B8" : "#64748B";

  const metricCards: Array<{
    key: keyof typeof visibleMetrics;
    label: string;
    value: string;
    color: string;
    tip: string;
  }> = [
    {
      key: "clicks",
      label: "Total clicks",
      value: formatCompact(gsc.totalClicks),
      color: METRIC_COLORS.clicks,
      tip: "Number of times users clicked a link to worldnewzs.in from Google Search.",
    },
    {
      key: "impressions",
      label: "Total impressions",
      value: formatCompact(gsc.totalImpressions),
      color: METRIC_COLORS.impressions,
      tip: "Number of times your pages appeared in Google Search results.",
    },
    {
      key: "ctr",
      label: "Average CTR",
      value: `${Number(gsc.avgCtr || 0).toFixed(1)}%`,
      color: METRIC_COLORS.ctr,
      tip: "Click-through rate: percentage of impressions that turned into clicks.",
    },
    {
      key: "position",
      label: "Average position",
      value: Number(gsc.avgPosition || 0) > 0 ? Number(gsc.avgPosition).toFixed(1) : "—",
      color: METRIC_COLORS.position,
      tip: "Average search ranking (lower is better — #1 is the top result on Google).",
    },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      {/* Not Configured Alert */}
      {gsc.configured === false && (
        <IntegrationNotConnectedAlert
          title="Google Search Console"
          message={gsc.message || "Connect Google Search Console credentials to see live search performance."}
          requiredEnvVars={gsc.requiredEnvVars}
        />
      )}

      {/* API Error Alert with actionable fix */}
      {gsc.configured && gsc.error && (
        <Alert severity="error" variant="outlined" sx={{ borderRadius: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.25 }}>
            Could not load Google Search Console data ({gsc.errorCode ? `HTTP ${gsc.errorCode}` : "Error"})
          </Typography>
          <Typography variant="body2" sx={{ mb: gsc.hint ? 0.5 : 0 }}>
            {gsc.error}
          </Typography>
          {gsc.hint && (
            <Typography variant="caption" color="text.secondary">
              <strong>How to fix:</strong> {gsc.hint}
            </Typography>
          )}
        </Alert>
      )}

      {/* ============ MAIN GSC-STYLE PERFORMANCE CARD ============ */}
      <Card
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2.5,
          overflow: "hidden",
        }}
      >
        {/* Top Filter Controls Toolbar */}
        <Box
          sx={{
            px: { xs: 2, md: 3 },
            py: 2,
            borderBottom: "1px solid",
            borderColor: "divider",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.25 }}>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={[1, 7, 28, 90].includes(days) ? days : 28}
              onChange={(_, val) => {
                if (val !== null) onDaysChange(val);
              }}
              aria-label="Search Console date range"
              sx={{
                "& .MuiToggleButton-root": {
                  px: { xs: 1.25, sm: 1.75 },
                  py: 0.5,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.8rem",
                },
                "& .Mui-selected": {
                  bgcolor: isDark ? "rgba(37,99,235,0.28) !important" : "rgba(37,99,235,0.12) !important",
                  color: isDark ? "#93C5FD !important" : "#1D4ED8 !important",
                  borderColor: "primary.main",
                },
              }}
            >
              <ToggleButton id="gsc-range-24h" value={1}>24 hours</ToggleButton>
              <ToggleButton id="gsc-range-7d" value={7}>7 days</ToggleButton>
              <ToggleButton id="gsc-range-28d" value={28}>28 days</ToggleButton>
              <ToggleButton id="gsc-range-90d" value={90}>3 months</ToggleButton>
            </ToggleButtonGroup>

            <FormControl size="small" sx={{ minWidth: 145 }}>
              <Select
                id="gsc-search-type-select"
                value={searchType}
                onChange={(e) => onSearchTypeChange(String(e.target.value))}
                sx={{ fontSize: "0.82rem", fontWeight: 600 }}
              >
                <MenuItem value="web">Search: Web</MenuItem>
                <MenuItem value="news">Search: News</MenuItem>
                <MenuItem value="image">Search: Image</MenuItem>
                <MenuItem value="discover">Search: Discover</MenuItem>
              </Select>
            </FormControl>

            <ToggleButtonGroup
              size="small"
              exclusive
              value={granularity}
              onChange={(_, val) => {
                if (val) setGranularity(val);
              }}
              sx={{
                "& .MuiToggleButton-root": { px: 1.25, py: 0.5, textTransform: "none", fontSize: "0.78rem", fontWeight: 600 },
              }}
            >
              <ToggleButton id="gsc-granularity-daily" value="daily">Daily</ToggleButton>
              <ToggleButton id="gsc-granularity-weekly" value="weekly">Weekly</ToggleButton>
            </ToggleButtonGroup>

            <Chip
              id="gsc-trend-toggle-chip"
              size="small"
              icon={<InsightsIcon fontSize="small" />}
              label="7d Trend"
              variant={showTrendLine ? "filled" : "outlined"}
              color={showTrendLine ? "info" : "default"}
              onClick={() => setShowTrendLine((v) => !v)}
              sx={{ fontWeight: 600 }}
            />
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            {gsc.startDate && gsc.endDate && !gsc.error && (
              <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
                {formatFullDate(gsc.startDate)} – {formatFullDate(gsc.endDate)}
              </Typography>
            )}
            <Button
              id="gsc-export-menu-btn"
              size="small"
              variant="outlined"
              startIcon={<DownloadIcon fontSize="small" />}
              disabled={!gsc.configured || Boolean(gsc.error) || (gsc.daily || []).length === 0}
              onClick={(e) => setExportAnchorEl(e.currentTarget)}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              Export GSC
            </Button>
            <Menu
              anchorEl={exportAnchorEl}
              open={Boolean(exportAnchorEl)}
              onClose={() => setExportAnchorEl(null)}
            >
              <MenuItem id="gsc-export-tab-csv" onClick={() => handleExportGsc("tab-csv")}>
                Export current tab ({breakdownTab.toUpperCase()}) CSV
              </MenuItem>
              <MenuItem id="gsc-export-daily-csv" onClick={() => handleExportGsc("daily-csv")}>
                Export daily trend CSV
              </MenuItem>
              <MenuItem id="gsc-export-full-json" onClick={() => handleExportGsc("full-json")}>
                Export full GSC report JSON
              </MenuItem>
            </Menu>
            <Button
              id="gsc-open-report-btn"
              size="small"
              variant="text"
              endIcon={<OpenInNewIcon fontSize="small" />}
              href={buildGscReportUrl({ days, searchType })}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              Open Report
            </Button>
          </Box>
        </Box>

        {/* 4 Toggleable GSC-Style Metric Scorecards */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" },
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          {metricCards.map((card, idx) => {
            const active = visibleMetrics[card.key];
            return (
              <Box
                key={card.key}
                id={`gsc-metric-card-${card.key}`}
                onClick={() => toggleMetric(card.key)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleMetric(card.key);
                  }
                }}
                sx={{
                  p: { xs: 1.75, md: 2.25 },
                  cursor: "pointer",
                  userSelect: "none",
                  transition: "all 0.18s ease",
                  position: "relative",
                  borderRight: {
                    xs: idx % 2 === 0 ? "1px solid" : "none",
                    md: idx < 3 ? "1px solid" : "none",
                  },
                  borderBottom: { xs: idx < 2 ? "1px solid" : "none", md: "none" },
                  borderColor: "divider",
                  bgcolor: active ? card.color : "transparent",
                  color: active ? "#FFFFFF" : "text.primary",
                  "&:hover": {
                    bgcolor: active
                      ? card.color
                      : isDark
                        ? "rgba(255,255,255,0.04)"
                        : "rgba(15,23,42,0.03)",
                  },
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <Checkbox
                      size="small"
                      checked={active}
                      tabIndex={-1}
                      sx={{
                        p: 0,
                        mr: 0.25,
                        color: active ? "rgba(255,255,255,0.85)" : card.color,
                        "&.Mui-checked": { color: "#FFFFFF" },
                      }}
                    />
                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.78rem", opacity: active ? 0.95 : 0.85 }}>
                      {card.label}
                    </Typography>
                  </Box>
                  <Tooltip title={card.tip} arrow>
                    <HelpOutlineIcon sx={{ fontSize: 15, opacity: active ? 0.85 : 0.55 }} />
                  </Tooltip>
                </Box>
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 800,
                    letterSpacing: "-0.02em",
                    pl: 2.75,
                    fontSize: { xs: "1.5rem", sm: "1.9rem" },
                  }}
                >
                  {gsc.configured && !gsc.error ? card.value : "—"}
                </Typography>
              </Box>
            );
          })}
        </Box>

        {/* Multi-Axis Interactive Line Chart */}
        <CardContent sx={{ px: { xs: 1, sm: 2.5 }, pt: 2.5, pb: 2 }}>
          {chartData.length === 0 || gsc.error ? (
            <Box
              sx={{
                height: 290,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                borderRadius: 2,
                border: "1px dashed",
                borderColor: "divider",
                px: 2,
                textAlign: "center",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {gsc.error
                  ? "Fix the Search Console error above to display your real performance graph."
                  : "No search impressions recorded for this period yet. Try switching to 28 days or 3 months."}
              </Typography>
            </Box>
          ) : (
            <Box sx={{ width: "100%", height: { xs: 280, sm: 330 } }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 28, right: 24, left: 16, bottom: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: gridStroke }}
                    minTickGap={28}
                  />
                  {visibleMetrics.clicks && (
                    <YAxis
                      yAxisId="clicks"
                      orientation="left"
                      allowDecimals={false}
                      tick={{ fill: METRIC_COLORS.clicks, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={46}
                      label={{
                        value: "Clicks",
                        position: "top",
                        offset: 10,
                        fill: METRIC_COLORS.clicks,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  )}
                  {(visibleMetrics.impressions || showTrendLine) && (
                    <YAxis
                      yAxisId="impressions"
                      orientation="right"
                      allowDecimals={false}
                      tick={{ fill: METRIC_COLORS.impressions, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={54}
                      label={{
                        value: "Impressions",
                        position: "top",
                        offset: 10,
                        fill: METRIC_COLORS.impressions,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  )}
                  {visibleMetrics.ctr && (
                    <YAxis yAxisId="ctr" orientation="left" hide domain={[0, "auto"]} />
                  )}
                  {visibleMetrics.position && (
                    <YAxis yAxisId="position" orientation="right" hide reversed domain={[1, "auto"]} />
                  )}

                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const row = payload[0].payload;
                      return (
                        <Box
                          sx={{
                            bgcolor: isDark ? "#0F172A" : "#FFFFFF",
                            border: "1px solid",
                            borderColor: "divider",
                            borderRadius: 2,
                            p: 1.5,
                            boxShadow: "0 10px 30px rgba(0,0,0,0.22)",
                            minWidth: 175,
                          }}
                        >
                          <Typography variant="caption" sx={{ fontWeight: 700, display: "block", mb: 0.75 }}>
                            {formatFullDate(row.date)}
                          </Typography>
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
                            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                              <Typography variant="caption" sx={{ color: METRIC_COLORS.clicks, fontWeight: 600 }}>Clicks</Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>{row.clicks}</Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                              <Typography variant="caption" sx={{ color: METRIC_COLORS.impressions, fontWeight: 600 }}>Impressions</Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>{row.impressions.toLocaleString()}</Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                              <Typography variant="caption" sx={{ color: METRIC_COLORS.ctr, fontWeight: 600 }}>CTR</Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>{row.ctr}%</Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                              <Typography variant="caption" sx={{ color: METRIC_COLORS.position, fontWeight: 600 }}>Avg Position</Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>{row.position ?? "—"}</Typography>
                            </Box>
                            {showTrendLine && (
                              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                                <Typography variant="caption" sx={{ color: METRIC_COLORS.trend, fontWeight: 600 }}>Trend Avg</Typography>
                                <Typography variant="caption" sx={{ fontWeight: 700 }}>{row.impAvg7}</Typography>
                              </Box>
                            )}
                          </Box>
                        </Box>
                      );
                    }}
                  />

                  {visibleMetrics.clicks && (
                    <Line
                      yAxisId="clicks"
                      type="linear"
                      dataKey="clicks"
                      name="Clicks"
                      stroke={METRIC_COLORS.clicks}
                      strokeWidth={2.2}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                  {visibleMetrics.impressions && (
                    <Line
                      yAxisId="impressions"
                      type="linear"
                      dataKey="impressions"
                      name="Impressions"
                      stroke={METRIC_COLORS.impressions}
                      strokeWidth={2.2}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                  {showTrendLine && (
                    <Line
                      yAxisId="impressions"
                      type="monotone"
                      dataKey="impAvg7"
                      name="Trend Avg"
                      stroke={METRIC_COLORS.trend}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                    />
                  )}
                  {visibleMetrics.ctr && (
                    <Line
                      yAxisId="ctr"
                      type="monotone"
                      dataKey="ctr"
                      name="CTR %"
                      stroke={METRIC_COLORS.ctr}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  )}
                  {visibleMetrics.position && (
                    <Line
                      yAxisId="position"
                      type="monotone"
                      dataKey="position"
                      name="Avg Position"
                      stroke={METRIC_COLORS.position}
                      strokeWidth={2}
                      connectNulls
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </Box>
          )}

          {gsc.configured && !gsc.error && (
            <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1, mt: 1 }}>
              <Typography variant="caption" color="text.secondary">
                {gsc.fetchedAtUtc ? `Last synced: ${formatDateTime(gsc.fetchedAtUtc)}` : ""}
                {gsc.dataThroughDate && (gsc.lagDays ?? 0) > 0
                  ? ` · Data finalized through ${formatFullDate(gsc.dataThroughDate)} (${gsc.lagDays}d GSC lag excluded)`
                  : ""}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Click any colored scorecard to toggle its line. Trailing unreported GSC lag days are excluded to avoid false drops.
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* ============ PLAIN-ENGLISH CONSISTENCY & VISIBILITY INSIGHTS ============ */}
      {gsc.configured && !gsc.error && insights && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, 1fr)" },
            gap: 2,
          }}
        >
          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.75 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                  Visibility Consistency
                </Typography>
                <CalendarTodayIcon fontSize="small" color="primary" />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {insights.consistencyScore}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={Math.min(100, insights.consistencyScore)}
                color={insights.consistencyScore >= 60 ? "success" : insights.consistencyScore >= 25 ? "warning" : "primary"}
                sx={{ my: 0.9, height: 6, borderRadius: 4 }}
              />
              <Typography variant="caption" color="text.secondary">
                Active {insights.activeDays} / {insights.totalDays} days · Best streak: {insights.bestStreakDays}d
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.75 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                  Growth Momentum
                </Typography>
                {momentumPct !== null && momentumPct !== undefined && momentumPct > 5 ? (
                  <TrendingUpIcon fontSize="small" color="success" />
                ) : momentumPct !== null && momentumPct !== undefined && momentumPct < -5 ? (
                  <TrendingDownIcon fontSize="small" color="error" />
                ) : (
                  <TrendingFlatIcon fontSize="small" color="info" />
                )}
              </Box>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 800,
                  color:
                    momentumPct === null || momentumPct === undefined
                      ? "text.primary"
                      : momentumPct > 5
                        ? "success.main"
                        : momentumPct < -5
                          ? "error.main"
                          : "text.primary",
                }}
              >
                {momentumPct === null || momentumPct === undefined
                  ? "Collecting"
                  : `${momentumPct > 0 ? "+" : ""}${momentumPct.toLocaleString()}%`}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                {insights.secondHalfImpressions.toLocaleString()} vs {insights.firstHalfImpressions.toLocaleString()} impressions
                {insights.firstHalfImpressions > 0 && insights.firstHalfImpressions < 50 ? " (low prior base)" : " (2nd vs 1st half)"}
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.75 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                  Peak Visibility Day
                </Typography>
                <EmojiEventsIcon fontSize="small" sx={{ color: METRIC_COLORS.impressions }} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {insights.peakImpressions > 0 ? formatCompact(insights.peakImpressions) : "—"}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                {insights.peakImpressionsDate
                  ? `On ${formatFullDate(insights.peakImpressionsDate)} · Best pos: ${insights.bestPosition ?? "—"}`
                  : "No peak impressions recorded yet."}
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.75 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                  Top SEO Opportunity
                </Typography>
                <TipsAndUpdatesIcon fontSize="small" color="warning" />
              </Box>
              {insights.topOpportunity ? (
                <>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    title={insights.topOpportunity.query}
                  >
                    “{insights.topOpportunity.query}”
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                    {insights.topOpportunity.impressions.toLocaleString()} views · {insights.topOpportunity.ctr}% CTR (Pos {insights.topOpportunity.position}). Sharpen its title & meta!
                  </Typography>
                  <Button
                    id="gsc-opportunity-open-report"
                    size="small"
                    variant="text"
                    endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
                    href={buildGscReportUrl({ days, searchType, query: insights.topOpportunity.query })}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ p: 0, mt: 0.5, minWidth: 0, textTransform: "none", fontSize: "0.75rem", fontWeight: 700 }}
                  >
                    Open query in GSC
                  </Button>
                </>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  Keep publishing daily articles — once a keyword gets 10+ impressions with low CTR, it will appear here.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* ============ GSC-STYLE BREAKDOWN TABS ============ */}
      {gsc.configured && !gsc.error && (
        <Card sx={{ borderRadius: 2.5, overflow: "hidden" }}>
          <Box
            sx={{
              borderBottom: "1px solid",
              borderColor: "divider",
              px: { xs: 1, md: 2 },
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Tabs
              value={breakdownTab}
              onChange={(_, v: BreakdownTab) => {
                setBreakdownTab(v);
                setBreakdownSearch("");
                if (v === "days") {
                  setSortBy("key");
                  setSortDir("desc");
                } else {
                  setSortBy("clicks");
                  setSortDir("desc");
                }
              }}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                minHeight: 46,
                "& .MuiTab-root": { textTransform: "uppercase", fontWeight: 700, fontSize: "0.76rem", minHeight: 46 },
              }}
            >
              <Tab id="gsc-tab-queries" value="queries" label={`Queries (${gsc.queries?.length || 0})`} />
              <Tab id="gsc-tab-pages" value="pages" label={`Pages (${gsc.pages?.length || 0})`} />
              <Tab id="gsc-tab-countries" value="countries" label={`Countries (${gsc.countries?.length || 0})`} />
              <Tab id="gsc-tab-devices" value="devices" label={`Devices (${gsc.devices?.length || 0})`} />
              <Tab id="gsc-tab-appearance" value="appearance" label={`Search Appearance (${gsc.searchAppearance?.length || 0})`} />
              <Tab id="gsc-tab-days" value="days" label="Days" />
            </Tabs>

            <TextField
              id="gsc-breakdown-search"
              size="small"
              placeholder={`Filter ${breakdownTab}...`}
              value={breakdownSearch}
              onChange={(e) => setBreakdownSearch(e.target.value)}
              sx={{ width: { xs: "100%", sm: 230 }, my: 0.75 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>
                    <TableSortLabel active={sortBy === "key"} direction={sortBy === "key" ? sortDir : "asc"} onClick={() => handleSort("key")}>
                      {breakdownTab === "queries"
                        ? "Top Queries"
                        : breakdownTab === "pages"
                          ? "Top Pages"
                          : breakdownTab === "countries"
                            ? "Country"
                            : breakdownTab === "devices"
                              ? "Device"
                              : breakdownTab === "appearance"
                                ? "Search Appearance"
                                : "Date"}
                    </TableSortLabel>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, width: 110 }}>
                    <TableSortLabel active={sortBy === "clicks"} direction={sortBy === "clicks" ? sortDir : "desc"} onClick={() => handleSort("clicks")}>
                      Clicks
                    </TableSortLabel>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, width: 150 }}>
                    <TableSortLabel
                      active={sortBy === "impressions"}
                      direction={sortBy === "impressions" ? sortDir : "desc"}
                      onClick={() => handleSort("impressions")}
                    >
                      Impressions
                    </TableSortLabel>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, width: 100 }}>
                    <TableSortLabel active={sortBy === "ctr"} direction={sortBy === "ctr" ? sortDir : "desc"} onClick={() => handleSort("ctr")}>
                      CTR
                    </TableSortLabel>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, width: 110 }}>
                    <TableSortLabel active={sortBy === "position"} direction={sortBy === "position" ? sortDir : "asc"} onClick={() => handleSort("position")}>
                      Position
                    </TableSortLabel>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {breakdownRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4, color: "text.secondary" }}>
                      No {breakdownTab} data returned for this range.
                    </TableCell>
                  </TableRow>
                ) : (
                  breakdownRows.map((row) => {
                    const displayLabel =
                      breakdownTab === "countries"
                        ? COUNTRY_NAMES[row.key.toLowerCase()] || row.key.toUpperCase()
                        : breakdownTab === "devices"
                          ? formatDevice(row.key)
                          : breakdownTab === "appearance"
                            ? formatAppearance(row.key)
                            : breakdownTab === "pages"
                              ? shortPagePath(row.key)
                              : breakdownTab === "days"
                                ? formatFullDate(row.key)
                                : row.key;
                    const barPct = Math.round(((row.impressions || 0) / maxBreakdownImpressions) * 100);

                    return (
                      <TableRow key={row.key} hover>
                        <TableCell sx={{ fontWeight: 500, maxWidth: 420, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={row.key}>
                          {breakdownTab === "pages" ? (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                              <Button
                                size="small"
                                href={row.key}
                                target="_blank"
                                rel="noopener noreferrer"
                                sx={{ textTransform: "none", p: 0, minWidth: 0, justifyContent: "flex-start", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis" }}
                              >
                                {displayLabel}
                              </Button>
                              <Tooltip title="Open this page report in Google Search Console">
                                <IconButton
                                  size="small"
                                  component="a"
                                  href={buildGscReportUrl({ days, searchType, page: row.key })}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label="Inspect page in Google Search Console"
                                >
                                  <QueryStatsIcon sx={{ fontSize: 15 }} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          ) : breakdownTab === "queries" ? (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                              <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                                {displayLabel}
                              </Box>
                              <Tooltip title="Open this query in Google Search Console">
                                <IconButton
                                  size="small"
                                  component="a"
                                  href={buildGscReportUrl({ days, searchType, query: row.key })}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label="Open query in Google Search Console"
                                >
                                  <OpenInNewIcon sx={{ fontSize: 13 }} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          ) : (
                            displayLabel
                          )}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: METRIC_COLORS.clicks }}>
                          {row.clicks.toLocaleString()}
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 0.4 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: METRIC_COLORS.impressions }}>
                              {row.impressions.toLocaleString()}
                            </Typography>
                            <Box sx={{ width: 72, height: 4, borderRadius: 2, bgcolor: isDark ? "rgba(124,58,237,0.18)" : "rgba(124,58,237,0.14)", overflow: "hidden" }}>
                              <Box sx={{ width: `${barPct}%`, height: "100%", bgcolor: METRIC_COLORS.impressions }} />
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell align="right">{row.ctr.toFixed(1)}%</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {row.position > 0 ? row.position.toFixed(1) : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box
            sx={{
              px: 2,
              py: 1,
              borderTop: "1px solid",
              borderColor: "divider",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Showing {breakdownRows.length} row{breakdownRows.length === 1 ? "" : "s"}
              {(breakdownTab === "queries" || breakdownTab === "pages") && breakdownRows.length >= 50 ? " (top 50 limit)" : ""}
              {breakdownTab === "queries" ? " · Note: Google hides rare/anonymized queries for privacy, so table clicks may total less than Total Clicks." : ""}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Data source: Live Google Search Console API
            </Typography>
          </Box>
        </Card>
      )}

      {/* ============ SITE HEALTH & DAILY SEO KEYWORDS COVERAGE ============ */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2 }}>
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Total Enriched Articles
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {(seoData.metadataAudit?.enrichedTotal || 0).toLocaleString()}
              </Typography>
            </Box>
            <ArticleIcon color="primary" />
          </CardContent>
        </Card>
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Missing Summaries
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: (seoData.metadataAudit?.missingSummary || 0) > 0 ? "warning.main" : "success.main" }}>
                {seoData.metadataAudit?.missingSummary || 0}
              </Typography>
            </Box>
            <WarningAmberIcon color={(seoData.metadataAudit?.missingSummary || 0) > 0 ? "warning" : "success"} />
          </CardContent>
        </Card>
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Missing Images
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: (seoData.metadataAudit?.missingImage || 0) > 0 ? "warning.main" : "success.main" }}>
                {seoData.metadataAudit?.missingImage || 0}
              </Typography>
            </Box>
            <ErrorOutlineIcon color={(seoData.metadataAudit?.missingImage || 0) > 0 ? "warning" : "success"} />
          </CardContent>
        </Card>
      </Box>

      <Card sx={{ borderRadius: 2.5, overflow: "hidden" }}>
        <CardContent sx={{ pb: 1.5 }}>
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1.5, mb: 1.5 }}>
            <Box>
              <Typography variant="h6">Daily SEO Keywords Coverage</Typography>
              <Typography variant="caption" color="text.secondary">
                {kwFreshCount} of {kwDynamicAll.length} dynamic categories refreshed today ({kwFreshPct}% healthy)
                {kwEvergreenCount > 0 ? ` · ${kwEvergreenCount} evergreen static pages` : ""}
              </Typography>
            </Box>

            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
              <Chip
                id="kw-filter-all"
                size="small"
                label={`All (${kwAll.length})`}
                variant={kwFilter === "all" ? "filled" : "outlined"}
                color={kwFilter === "all" ? "primary" : "default"}
                onClick={() => setKwFilter("all")}
              />
              <Chip
                id="kw-filter-fresh"
                size="small"
                icon={<CheckCircleOutlineIcon fontSize="small" />}
                label={`Fresh (${kwFreshCount})`}
                variant={kwFilter === "fresh" ? "filled" : "outlined"}
                color={kwFilter === "fresh" ? "success" : "default"}
                onClick={() => setKwFilter("fresh")}
              />
              {kwEvergreenCount > 0 && (
                <Chip
                  id="kw-filter-evergreen"
                  size="small"
                  label={`Evergreen (${kwEvergreenCount})`}
                  variant={kwFilter === "evergreen" ? "filled" : "outlined"}
                  color={kwFilter === "evergreen" ? "info" : "default"}
                  onClick={() => setKwFilter("evergreen")}
                />
              )}
              <Chip
                id="kw-filter-stale"
                size="small"
                icon={<WarningAmberIcon fontSize="small" />}
                label={`Stale (${kwStaleCount})`}
                variant={kwFilter === "stale" ? "filled" : "outlined"}
                color={kwFilter === "stale" ? "warning" : "default"}
                onClick={() => setKwFilter("stale")}
              />
              {onRefreshKeywords && (
                <Button
                  id="kw-refresh-stale-btn"
                  size="small"
                  variant="outlined"
                  startIcon={<AutorenewIcon fontSize="small" />}
                  disabled={refreshingKeywords}
                  onClick={onRefreshKeywords}
                  sx={{ textTransform: "none", fontWeight: 600 }}
                >
                  {refreshingKeywords ? "Refreshing..." : "Refresh Stale"}
                </Button>
              )}
              <TextField
                id="kw-search-input"
                size="small"
                placeholder="Search category..."
                value={kwSearch}
                onChange={(e) => setKwSearch(e.target.value)}
                sx={{ width: { xs: "100%", sm: 180 } }}
              />
            </Box>
          </Box>

          <LinearProgress
            variant="determinate"
            value={kwFreshPct}
            color={kwFreshPct >= 80 ? "success" : "warning"}
            sx={{ height: 7, borderRadius: 4, mb: 1.5 }}
          />
        </CardContent>

        <TableContainer sx={{ maxHeight: 380 }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Entries</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Last Updated</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {kwFiltered.map((k) => {
                const isEg = Boolean(k.isEvergreen || k.status === "Evergreen");
                const chipColor = isEg ? "info" : k.isFreshToday ? "success" : "warning";
                const chipLabel = isEg ? "Evergreen" : k.isFreshToday ? "Fresh Today" : "Stale";
                return (
                  <TableRow key={k.category} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{k.category}</TableCell>
                    <TableCell align="right">{k.entries}</TableCell>
                    <TableCell>{formatDateTime(k.lastUpdated)}</TableCell>
                    <TableCell>
                      <Chip size="small" color={chipColor} variant={isEg ? "outlined" : "filled"} label={chipLabel} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Sitemaps & Crawlers Footer */}
        {(seoData.metadataAudit?.sitemapEndpoints || []).length > 0 && (
          <Box
            sx={{
              px: 2.5,
              py: 1.5,
              borderTop: "1px solid",
              borderColor: "divider",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 1,
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, mr: 0.5 }}>
              Crawl Endpoints:
            </Typography>
            {seoData.metadataAudit!.sitemapEndpoints!.map((ep) => (
              <Chip
                key={ep.name}
                size="small"
                variant="outlined"
                color="success"
                label={`${ep.name} · ${ep.status}`}
                component="a"
                href={`https://worldnewzs.in${ep.url}`}
                target="_blank"
                rel="noopener noreferrer"
                clickable
              />
            ))}
          </Box>
        )}
      </Card>

      {/* ============ ARTICLE ARCHIVE & STORAGE LIFECYCLE CARD (30d Compaction / 90d Retention) ============ */}
      {seoData.lifecycle?.counts && (
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1.5, mb: 2 }}>
              <Box>
                <Typography variant="h6">Article Archive &amp; Storage Lifecycle</Typography>
                <Typography variant="caption" color="text.secondary">
                  Policy: {seoData.lifecycle.policy?.compactDays ?? 30}d full-text retention → compact `FullContent` ·{" "}
                  {seoData.lifecycle.policy?.retentionDays ?? 90}d non-evergreen expiration (HTTP 410) · Auto-evergreen at{" "}
                  {seoData.lifecycle.policy?.evergreenMinViews ?? 5}+ views or Shopping/Deals
                </Typography>
              </Box>
              {onRunLifecycle && (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  <Button
                    id="lifecycle-dry-run-btn"
                    size="small"
                    variant="outlined"
                    disabled={lifecycleBusy}
                    onClick={() => onRunLifecycle(true)}
                    sx={{ textTransform: "none", fontWeight: 600 }}
                  >
                    {lifecycleBusy ? "Running..." : "Preview (Dry Run)"}
                  </Button>
                  <Button
                    id="lifecycle-run-btn"
                    size="small"
                    variant="contained"
                    disabled={lifecycleBusy}
                    onClick={() => onRunLifecycle(false)}
                    sx={{ textTransform: "none", fontWeight: 600 }}
                  >
                    {lifecycleBusy ? "Running..." : "Run Lifecycle Now"}
                  </Button>
                </Box>
              )}
            </Box>

            {lifecycleNotice && (
              <Alert severity="info" variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
                {lifecycleNotice}
              </Alert>
            )}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", md: "repeat(6, 1fr)" }, gap: 1.5 }}>
              {[
                { label: "Hot (0–3d)", val: seoData.lifecycle.counts.hot, color: "primary.main" },
                { label: "Warm (4–30d)", val: seoData.lifecycle.counts.warm, color: "info.main" },
                { label: "Evergreen", val: seoData.lifecycle.counts.evergreen, color: "success.main" },
                { label: "Compacted", val: seoData.lifecycle.counts.compacted, color: "text.primary" },
                { label: "Expired (410)", val: seoData.lifecycle.counts.expired, color: "warning.main" },
                { label: "Pending Slugs", val: seoData.lifecycle.counts.pendingSlugBackfill, color: seoData.lifecycle.counts.pendingSlugBackfill > 0 ? "warning.main" : "success.main" },
              ].map((stat) => (
                <Box
                  key={stat.label}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    border: "1px solid",
                    borderColor: "divider",
                    textAlign: "center",
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 800, color: stat.color }}>
                    {Number(stat.val || 0).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {stat.label}
                  </Typography>
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};
