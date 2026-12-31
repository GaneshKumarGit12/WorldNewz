import React from "react";
import { Card, CardContent, Box, Typography, Chip, Tooltip } from "@mui/material";

export interface AdminKpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color?: "primary" | "secondary" | "success" | "warning" | "error";
  badge?: string;
  tooltip?: string;
}

export const AdminKpiCard: React.FC<AdminKpiCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  color = "primary",
  badge,
  tooltip,
}) => {
  const card = (
    <Card sx={{ height: "100%", transition: "transform 0.15s ease, border-color 0.15s ease", "&:hover": { borderColor: `${color}.main` } }}>
      <CardContent sx={{ p: 2.25, "&:last-child": { pb: 2.25 } }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1.5, mb: 1.5 }}>
          <Box
            sx={{
              p: 1,
              borderRadius: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(59, 130, 246, 0.14)"
                  : "rgba(37, 99, 235, 0.08)",
              color: `${color}.main`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {icon}
          </Box>
          {badge && (
            <Chip
              label={badge}
              size="small"
              color={color}
              variant="outlined"
              sx={{ height: 22, fontSize: "0.7rem" }}
            />
          )}
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          {title}
        </Typography>
        <Typography variant="h4" sx={{ mt: 0.25, fontSize: { xs: "1.45rem", sm: "1.7rem" }, color: "text.primary" }}>
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  return tooltip ? <Tooltip title={tooltip} arrow placement="top">{card}</Tooltip> : card;
};
