import React, { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Menu,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DownloadIcon from "@mui/icons-material/Download";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import PublicIcon from "@mui/icons-material/Public";
import ArticleIcon from "@mui/icons-material/Article";
import ShareIcon from "@mui/icons-material/Share";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminPieChart, IntegrationNotConnectedAlert } from "./AdminCharts";

interface Ga4DailyRow {
  date: string;
  users: number;
  newUsers: number;
  pageViews: number;
  sessions: number;
  prevUsers?: number;
  prevNewUsers?: number;
  prevPageViews?: number;
  prevSessions?: number;
}

interface Ga4BreakdownRow {
  label: string;
  path?: string | null;
  activeUsers?: number;
  views?: number;
  sessions?: number;
  previous?: number;
  deltaPct?: number | null;
}

interface Ga4Realtime {
  available?: boolean;
  activeUsers30m?: number;
  perMinute?: Array<{ minutesAgo: number; label: string; users: number }>;
  countries?: Array<{ country: string; users: number }>;
}

interface Ga4Report {
  configured?: boolean;
  message?: string;
  requiredEnvVars?: string[];
  error?: string;
  errorCode?: number;
  hint?: string;
  propertyId?: string;
  days?: number;
  startDate?: string;
  endDate?: string;
  fetchedAtUtc?: string;
  totalUsers?: number;
  newUsers?: number;
  returningUsers?: number;
  pageViews?: number;
  sessions?: number;
  engagementRate?: number;
  avgSessionDurationSec?: number;
  previous?: {
    totalUsers: number;
    newUsers: number;
    pageViews: number;
    sessions: number;
  };
  deltas?: {
    totalUsersPct: number | null;
    newUsersPct: number | null;
    pageViewsPct: number | null;
    sessionsPct: number | null;
  };
  daily?: Ga4DailyRow[];
  countries?: Ga4BreakdownRow[];
  topPages?: Ga4BreakdownRow[];
  channels?: Ga4BreakdownRow[];
  devices?: Array<{ name: string; value: number }>;
  realtime?: Ga4Realtime;
}

interface Props {
  audienceData: {
    ga4?: Ga4Report;
    deviceBreakdownFromServer?: Array<{ name: string; value: number }>;
  };
  days: number;
  onDaysChange: (days: number) => void;
  formatDateTime: (s?: string) => string;
}

type MetricKey = "users" | "newUsers" | "sessions" | "pageViews";

const METRIC_META: Record<
  MetricKey,
  {
    label: string;
    curKey: keyof Ga4DailyRow;
    prevKey: keyof Ga4DailyRow;
    color: string;
    tip: string;
  }
> = {
  users: {
    label: "Active users",
    curKey: "users",
    prevKey: "prevUsers",
    color: "#2563EB",
    tip: "Distinct visitors who engaged with WorldNewzs during the selected period.",
  },
  newUsers: {
    label: "New users",
    curKey: "newUsers",
    prevKey: "prevNewUsers",
    color: "#2563EB",
    tip: "First-time visitors who arrived on WorldNewzs for the first time.",
  },
  sessions: {
    label: "Sessions",
    curKey: "sessions",
    prevKey: "prevSessions",
    color: "#2563EB",
    tip: "Total visit sessions initiated across all devices and channels.",
  },
  pageViews: {
    label: "Page views",
    curKey: "pageViews",
    prevKey: "prevPageViews",
    color: "#2563EB",
    tip: "Total article, category, and app screen views recorded by GA4.",
  },
};

const formatDuration = (sec?: number) => {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${String(rem).padStart(2, "0")}s`;
};

const formatShortDay = (iso?: string) => {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });
};

const formatFullDay = (iso?: string) => {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

const escapeCsvCell = (value: string | number | null | undefined) => {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

const downloadFile = (content: string, filename: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const DeltaBadge: React.FC<{ value?: number | null }> = ({ value }) => {
  if (value === null || value === undefined) {
    return (
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        —
      </Typography>
    );
  }
  const positive = value > 0;
  const zero = value === 0;
  const color = zero ? "text.secondary" : positive ? "success.main" : "error.main";
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, color }}>
      {!zero && (positive ? <ArrowUpwardIcon sx={{ fontSize: 12 }} /> : <ArrowDownwardIcon sx={{ fontSize: 12 }} />)}
      <Typography variant="caption" sx={{ fontWeight: 700, color: "inherit", fontSize: "0.72rem" }}>
        {Math.abs(value).toFixed(1)}%
      </Typography>
    </Box>
  );
};

export const Ga4AudiencePanel: React.FC<Props> = ({
  audienceData,
  days,
  onDaysChange,
  formatDateTime,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const ga4 = audienceData.ga4 || {};

  const [activeMetric, setActiveMetric] = useState<MetricKey>("users");
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);

  const ga4BaseUrl = ga4.propertyId
    ? `https://analytics.google.com/analytics/web/#/p${ga4.propertyId}`
    : "https://analytics.google.com/analytics/web/";

  const chartSeries = useMemo(() => {
    const meta = METRIC_META[activeMetric];
    return (ga4.daily || []).map((r) => ({
      date: r.date,
      label: formatShortDay(r.date),
      current: Number(r[meta.curKey] || 0),
      previous: Number(r[meta.prevKey] || 0),
    }));
  }, [ga4.daily, activeMetric]);

  const rt = ga4.realtime;
  const rtMinutes = rt?.perMinute || [];
  const rtCountries = rt?.countries || [];
  const maxRtCountry = Math.max(1, ...rtCountries.map((c) => c.users || 0));

  const countries = ga4.countries || [];
  const maxCountry = Math.max(1, ...countries.map((c) => c.activeUsers || 0));

  const topPages = ga4.topPages || [];
  const maxPage = Math.max(1, ...topPages.map((p) => p.views || 0));

  const channels = ga4.channels || [];
  const maxChannel = Math.max(1, ...channels.map((c) => c.sessions || 0));

  const pagesPerSession =
    (ga4.sessions || 0) > 0 ? ((ga4.pageViews || 0) / (ga4.sessions || 1)).toFixed(2) : "—";

  const handleExport = (kind: "daily" | "countries" | "pages" | "channels" | "json") => {
    setExportAnchor(null);
    const stamp = `${days}d`;
    if (kind === "json") {
      downloadFile(JSON.stringify(ga4, null, 2), `worldnewzs-ga4-${stamp}.json`, "application/json;charset=utf-8");
      return;
    }
    if (kind === "daily") {
      const h = "Date,Active Users,New Users,Sessions,Page Views,Prev Users,Prev New Users,Prev Sessions,Prev Page Views";
      const rows = (ga4.daily || []).map((r) =>
        [r.date, r.users, r.newUsers, r.sessions, r.pageViews, r.prevUsers ?? 0, r.prevNewUsers ?? 0, r.prevSessions ?? 0, r.prevPageViews ?? 0]
          .map(escapeCsvCell)
          .join(",")
      );
      downloadFile([h, ...rows].join("\r\n"), `worldnewzs-ga4-daily-${stamp}.csv`, "text/csv;charset=utf-8");
      return;
    }
    if (kind === "countries") {
      const h = "Country,Active Users,Sessions,Previous Active Users,Change (%)";
      const rows = countries.map((r) => [r.label, r.activeUsers ?? 0, r.sessions ?? 0, r.previous ?? 0, r.deltaPct ?? ""].map(escapeCsvCell).join(","));
      downloadFile([h, ...rows].join("\r\n"), `worldnewzs-ga4-countries-${stamp}.csv`, "text/csv;charset=utf-8");
      return;
    }
    if (kind === "pages") {
      const h = "Page Title,Path,Views,Active Users,Previous Views,Change (%)";
      const rows = topPages.map((r) => [r.label, r.path ?? "", r.views ?? 0, r.activeUsers ?? 0, r.previous ?? 0, r.deltaPct ?? ""].map(escapeCsvCell).join(","));
      downloadFile([h, ...rows].join("\r\n"), `worldnewzs-ga4-pages-${stamp}.csv`, "text/csv;charset=utf-8");
      return;
    }
    const h = "Channel,Sessions,Active Users,Previous Sessions,Change (%)";
    const rows = channels.map((r) => [r.label, r.sessions ?? 0, r.activeUsers ?? 0, r.previous ?? 0, r.deltaPct ?? ""].map(escapeCsvCell).join(","));
    downloadFile([h, ...rows].join("\r\n"), `worldnewzs-ga4-channels-${stamp}.csv`, "text/csv;charset=utf-8");
  };

  const kpiTabs: Array<{ key: MetricKey; value: number; delta?: number | null }> = [
    { key: "users", value: ga4.totalUsers || 0, delta: ga4.deltas?.totalUsersPct },
    { key: "newUsers", value: ga4.newUsers || 0, delta: ga4.deltas?.newUsersPct },
    { key: "sessions", value: ga4.sessions || 0, delta: ga4.deltas?.sessionsPct },
    { key: "pageViews", value: ga4.pageViews || 0, delta: ga4.deltas?.pageViewsPct },
  ];

  const gridStroke = isDark ? "rgba(148,163,184,0.14)" : "rgba(15,23,42,0.09)";
  const axisColor = isDark ? "#94A3B8" : "#64748B";
  const lineBlue = "#2563EB";
  const prevLineColor = isDark ? "rgba(148,163,184,0.65)" : "rgba(37,99,235,0.45)";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      {/* Not configured */}
      {ga4.configured === false && (
        <IntegrationNotConnectedAlert
          title="Google Analytics 4"
          message={ga4.message || "Connect GA4 Data API credentials to view live visitors, realtime activity, countries, pages, and channels."}
          requiredEnvVars={ga4.requiredEnvVars}
        />
      )}

      {/* Actionable error */}
      {ga4.configured && ga4.error && (
        <Alert severity="error" variant="outlined" sx={{ borderRadius: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.25 }}>
            Could not load Google Analytics 4 data ({ga4.errorCode ? `HTTP ${ga4.errorCode}` : "Error"})
          </Typography>
          <Typography variant="body2" sx={{ mb: ga4.hint ? 0.5 : 0 }}>
            {ga4.error}
          </Typography>
          {ga4.hint && (
            <Typography variant="caption" color="text.secondary">
              <strong>How to fix:</strong> {ga4.hint}
            </Typography>
          )}
        </Alert>
      )}

      {/* ============ TOP ROW: GA4 HOME TREND (2/3) + LIVE REALTIME (1/3) ============ */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" },
          gap: 2.5,
        }}
      >
        {/* Left: Main GA4 Trend Card */}
        <Card sx={{ borderRadius: 2.5, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {/* 4 Clickable GA4 Metric Tabs */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" },
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            {kpiTabs.map((tab, idx) => {
              const meta = METRIC_META[tab.key];
              const selected = activeMetric === tab.key;
              return (
                <Tooltip key={tab.key} title={meta.tip} arrow>
                  <Box
                    id={`ga4-tab-${tab.key}`}
                    onClick={() => setActiveMetric(tab.key)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveMetric(tab.key);
                      }
                    }}
                    sx={{
                      p: { xs: 1.5, sm: 2 },
                      cursor: "pointer",
                      userSelect: "none",
                      borderTop: selected ? `3px solid ${lineBlue}` : "3px solid transparent",
                      borderRight: { xs: idx % 2 === 0 ? "1px solid" : "none", sm: idx < 3 ? "1px solid" : "none" },
                      borderBottom: { xs: idx < 2 ? "1px solid" : "none", sm: "none" },
                      borderColor: "divider",
                      bgcolor: selected
                        ? isDark
                          ? "rgba(37,99,235,0.12)"
                          : "rgba(37,99,235,0.05)"
                        : "transparent",
                      transition: "background-color 0.15s ease",
                      "&:hover": {
                        bgcolor: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.03)",
                      },
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: selected ? 700 : 600,
                        color: selected ? "primary.main" : "text.secondary",
                        display: "block",
                        mb: 0.4,
                      }}
                    >
                      {meta.label}
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: "1.4rem", sm: "1.75rem" }, lineHeight: 1.15 }}>
                      {ga4.configured && !ga4.error ? tab.value.toLocaleString() : "—"}
                    </Typography>
                    <Box sx={{ mt: 0.4 }}>
                      {ga4.configured && !ga4.error ? <DeltaBadge value={tab.delta} /> : null}
                    </Box>
                  </Box>
                </Tooltip>
              );
            })}
          </Box>

          {/* Current vs Previous Line Chart */}
          <CardContent sx={{ flexGrow: 1, px: { xs: 1.5, sm: 2.5 }, pt: 2.5, pb: 1.5 }}>
            {!ga4.configured || ga4.error || chartSeries.length === 0 ? (
              <Box
                sx={{
                  height: 250,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 2,
                  border: "1px dashed",
                  borderColor: "divider",
                  px: 2,
                  textAlign: "center",
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {ga4.error
                    ? "Resolve the GA4 error above to display live traffic trends."
                    : "No GA4 time-series data available for this range yet."}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ width: "100%", height: 255 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartSeries} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: gridStroke }}
                      minTickGap={22}
                    />
                    <YAxis
                      orientation="right"
                      allowDecimals={false}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={38}
                    />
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
                              boxShadow: "0 10px 28px rgba(0,0,0,0.22)",
                              minWidth: 180,
                            }}
                          >
                            <Typography variant="caption" sx={{ fontWeight: 700, display: "block", mb: 0.75 }}>
                              {formatFullDay(row.date)} · {METRIC_META[activeMetric].label}
                            </Typography>
                            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 0.35 }}>
                              <Typography variant="caption" sx={{ color: lineBlue, fontWeight: 600 }}>
                                Current period
                              </Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                                {row.current.toLocaleString()}
                              </Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                Previous period
                              </Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                                {row.previous.toLocaleString()}
                              </Typography>
                            </Box>
                          </Box>
                        );
                      }}
                    />
                    <Line
                      type="linear"
                      dataKey="previous"
                      name="Previous period"
                      stroke={prevLineColor}
                      strokeWidth={1.8}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                    <Line
                      type="linear"
                      dataKey="current"
                      name={`Last ${days} days`}
                      stroke={lineBlue}
                      strokeWidth={2.4}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            )}

            {/* Legend */}
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2.5, mt: 1, px: 1 }}>
              <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
                <Box sx={{ width: 16, height: 3, bgcolor: lineBlue, borderRadius: 2 }} />
                <Typography variant="caption" color="text.secondary">
                  Last {days} days
                </Typography>
              </Box>
              <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
                <Box sx={{ width: 16, height: 0, borderTop: `2px dashed ${prevLineColor}` }} />
                <Typography variant="caption" color="text.secondary">
                  Previous period
                </Typography>
              </Box>
              {ga4.startDate && ga4.endDate && (
                <Typography variant="caption" color="text.secondary" sx={{ ml: "auto" }}>
                  {formatFullDay(ga4.startDate)} – {formatFullDay(ga4.endDate)}
                </Typography>
              )}
            </Box>
          </CardContent>

          {/* Footer Bar */}
          <Box
            sx={{
              px: 2,
              py: 1.25,
              borderTop: "1px solid",
              borderColor: "divider",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={[7, 28, 90].includes(days) ? days : 7}
                onChange={(_, val) => {
                  if (val !== null) onDaysChange(val);
                }}
                sx={{
                  "& .MuiToggleButton-root": { px: 1.25, py: 0.35, textTransform: "none", fontWeight: 600, fontSize: "0.75rem" },
                }}
              >
                <ToggleButton id="ga4-range-7d" value={7}>Last 7d</ToggleButton>
                <ToggleButton id="ga4-range-28d" value={28}>Last 28d</ToggleButton>
                <ToggleButton id="ga4-range-90d" value={90}>Last 90d</ToggleButton>
              </ToggleButtonGroup>

              <Button
                id="ga4-export-btn"
                size="small"
                variant="outlined"
                startIcon={<DownloadIcon fontSize="small" />}
                disabled={!ga4.configured || Boolean(ga4.error)}
                onClick={(e) => setExportAnchor(e.currentTarget)}
                sx={{ textTransform: "none", fontWeight: 600, fontSize: "0.75rem" }}
              >
                Export GA4
              </Button>
              <Menu anchorEl={exportAnchor} open={Boolean(exportAnchor)} onClose={() => setExportAnchor(null)}>
                <MenuItem onClick={() => handleExport("daily")}>Daily trend CSV</MenuItem>
                <MenuItem onClick={() => handleExport("countries")}>Countries CSV</MenuItem>
                <MenuItem onClick={() => handleExport("pages")}>Top Pages CSV</MenuItem>
                <MenuItem onClick={() => handleExport("channels")}>Traffic Channels CSV</MenuItem>
                <MenuItem onClick={() => handleExport("json")}>Full GA4 report JSON</MenuItem>
              </Menu>
            </Box>

            <Button
              size="small"
              endIcon={<ArrowForwardIcon fontSize="small" />}
              href={`${ga4BaseUrl}/reports/reportinghub`}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              View reports snapshot
            </Button>
          </Box>
        </Card>

        {/* Right: LIVE Realtime Card */}
        <Card sx={{ borderRadius: 2.5, display: "flex", flexDirection: "column" }}>
          <CardContent sx={{ flexGrow: 1, p: 2.5, display: "flex", flexDirection: "column" }}>
            <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 0.5 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: "0.04em" }}>
                ACTIVE USERS IN LAST 30 MINUTES
              </Typography>
              <CheckCircleIcon sx={{ fontSize: 18, color: rt?.available ? "success.main" : "text.disabled" }} />
            </Box>

            <Typography variant="h2" sx={{ fontWeight: 800, my: 0.5, fontSize: "2.6rem", lineHeight: 1.1 }}>
              {ga4.configured && !ga4.error ? (rt?.activeUsers30m ?? 0) : "—"}
            </Typography>

            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, mt: 1.5, mb: 0.75, letterSpacing: "0.03em" }}>
              ACTIVE USERS PER MINUTE
            </Typography>

            <Box sx={{ width: "100%", height: 92 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rtMinutes.length > 0 ? rtMinutes : []} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
                  <RechartsTooltip
                    cursor={{ fill: isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.05)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const d = payload[0].payload;
                      return (
                        <Box
                          sx={{
                            bgcolor: isDark ? "#0F172A" : "#FFFFFF",
                            border: "1px solid",
                            borderColor: "divider",
                            borderRadius: 1.5,
                            px: 1.25,
                            py: 0.6,
                          }}
                        >
                          <Typography variant="caption" sx={{ fontWeight: 700 }}>
                            {d.label}: {d.users} active
                          </Typography>
                        </Box>
                      );
                    }}
                  />
                  <Bar dataKey="users" fill="#2563EB" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>

            <Box sx={{ mt: 2, flexGrow: 1 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                  COUNTRY
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                  ACTIVE USERS
                </Typography>
              </Box>
              {rtCountries.length === 0 ? (
                <Typography variant="caption" color="text.secondary">
                  No active visitors in the last 30 minutes.
                </Typography>
              ) : (
                rtCountries.slice(0, 5).map((c) => {
                  const pct = Math.round(((c.users || 0) / maxRtCountry) * 100);
                  return (
                    <Box key={c.country} sx={{ mb: 1 }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.35 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {c.country}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {c.users}
                        </Typography>
                      </Box>
                      <LinearProgress variant="determinate" value={pct} sx={{ height: 3, borderRadius: 2 }} />
                    </Box>
                  );
                })
              )}
            </Box>
          </CardContent>

          <Box
            sx={{
              px: 2,
              py: 1.25,
              borderTop: "1px solid",
              borderColor: "divider",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {ga4.fetchedAtUtc ? `Synced ${formatDateTime(ga4.fetchedAtUtc)}` : "Live 30m window"}
            </Typography>
            <Button
              size="small"
              endIcon={<ArrowForwardIcon fontSize="small" />}
              href={`${ga4BaseUrl}/reports/realtime/pages`}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              View realtime
            </Button>
          </Box>
        </Card>
      </Box>

      {/* ============ ENGAGEMENT SUMMARY STRIP ============ */}
      {ga4.configured && !ga4.error && (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2 }}>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Engagement Rate
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.3 }}>
                {Number(ga4.engagementRate || 0).toFixed(1)}%
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Sessions lasting 10s+ or 2+ views
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Avg. Session Duration
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.3 }}>
                {formatDuration(ga4.avgSessionDurationSec)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Average time spent per visit
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Returning Users
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.3 }}>
                {(ga4.returningUsers || 0).toLocaleString()}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Of {(ga4.totalUsers || 0).toLocaleString()} active users
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: "uppercase" }}>
                Views / Session
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.3 }}>
                {pagesPerSession}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {(ga4.pageViews || 0).toLocaleString()} views across {(ga4.sessions || 0).toLocaleString()} sessions
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}

      {/* ============ 3-COLUMN GA4 SNAPSHOT CARDS (MATCHING SCREENSHOT!) ============ */}
      {ga4.configured && !ga4.error && (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "repeat(3, 1fr)" }, gap: 2.5 }}>
          {/* 1. Active users by Country */}
          <Card sx={{ borderRadius: 2.5, display: "flex", flexDirection: "column" }}>
            <CardContent sx={{ flexGrow: 1, p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.25 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                  <PublicIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Active users by Country
                  </Typography>
                </Box>
                <Chip size="small" label={`Last ${days}d`} variant="outlined" />
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>COUNTRY</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>USERS</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>CHANGE</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {countries.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 3, color: "text.secondary" }}>
                          No country data yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      countries.slice(0, 7).map((row) => {
                        const pct = Math.round(((row.activeUsers || 0) / maxCountry) * 100);
                        return (
                          <TableRow key={row.label} hover>
                            <TableCell sx={{ px: 0.5 }}>
                              <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.3 }}>
                                {row.label}
                              </Typography>
                              <LinearProgress variant="determinate" value={pct} sx={{ height: 3, borderRadius: 2 }} />
                            </TableCell>
                            <TableCell align="right" sx={{ px: 0.5, fontWeight: 700 }}>
                              {(row.activeUsers || 0).toLocaleString()}
                            </TableCell>
                            <TableCell align="right" sx={{ px: 0.5 }}>
                              <DeltaBadge value={row.deltaPct} />
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
            <Box sx={{ px: 2, py: 1, borderTop: "1px solid", borderColor: "divider", textAlign: "right" }}>
              <Button
                size="small"
                endIcon={<ArrowForwardIcon fontSize="small" />}
                href={`${ga4BaseUrl}/reports/explorer?params=_u..nav%3Dmaui`}
                target="_blank"
                rel="noopener noreferrer"
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                View countries
              </Button>
            </Box>
          </Card>

          {/* 2. Views by Page title */}
          <Card sx={{ borderRadius: 2.5, display: "flex", flexDirection: "column" }}>
            <CardContent sx={{ flexGrow: 1, p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.25 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                  <ArticleIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Views by Page title
                  </Typography>
                </Box>
                <Chip size="small" label={`Last ${days}d`} variant="outlined" />
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>PAGE TITLE</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>VIEWS</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>CHANGE</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {topPages.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 3, color: "text.secondary" }}>
                          No page view data yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      topPages.slice(0, 7).map((row, i) => {
                        const pct = Math.round(((row.views || 0) / maxPage) * 100);
                        const url = row.path ? `https://worldnewzs.in${row.path}` : null;
                        return (
                          <TableRow key={`${row.label}-${row.path}-${i}`} hover>
                            <TableCell sx={{ px: 0.5, maxWidth: 190 }}>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                <Typography
                                  variant="body2"
                                  title={`${row.label} (${row.path || "/"})`}
                                  sx={{
                                    fontWeight: 500,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {url ? (
                                    <a
                                      href={url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{ color: "inherit", textDecoration: "none" }}
                                    >
                                      {row.label}
                                    </a>
                                  ) : (
                                    row.label
                                  )}
                                </Typography>
                                {url && <OpenInNewIcon sx={{ fontSize: 11, opacity: 0.5, flexShrink: 0 }} />}
                              </Box>
                              <LinearProgress variant="determinate" value={pct} sx={{ height: 3, borderRadius: 2, mt: 0.35 }} />
                            </TableCell>
                            <TableCell align="right" sx={{ px: 0.5, fontWeight: 700 }}>
                              {(row.views || 0).toLocaleString()}
                            </TableCell>
                            <TableCell align="right" sx={{ px: 0.5 }}>
                              <DeltaBadge value={row.deltaPct} />
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
            <Box sx={{ px: 2, py: 1, borderTop: "1px solid", borderColor: "divider", textAlign: "right" }}>
              <Button
                size="small"
                endIcon={<ArrowForwardIcon fontSize="small" />}
                href={`${ga4BaseUrl}/reports/reportinghub`}
                target="_blank"
                rel="noopener noreferrer"
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                View pages
              </Button>
            </Box>
          </Card>

          {/* 3. Sessions by Primary Channel */}
          <Card sx={{ borderRadius: 2.5, display: "flex", flexDirection: "column" }}>
            <CardContent sx={{ flexGrow: 1, p: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.25 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                  <ShareIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Sessions by Channel
                  </Typography>
                </Box>
                <Chip size="small" label={`Last ${days}d`} variant="outlined" />
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>CHANNEL</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>SESSIONS</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, px: 0.5, fontSize: "0.72rem" }}>CHANGE</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {channels.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 3, color: "text.secondary" }}>
                          No channel data yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      channels.slice(0, 7).map((row) => {
                        const pct = Math.round(((row.sessions || 0) / maxChannel) * 100);
                        return (
                          <TableRow key={row.label} hover>
                            <TableCell sx={{ px: 0.5 }}>
                              <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.3 }}>
                                {row.label}
                              </Typography>
                              <LinearProgress variant="determinate" value={pct} sx={{ height: 3, borderRadius: 2 }} />
                            </TableCell>
                            <TableCell align="right" sx={{ px: 0.5, fontWeight: 700 }}>
                              {(row.sessions || 0).toLocaleString()}
                            </TableCell>
                            <TableCell align="right" sx={{ px: 0.5 }}>
                              <DeltaBadge value={row.deltaPct} />
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
            <Box sx={{ px: 2, py: 1, borderTop: "1px solid", borderColor: "divider", textAlign: "right" }}>
              <Button
                size="small"
                endIcon={<ArrowForwardIcon fontSize="small" />}
                href={`${ga4BaseUrl}/reports/reportinghub`}
                target="_blank"
                rel="noopener noreferrer"
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                View traffic
              </Button>
            </Box>
          </Card>
        </Box>
      )}

      {/* ============ DEVICE & AUDIENCE DISTRIBUTION DONUTS ============ */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1.5, fontSize: "1rem" }}>
              New vs Returning Users (GA4)
            </Typography>
            <AdminPieChart
              data={
                ga4.configured && !ga4.error
                  ? [
                      { name: "New Users", value: ga4.newUsers || 0 },
                      { name: "Returning Users", value: ga4.returningUsers || 0 },
                    ]
                  : []
              }
              emptyMessage="Connect GA4 to view new vs returning visitors."
            />
          </CardContent>
        </Card>

        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1.5, fontSize: "1rem" }}>
              Device Category (GA4)
            </Typography>
            <AdminPieChart
              data={(ga4.devices || []).map((d) => ({
                name: d.name.charAt(0).toUpperCase() + d.name.slice(1),
                value: d.value,
              }))}
              emptyMessage="No GA4 device data recorded yet."
            />
          </CardContent>
        </Card>

        <Card sx={{ borderRadius: 2.5 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1.5, fontSize: "1rem" }}>
              Device Class (Server Telemetry)
            </Typography>
            <AdminPieChart data={audienceData.deviceBreakdownFromServer || []} />
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
};
