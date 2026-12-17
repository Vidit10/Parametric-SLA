import React from "react";
import { Alert, AlertTitle, Box, Button } from "@mui/material";

/**
 * Actionable error block: what failed and a way to retry.
 */
export default function ErrorState({ title = "Something went wrong", message, onRetry, retryLabel = "Try again" }) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : undefined
      }
    >
      <AlertTitle sx={{ fontSize: "0.875rem", fontWeight: 600 }}>{title}</AlertTitle>
      {message && <Box sx={{ fontSize: "0.8125rem" }}>{message}</Box>}
    </Alert>
  );
}
