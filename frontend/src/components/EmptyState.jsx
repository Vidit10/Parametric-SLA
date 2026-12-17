import React from "react";
import { Box, Button, Card, Typography } from "@mui/material";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";

/**
 * First-use / empty state: explains what will appear here and offers the next action.
 */
export default function EmptyState({ icon, title, description, actionLabel, onAction, secondaryAction }) {
  return (
    <Card>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          px: 3,
          py: 6,
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 48,
            height: 48,
            borderRadius: "14px",
            backgroundColor: "rgba(79, 70, 229, 0.08)",
            color: "primary.main",
            mb: 2,
            "& svg": { fontSize: 24 },
          }}
        >
          {icon || <InboxOutlinedIcon />}
        </Box>
        <Typography variant="h6" sx={{ mb: 0.75 }}>
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: "52ch", mb: actionLabel ? 2.5 : 0 }}>
            {description}
          </Typography>
        )}
        {(actionLabel || secondaryAction) && (
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "center" }}>
            {actionLabel && (
              <Button variant="contained" onClick={onAction}>
                {actionLabel}
              </Button>
            )}
            {secondaryAction}
          </Box>
        )}
      </Box>
    </Card>
  );
}
