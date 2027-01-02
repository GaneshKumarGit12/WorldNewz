import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import DataObjectIcon from "@mui/icons-material/DataObject";
import {
  queryAdminNewsDataIo,
  resetAdminNewsDataIo,
} from "../../api/apiClient";
import type { NewsDataIoAdminQueryResponse } from "../../api/apiClient";
import { useToast } from "../../context/ToastContext";

interface NewsDataIoPanelProps {
  token: string;
  configInfo?: {
    provider?: string;
    endpoint?: string;
    configured?: boolean;
    authMethod?: string;
  };
  providerSnapshot?: {
    provider: string;
    status: string;
    totalCalls: number;
    successCount: number;
    errorCount: number;
    avgLatencyMs: number;
    lastStatusCode?: number | null;
    suspendedUntilUtc?: string | null;
  };
  onUnauthorized?: (err: unknown) => boolean;
  onRefreshHealth?: () => void;
}

const NEWSDATA_CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "top", label: "Top Headlines" },
  { value: "world", label: "World" },
  { value: "breaking", label: "Breaking" },
  { value: "politics", label: "Politics" },
  { value: "business", label: "Business" },
  { value: "technology", label: "Technology" },
  { value: "science", label: "Science" },
  { value: "health", label: "Health" },
  { value: "sports", label: "Sports" },
  { value: "entertainment", label: "Entertainment" },
  { value: "domestic", label: "Domestic / Local" },
  { value: "education", label: "Education" },
  { value: "environment", label: "Environment" },
  { value: "food", label: "Food" },
  { value: "lifestyle", label: "Lifestyle" },
  { value: "tourism", label: "Tourism / Travel" },
  { value: "crime", label: "Crime" },
  { value: "other", label: "Other" },
];

const LANGUAGES = [
  { value: "en", label: "English (en)" },
  { value: "hi", label: "Hindi (hi)" },
  { value: "te", label: "Telugu (te)" },
  { value: "ta", label: "Tamil (ta)" },
  { value: "es", label: "Spanish (es)" },
  { value: "fr", label: "French (fr)" },
  { value: "de", label: "German (de)" },
];

export const NewsDataIoPanel: React.FC<NewsDataIoPanelProps> = ({
  token,
  configInfo,
  providerSnapshot,
  onUnauthorized,
  onRefreshHealth,
}) => {
  const { showToast } = useToast();
  const [queryText, setQueryText] = useState("");
  const [category, setCategory] = useState("top");
  const [country, setCountry] = useState("in");
  const [language, setLanguage] = useState("en");
  const [size, setSize] = useState(5);

  const [running, setRunning] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resultTab, setResultTab] = useState(0); // 0: Articles, 1: Raw JSON
  const [result, setResult] = useState<NewsDataIoAdminQueryResponse | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);

  const isConfigured = configInfo?.configured ?? false;

  const runQuery = async (pageCursor?: string) => {
    setRunning(true);
    setQueryError(null);
    try {
      const res = await queryAdminNewsDataIo(token, {
        q: queryText.trim() || undefined,
        category: category || undefined,
        country: country.trim().toLowerCase() || undefined,
        language,
        size,
        page: pageCursor || undefined,
      });
      setResult(res.data);
      onRefreshHealth?.();
      showToast(
        `WorldNewzs Data IO returned ${res.data.articles?.length ?? 0} article(s) in ${res.data.latencyMs} ms.`,
        "success"
      );
    } catch (err: unknown) {
      if (onUnauthorized?.(err)) return;
      const axiosErr = err as {
        response?: { data?: NewsDataIoAdminQueryResponse & { error?: string } };
        message?: string;
      };
      const payload = axiosErr.response?.data;
      if (payload) {
        setResult(payload);
      }
      setQueryError(
        payload?.error || axiosErr.message || "Failed to execute WorldNewzs Data IO query."
      );
      onRefreshHealth?.();
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runQuery();
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await resetAdminNewsDataIo(token);
      showToast(res.data.message || "Suspension cleared.", "success");
      onRefreshHealth?.();
    } catch (err: unknown) {
      if (onUnauthorized?.(err)) return;
      showToast("Failed to reset WorldNewzs Data IO status.", "error");
    } finally {
      setResetting(false);
    }
  };

  const formattedRawJson =
    result?.rawJson !== undefined
      ? typeof result.rawJson === "string"
        ? result.rawJson
        : JSON.stringify(result.rawJson, null, 2)
      : "";

  const handleCopyJson = async () => {
    if (!formattedRawJson) return;
    try {
      await navigator.clipboard.writeText(formattedRawJson);
      showToast("Raw JSON copied to clipboard.", "success");
    } catch {
      showToast("Could not copy to clipboard.", "error");
    }
  };

  const statusLabel = providerSnapshot?.status ?? (isConfigured ? "Idle" : "Not Configured");
  const statusColor =
    statusLabel === "Healthy"
      ? "success"
      : statusLabel === "Suspended"
        ? "error"
        : statusLabel === "Degraded" || statusLabel === "Not Configured"
          ? "warning"
          : "default";

  return (
    <Card id="admin-worldnewzs-data-io-panel">
      <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <DataObjectIcon color="primary" />
            <Box>
              <Typography variant="h6" sx={{ lineHeight: 1.2, textTransform: "none" }}>
                WorldNewzs Data IO (NewsData.io v2)
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Endpoint: <code>{configInfo?.endpoint ?? "https://newsdata.io/api/2/news"}</code> · Auth:{" "}
                {configInfo?.authMethod ?? "X-ACCESS-KEY header (NEWSDATA_API_KEY)"}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            <Chip
              size="small"
              color={isConfigured ? "success" : "warning"}
              label={isConfigured ? "Key Configured" : "Key Missing"}
            />
            <Chip size="small" color={statusColor} variant="outlined" label={statusLabel} />
            <Button
              id="admin-dataio-reset-btn"
              size="small"
              variant="outlined"
              startIcon={<RestartAltIcon />}
              disabled={resetting}
              onClick={handleReset}
            >
              {resetting ? "Resetting..." : "Reset Status"}
            </Button>
          </Box>
        </Box>

        {!isConfigured && (
          <Alert severity="warning">
            Set <code>NEWSDATA_API_KEY</code> in the backend environment (<code>.env</code> locally or
            Render environment variables in production) and restart the API to enable WorldNewzs Data IO.
          </Alert>
        )}

        {providerSnapshot?.suspendedUntilUtc && (
          <Alert severity="error">
            Provider is currently suspended until{" "}
            <strong>{new Date(providerSnapshot.suspendedUntilUtc).toLocaleString()}</strong>. Click{" "}
            <strong>Reset Status</strong> once quota or credentials are ready.
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "1fr 1fr",
              md: "2fr 1.2fr 0.8fr 1fr 0.7fr auto",
            },
            gap: 1.25,
            alignItems: "center",
          }}
        >
          <TextField
            id="admin-dataio-query-input"
            label="Search Query (q)"
            placeholder="e.g. India AI OR economy"
            size="small"
            fullWidth
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
          />
          <FormControl size="small" fullWidth>
            <InputLabel id="admin-dataio-category-label">Category</InputLabel>
            <Select
              labelId="admin-dataio-category-label"
              id="admin-dataio-category-select"
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {NEWSDATA_CATEGORIES.map((c) => (
                <MenuItem key={c.value || "all"} value={c.value}>
                  {c.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            id="admin-dataio-country-input"
            label="Country"
            placeholder="in, us"
            size="small"
            fullWidth
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            inputProps={{ maxLength: 10 }}
          />
          <FormControl size="small" fullWidth>
            <InputLabel id="admin-dataio-lang-label">Language</InputLabel>
            <Select
              labelId="admin-dataio-lang-label"
              id="admin-dataio-lang-select"
              label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {LANGUAGES.map((l) => (
                <MenuItem key={l.value} value={l.value}>
                  {l.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            id="admin-dataio-size-input"
            label="Size"
            type="number"
            size="small"
            fullWidth
            value={size}
            onChange={(e) => setSize(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
            inputProps={{ min: 1, max: 10 }}
          />
          <Button
            id="admin-dataio-run-btn"
            type="submit"
            variant="contained"
            startIcon={running ? <CircularProgress size={16} color="inherit" /> : <PlayArrowIcon />}
            disabled={running || !isConfigured}
            sx={{ height: 40, whiteSpace: "nowrap" }}
          >
            {running ? "Running..." : "Run Query"}
          </Button>
        </Box>

        {queryError && <Alert severity="error">{queryError}</Alert>}

        {result && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1,
              }}
            >
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
                <Chip
                  size="small"
                  color={result.success ? "success" : "error"}
                  label={`HTTP ${result.statusCode ?? "ERR"}`}
                />
                <Chip size="small" variant="outlined" label={`${result.latencyMs} ms`} />
                {typeof result.totalResults === "number" && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={`${result.totalResults.toLocaleString()} total matches`}
                  />
                )}
              </Box>
              <Box sx={{ display: "flex", gap: 1 }}>
                {result.nextPage && (
                  <Button
                    id="admin-dataio-next-page-btn"
                    size="small"
                    variant="outlined"
                    endIcon={<NavigateNextIcon />}
                    disabled={running}
                    onClick={() => void runQuery(result.nextPage ?? undefined)}
                  >
                    Next Page
                  </Button>
                )}
                {formattedRawJson && (
                  <Tooltip title="Copy raw JSON response">
                    <Button
                      id="admin-dataio-copy-json-btn"
                      size="small"
                      variant="outlined"
                      startIcon={<ContentCopyIcon />}
                      onClick={() => void handleCopyJson()}
                    >
                      Copy JSON
                    </Button>
                  </Tooltip>
                )}
              </Box>
            </Box>

            {result.queryUrl && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontFamily: "monospace", wordBreak: "break-all" }}
              >
                GET {result.queryUrl}
              </Typography>
            )}

            <Tabs
              value={resultTab}
              onChange={(_, v) => setResultTab(v)}
              sx={{ borderBottom: "1px solid", borderColor: "divider" }}
            >
              <Tab
                id="admin-dataio-tab-articles"
                label={`Normalized Articles (${result.articles?.length ?? 0})`}
              />
              <Tab id="admin-dataio-tab-rawjson" label="Raw Query JSON" />
            </Tabs>

            {resultTab === 0 ? (
              (result.articles?.length ?? 0) === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No articles returned for this query.
                </Typography>
              ) : (
                <TableContainer sx={{ maxHeight: 420 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>Headline</TableCell>
                        <TableCell>Source</TableCell>
                        <TableCell>Published</TableCell>
                        <TableCell align="right">Link</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {result.articles!.map((article, idx) => (
                        <TableRow key={`${article.url ?? idx}-${idx}`}>
                          <TableCell sx={{ maxWidth: 420 }}>
                            <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start" }}>
                              {article.urlToImage && (
                                <Box
                                  component="img"
                                  src={article.urlToImage}
                                  alt={article.title ?? "Article thumbnail"}
                                  loading="lazy"
                                  sx={{
                                    width: 64,
                                    height: 40,
                                    objectFit: "cover",
                                    borderRadius: 1,
                                    flexShrink: 0,
                                    bgcolor: "action.hover",
                                  }}
                                />
                              )}
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {article.title}
                                </Typography>
                                {article.description && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{
                                      display: "-webkit-box",
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: "vertical",
                                      overflow: "hidden",
                                    }}
                                  >
                                    {article.description}
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                          </TableCell>
                          <TableCell>{article.source?.name ?? "—"}</TableCell>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {article.publishedAt
                              ? new Date(article.publishedAt).toLocaleString()
                              : "—"}
                          </TableCell>
                          <TableCell align="right">
                            {article.url && (
                              <Link
                                href={article.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Open original article"
                              >
                                <OpenInNewIcon fontSize="small" />
                              </Link>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )
            ) : (
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: "action.hover",
                  fontSize: "0.75rem",
                  fontFamily: "monospace",
                  maxHeight: 420,
                  overflow: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {formattedRawJson || "{}"}
              </Box>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};
