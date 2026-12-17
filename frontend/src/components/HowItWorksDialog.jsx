import React from "react";
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Button,
  Typography,
} from "@mui/material";
import { tokens } from "../theme";

const STEPS = [
  {
    title: "1. Client creates the agreement",
    body: "The client sets the metric, the threshold, the duration and the payment, then deposits the payment into the contract escrow.",
  },
  {
    title: "2. Provider accepts and stakes",
    body: "The provider reviews the terms and deposits a stake. Once both deposits are in, the SLA becomes active and the clock starts.",
  },
  {
    title: "3. Oracle reports readings",
    body: "While the SLA is active, the oracle submits metric readings on-chain. A reading passes when it is greater than or equal to the threshold.",
  },
  {
    title: "4. The contract settles",
    body: "Three consecutive failing readings settle the escrow in favour of the client. If the period ends without a breach, the provider receives the full escrow.",
  },
];

export default function HowItWorksDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>How Parametric SLA works</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Every agreement is an escrow contract. The rules are fixed when the SLA is created, so neither
          party can change the terms or withhold funds after the fact.
        </Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          {STEPS.map((step) => (
            <Box
              key={step.title}
              sx={{
                p: 1.75,
                borderRadius: 2,
                backgroundColor: tokens.color.surfaceMuted,
                border: `1px solid ${tokens.color.border}`,
              }}
            >
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                {step.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {step.body}
              </Typography>
            </Box>
          ))}
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2 }}>
          A dispute can be opened by either party while the SLA is active. The arbitrator (the contract
          owner) resolves it on-chain.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="contained">
          Got it
        </Button>
      </DialogActions>
    </Dialog>
  );
}
