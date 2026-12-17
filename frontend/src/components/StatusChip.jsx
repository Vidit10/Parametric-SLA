import React from "react";
import { Box } from "@mui/material";
import { tokens } from "../theme";

const STATUS_STYLES = {
  CREATED: { label: "Created", color: tokens.color.textSecondary, bg: "#eef0f4", dot: tokens.color.textMuted },
  FUNDED: { label: "Funded", color: tokens.color.info, bg: tokens.color.infoSoft, dot: tokens.color.info },
  ACTIVE: { label: "Active", color: tokens.color.success, bg: tokens.color.successSoft, dot: tokens.color.success },
  BREACHED: { label: "Breached", color: tokens.color.error, bg: tokens.color.errorSoft, dot: tokens.color.error },
  SUCCESS: { label: "Success", color: tokens.color.success, bg: tokens.color.successSoft, dot: tokens.color.success },
  DISPUTED: { label: "Disputed", color: tokens.color.warning, bg: tokens.color.warningSoft, dot: tokens.color.warning },
  RESOLVED: { label: "Resolved", color: tokens.color.secondary, bg: "#f1ecfe", dot: tokens.color.secondary },
  DECLINED: { label: "Declined", color: tokens.color.textSecondary, bg: "#eef0f4", dot: tokens.color.textMuted },
};

/**
 * Consistent status indicator: a soft pill with a colored dot and a text label,
 * so state is never conveyed by color alone.
 */
export default function StatusChip({ status, size = "small" }) {
  const key = (status || "").toUpperCase();
  const style = STATUS_STYLES[key] || {
    label: key || "Unknown",
    color: tokens.color.textSecondary,
    bg: "#eef0f4",
    dot: tokens.color.textMuted,
  };

  const compact = size === "small";

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        px: compact ? 1 : 1.25,
        py: compact ? 0.25 : 0.5,
        borderRadius: "999px",
        backgroundColor: style.bg,
        color: style.color,
        fontSize: compact ? "0.75rem" : "0.8125rem",
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      <Box
        component="span"
        aria-hidden="true"
        sx={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: style.dot, flexShrink: 0 }}
      />
      {style.label}
    </Box>
  );
}
