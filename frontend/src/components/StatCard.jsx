import React from "react";
import { Box, Card, CardContent, Typography } from "@mui/material";
import { tokens } from "../theme";

/**
 * Compact metric tile: label, value, optional hint and icon.
 */
export default function StatCard({ label, value, hint, icon, accent = tokens.color.primary }) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
        {icon && (
          <Box
            aria-hidden="true"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              height: 36,
              borderRadius: "10px",
              backgroundColor: "rgba(79, 70, 229, 0.08)",
              color: accent,
              flexShrink: 0,
              "& svg": { fontSize: 20 },
            }}
          >
            {icon}
          </Box>
        )}
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", fontWeight: 500 }}>
            {label}
          </Typography>
          <Typography variant="h5" sx={{ mt: 0.25, lineHeight: 1.2 }}>
            {value}
          </Typography>
          {hint && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25 }}>
              {hint}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
