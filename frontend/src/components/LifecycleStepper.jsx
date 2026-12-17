import React from "react";
import { Box, Typography, useMediaQuery, useTheme } from "@mui/material";
import { tokens } from "../theme";

const STEPS = ["Created", "Funded", "Active", "Settled"];

const OUTCOME_LABELS = {
  BREACHED: "Breached",
  SUCCESS: "Paid to provider",
  RESOLVED: "Resolved",
  DECLINED: "Declined",
};

function resolveProgress(status) {
  const key = (status || "").toUpperCase();

  if (key === "CREATED") return { current: 0, terminal: false };
  if (key === "FUNDED") return { current: 1, terminal: false };
  if (key === "ACTIVE") return { current: 2, terminal: false };
  if (key === "DISPUTED") return { current: 3, terminal: false, label: "Disputed" };
  if (OUTCOME_LABELS[key]) return { current: 3, terminal: true, label: OUTCOME_LABELS[key] };

  return { current: 0, terminal: false };
}

/**
 * Compact visualisation of the SLA lifecycle: Created -> Funded -> Active -> Settled.
 */
export default function LifecycleStepper({ status, showLabels = true }) {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down("sm"));
  const { current, terminal, label } = resolveProgress(status);
  const stepLabels = STEPS.map((step, index) => (index === 3 && label ? label : step));

  return (
    <Box
      component="ol"
      aria-label="SLA lifecycle"
      sx={{ display: "flex", alignItems: "center", listStyle: "none", m: 0, p: 0, gap: 0 }}
    >
      {stepLabels.map((stepLabel, index) => {
        const isDone = index < current || (terminal && index <= current);
        const isCurrent = index === current && !terminal;
        const isTerminal = index === 3 && terminal;
        const color = isTerminal
          ? status === "BREACHED"
            ? tokens.color.error
            : status === "DECLINED"
              ? tokens.color.textMuted
              : tokens.color.success
          : isDone || isCurrent
            ? tokens.color.primary
            : tokens.color.borderStrong;
        const showThisLabel = showLabels && (!isCompact || isCurrent || isTerminal);

        return (
          <Box
            component="li"
            key={stepLabel}
            sx={{ display: "flex", alignItems: "center", flex: index < stepLabels.length - 1 ? 1 : "0 0 auto" }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
              <Box
                aria-hidden="true"
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  backgroundColor: isDone || isCurrent || isTerminal ? color : "transparent",
                  border: `2px solid ${color}`,
                  boxSizing: "border-box",
                  flexShrink: 0,
                }}
              />
              {showThisLabel && (
                <Typography
                  variant="caption"
                  sx={{
                    color: isDone || isCurrent || isTerminal ? "text.primary" : "text.secondary",
                    fontWeight: isCurrent || isTerminal ? 600 : 500,
                    whiteSpace: "nowrap",
                  }}
                >
                  {stepLabel}
                </Typography>
              )}
            </Box>
            {index < stepLabels.length - 1 && (
              <Box
                aria-hidden="true"
                sx={{
                  flex: 1,
                  height: 2,
                  minWidth: 12,
                  mx: isCompact ? 0.5 : 1,
                  borderRadius: 1,
                  backgroundColor: index < current ? tokens.color.primary : tokens.color.border,
                }}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
}
