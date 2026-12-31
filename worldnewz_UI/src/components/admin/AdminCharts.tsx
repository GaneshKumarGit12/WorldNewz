import React from "react";
import { Box, Typography, Alert, useTheme } from "@mui/material";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { getAdminChartPalette } from "./adminTheme";

const ChartEmpty: React.FC<{ message: string; height?: number }> = ({ message, height = 250 }) => (
  <Box
    sx={{
      height,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      px: 2,
      textAlign: "center",
      borderRadius: 2,
      border: "1px dashed",
      borderColor: "divider",
    }}
  >
    <Typography variant="body2" color="text.secondary">
      {message}
    </Typography>
  </Box>
);

export const AdminBarChart: React.FC<{
  data: any[];
  xKey: string;
  yKey: string;
  yLabel?: string;
  colorIndex?: number;
  height?: number;
  emptyMessage?: string;
}> = ({ data, xKey, yKey, yLabel = "Count", colorIndex = 0, height = 260, emptyMessage = "No live data recorded yet." }) => {
  const theme = useTheme();
  const palette = getAdminChartPalette(theme.palette.mode);

  if (!data || data.length === 0) return <ChartEmpty message={emptyMessage} height={height} />;

  return (
    <Box sx={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
          <XAxis
            dataKey={xKey}
            tick={{ fill: palette.axis, fontSize: 11 }}
            angle={data.length > 6 ? -20 : 0}
            textAnchor={data.length > 6 ? "end" : "middle"}
            interval={0}
          />
          <YAxis tick={{ fill: palette.axis, fontSize: 11 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: palette.tooltipBg,
              borderColor: palette.tooltipBorder,
              color: palette.tooltipText,
              borderRadius: 8,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: palette.axis }} />
          <Bar dataKey={yKey} name={yLabel} fill={palette.series[colorIndex % palette.series.length]} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
};

export const AdminLineChart: React.FC<{
  data: any[];
  xKey: string;
  lines: Array<{ key: string; label: string; colorIndex?: number }>;
  height?: number;
  emptyMessage?: string;
}> = ({ data, xKey, lines, height = 260, emptyMessage = "No live time-series data recorded yet." }) => {
  const theme = useTheme();
  const palette = getAdminChartPalette(theme.palette.mode);

  if (!data || data.length === 0) return <ChartEmpty message={emptyMessage} height={height} />;

  return (
    <Box sx={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
          <XAxis dataKey={xKey} tick={{ fill: palette.axis, fontSize: 11 }} />
          <YAxis tick={{ fill: palette.axis, fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: palette.tooltipBg,
              borderColor: palette.tooltipBorder,
              color: palette.tooltipText,
              borderRadius: 8,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {lines.map((line, idx) => (
            <Line
              key={line.key}
              type="monotone"
              dataKey={line.key}
              name={line.label}
              stroke={palette.series[(line.colorIndex ?? idx) % palette.series.length]}
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};

export const AdminPieChart: React.FC<{
  data: Array<{ name: string; value: number }>;
  height?: number;
  emptyMessage?: string;
}> = ({ data, height = 260, emptyMessage = "No distribution data recorded yet." }) => {
  const theme = useTheme();
  const palette = getAdminChartPalette(theme.palette.mode);
  const filtered = (data || []).filter((d) => d.value > 0);

  if (filtered.length === 0) return <ChartEmpty message={emptyMessage} height={height} />;

  return (
    <Box sx={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={filtered}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={88}
            paddingAngle={2}
          >
            {filtered.map((_, idx) => (
              <Cell key={idx} fill={palette.series[idx % palette.series.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: palette.tooltipBg,
              borderColor: palette.tooltipBorder,
              color: palette.tooltipText,
              borderRadius: 8,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </Box>
  );
};

export const AdminSeoXYChart: React.FC<{
  data: Array<{ date: string; clicks: number; impressions: number }>;
  height?: number;
}> = ({ data, height = 280 }) => {
  const theme = useTheme();
  const palette = getAdminChartPalette(theme.palette.mode);

  if (!data || data.length === 0) {
    return (
      <ChartEmpty
        message="No Search Console time-series data available yet."
        height={height}
      />
    );
  }

  return (
    <Box sx={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
          <XAxis dataKey="date" tick={{ fill: palette.axis, fontSize: 11 }} />
          <YAxis yAxisId="left" tick={{ fill: palette.primary, fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: palette.secondary, fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: palette.tooltipBg,
              borderColor: palette.tooltipBorder,
              color: palette.tooltipText,
              borderRadius: 8,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="right" dataKey="impressions" name="Impressions" fill={palette.secondary} opacity={0.65} radius={[4, 4, 0, 0]} />
          <Line yAxisId="left" type="monotone" dataKey="clicks" name="Clicks" stroke={palette.primary} strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  );
};

export const IntegrationNotConnectedAlert: React.FC<{
  title: string;
  message: string;
  requiredEnvVars?: string[];
}> = ({ title, message, requiredEnvVars }) => (
  <Alert severity="info" variant="outlined" sx={{ borderRadius: 2 }}>
    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.25 }}>
      {title} — Not Connected
    </Typography>
    <Typography variant="body2" color="text.secondary">
      {message}
      {requiredEnvVars && requiredEnvVars.length > 0 && (
        <> Required env vars in gitignored <code>.env</code>: <code>{requiredEnvVars.join(", ")}</code>.</>
      )}
    </Typography>
  </Alert>
);
