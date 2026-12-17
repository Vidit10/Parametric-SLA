import React from "react";
import { Box, Card, CardContent, Grid, Skeleton } from "@mui/material";

/**
 * Skeleton placeholders for dashboard-style pages (stat row + content cards).
 */
export function StatRowSkeleton({ count = 4 }) {
  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      {Array.from({ length: count }).map((_, index) => (
        <Grid item xs={12} sm={6} md={3} key={index}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="55%" height={18} />
              <Skeleton variant="text" width="35%" height={34} sx={{ mt: 0.5 }} />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

export function CardListSkeleton({ count = 4, height = 150 }) {
  return (
    <Grid container spacing={2}>
      {Array.from({ length: count }).map((_, index) => (
        <Grid item xs={12} md={6} key={index}>
          <Card>
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1.5 }}>
                <Skeleton variant="text" width="40%" height={24} />
                <Skeleton variant="rounded" width={72} height={24} />
              </Box>
              <Skeleton variant="rounded" height={height - 96} />
              <Skeleton variant="text" width="60%" height={18} sx={{ mt: 1.5 }} />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <Card>
      <CardContent>
        <Skeleton variant="text" width="30%" height={24} sx={{ mb: 2 }} />
        {Array.from({ length: rows }).map((_, index) => (
          <Skeleton key={index} variant="rounded" height={40} sx={{ mb: 1 }} />
        ))}
      </CardContent>
    </Card>
  );
}

export default function LoadingState({ label = "Loading" }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }} aria-busy="true" aria-label={label}>
      <StatRowSkeleton />
      <CardListSkeleton />
    </Box>
  );
}
