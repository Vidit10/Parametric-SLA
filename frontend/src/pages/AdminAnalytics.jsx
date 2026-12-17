import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Card, CardContent, CardHeader, Container, Grid, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import TimelineOutlinedIcon from "@mui/icons-material/TimelineOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import useAuthStore from "../store/authStore";
import apiService from "../services/apiService";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import StatusChip from "../components/StatusChip";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { StatRowSkeleton } from "../components/LoadingState";

export default function AdminAnalytics() {
  const navigate = useNavigate();
  const { role, token } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [slas, setSLAs] = useState([]);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const result = await apiService.getAllSLAs(token);
      setSLAs(result.slas || []);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (role !== "admin") {
      navigate("/dashboard");
      return;
    }
    load();
  }, [role, navigate, load]);

  const analytics = useMemo(() => {
    const byStatus = {};
    const metricCounts = {};
    let totalVolume = 0;

    slas.forEach((sla) => {
      const status = (sla.status || "UNKNOWN").toUpperCase();
      byStatus[status] = (byStatus[status] || 0) + 1;
      metricCounts[sla.metric_name] = (metricCounts[sla.metric_name] || 0) + 1;
      totalVolume += Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0);
    });

    const completed = byStatus.SUCCESS || 0;
    const breached = byStatus.BREACHED || 0;
    const settled = completed + breached;
    const successRate = settled > 0 ? Math.round((completed / settled) * 100) : null;

    const topMetrics = Object.entries(metricCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalSLAs: slas.length,
      activeSLAs: byStatus.ACTIVE || 0,
      breachedSLAs: breached,
      totalVolume,
      successRate,
      topMetrics,
      byStatus,
    };
  }, [slas]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="Analytics"
        description="Distribution of SLAs by state, the most used metrics and the total escrow volume."
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {loading ? (
        <StatRowSkeleton />
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Total SLAs" value={analytics.totalSLAs} icon={<AssignmentOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Active SLAs" value={analytics.activeSLAs} icon={<TimelineOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Breached SLAs" value={analytics.breachedSLAs} icon={<WarningAmberOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Provider success rate"
                value={analytics.successRate === null ? "—" : `${analytics.successRate}%`}
                hint={analytics.successRate === null ? "No settled SLAs yet" : "Completed vs breached"}
                icon={<CheckCircleOutlineIcon />}
              />
            </Grid>
          </Grid>

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: "100%" }}>
                <CardHeader title="SLAs by status" />
                <CardContent>
                  {Object.keys(analytics.byStatus).length === 0 ? (
                    <EmptyState title="No data yet" description="Status distribution appears once SLAs exist." />
                  ) : (
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
                      {Object.entries(analytics.byStatus).map(([status, count]) => (
                        <Box key={status} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <StatusChip status={status} />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {count}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card sx={{ height: "100%" }}>
                <CardHeader title="Top metrics" />
                <CardContent>
                  {analytics.topMetrics.length === 0 ? (
                    <EmptyState title="No data yet" description="Metric usage appears once SLAs exist." />
                  ) : (
                    analytics.topMetrics.map((metric, idx) => (
                      <Box
                        key={metric.name}
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          py: 1,
                          borderBottom: idx < analytics.topMetrics.length - 1 ? "1px solid" : "none",
                          borderColor: "divider",
                        }}
                      >
                        <Typography variant="body2">{metric.name}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {metric.count} {metric.count === 1 ? "SLA" : "SLAs"}
                        </Typography>
                      </Box>
                    ))
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}
    </Container>
  );
}
