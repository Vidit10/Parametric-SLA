import React, { useMemo, useState } from "react";
import { Box, Button, Card, CardContent, IconButton, LinearProgress, Typography } from "@mui/material";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { tokens } from "../theme";

const SETTLED = ["SUCCESS", "BREACHED", "RESOLVED"];
const ACCEPTED = ["ACTIVE", "DISPUTED", ...SETTLED];

/**
 * First-run checklist for clients. Progress is derived from real SLA data and
 * the dismissal is remembered per wallet.
 */
export default function OnboardingChecklist({ slas, walletAddress, onCreate }) {
  const storageKey = `onboarding-dismissed:v1:${(walletAddress || "anon").toLowerCase()}`;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "true";
    } catch {
      return false;
    }
  });

  const steps = useMemo(() => {
    const statuses = slas.map((sla) => (sla.status || "").toUpperCase());
    return [
      { label: "Connect your wallet", done: true },
      { label: "Create your first SLA", done: slas.length > 0 },
      { label: "Provider accepts and stakes", done: statuses.some((s) => ACCEPTED.includes(s)) },
      { label: "First settlement completes", done: statuses.some((s) => SETTLED.includes(s)) },
    ];
  }, [slas]);

  const completed = steps.filter((step) => step.done).length;
  const progress = Math.round((completed / steps.length) * 100);

  if (dismissed || completed === steps.length) {
    return null;
  }

  const dismiss = () => {
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      // Storage may be unavailable; dismissal still applies for this session.
    }
    setDismissed(true);
  };

  return (
    <Card sx={{ mb: 3, backgroundColor: tokens.color.surface }}>
      <CardContent>
        <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2 }}>
          <Box>
            <Typography variant="h6">Get started with your first SLA</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Four steps from agreement to automatic settlement.
            </Typography>
          </Box>
          <IconButton aria-label="Dismiss checklist" size="small" onClick={dismiss}>
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 2, mb: 1.5 }}>
          <LinearProgress variant="determinate" value={progress} sx={{ flex: 1 }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {completed}/{steps.length}
          </Typography>
        </Box>

        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}>
          {steps.map((step) => (
            <Box
              component="li"
              key={step.label}
              sx={{ display: "flex", alignItems: "center", gap: 1, color: step.done ? "text.secondary" : "text.primary" }}
            >
              {step.done ? (
                <CheckCircleRoundedIcon sx={{ fontSize: 18, color: tokens.color.success }} />
              ) : (
                <RadioButtonUncheckedRoundedIcon sx={{ fontSize: 18, color: tokens.color.textMuted }} />
              )}
              <Typography
                variant="body2"
                sx={{ textDecoration: step.done ? "line-through" : "none", fontWeight: step.done ? 400 : 500 }}
              >
                {step.label}
              </Typography>
            </Box>
          ))}
        </Box>

        {!steps[1].done && (
          <Button variant="contained" size="small" onClick={onCreate} sx={{ mt: 2 }}>
            Create your first SLA
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
