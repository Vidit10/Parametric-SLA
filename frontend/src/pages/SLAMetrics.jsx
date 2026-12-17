import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Container,
  Grid,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useWebSocket } from "../hooks/useWebSocket";
import useAuthStore from "../store/authStore";
import apiService from "../services/apiService";
import { formatDateTime } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import StatusChip from "../components/StatusChip";
import LifecycleStepper from "../components/LifecycleStepper";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { StatRowSkeleton, TableSkeleton } from "../components/LoadingState";
import { tokens } from "../theme";

const toMetricRow = (metric, threshold) => {
  const value = Number(metric.metric_value ?? metric.value ?? 0);
  const passes =
    typeof metric.passes_threshold === "boolean" ? metric.passes_threshold : value >= Number(threshold);

  return {
    id: metric.id ?? `${metric.metric_timestamp || metric.timestamp}-${value}`,
    timestamp: metric.metric_timestamp || metric.timestamp,
    value,
    status: passes ? "PASS" : "FAIL",
  };
};

export default function SLAMetrics() {
  const { slaAddress } = useParams();
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const [slaData, setSlaData] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const ws = useWebSocket();

  const loadSLAMetrics = useCallback(async () => {
    if (!token || !slaAddress) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [detailsResponse, metricsResponse] = await Promise.all([
        apiService.getSLA(token, slaAddress),
        apiService.getSLAMetrics(slaAddress, 100),
      ]);

      const sla = detailsResponse.sla;
      setSlaData({
        address: sla.sla_address,
        client: sla.client_address,
        provider: sla.provider_address,
        metric: sla.metric_name || "SLA metric",
        threshold: Number(sla.threshold || 0),
        payment: Number(sla.payment_amount || 0),
        stake: Number(sla.provider_stake || 0),
        status: sla.status || "CREATED",
        createdAt: sla.created_at,
      });

      setMetrics((metricsResponse.metrics || []).map((m) => toMetricRow(m, sla.threshold)));
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load SLA metrics");
    } finally {
      setLoading(false);
    }
  }, [slaAddress, token]);

  useEffect(() => {
    loadSLAMetrics();
  }, [loadSLAMetrics]);

  useEffect(() => {
    if (!ws.connected || !slaAddress) {
      return undefined;
    }

    ws.subscribeToSLA(slaAddress, slaData?.client || "user");

    const unsubscribeMetric = ws.subscribe("METRIC_UPDATE", (message) => {
      if (message.slaAddress === slaAddress && message.metric) {
        setMetrics((prev) => [toMetricRow(message.metric, slaData?.threshold), ...prev].slice(0, 100));
      }
    });

    const unsubscribeStatus = ws.subscribe("SLA_STATUS_CHANGED", (message) => {
      if (message.slaAddress === slaAddress) {
        setSlaData((prev) => (prev ? { ...prev, status: message.newStatus } : prev));
      }
    });

    return () => {
      unsubscribeMetric();
      unsubscribeStatus();
      ws.unsubscribeFromSLA(slaAddress);
    };
  }, [ws.connected, slaAddress, slaData?.client, slaData?.threshold, ws]);

  const stats = useMemo(() => {
    if (!metrics.length) {
      return { avg: 0, min: 0, max: 0, pass: 0, fail: 0, compliance: 0 };
    }
    const values = metrics.map((m) => m.value);
    const passCount = metrics.filter((m) => m.status === "PASS").length;
    return {
      avg: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
      min: Math.min(...values),
      max: Math.max(...values),
      pass: passCount,
      fail: metrics.length - passCount,
      compliance: Math.round((passCount / metrics.length) * 100),
    };
  }, [metrics]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <Button
        size="small"
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/sla-list")}
        sx={{ mb: 1.5, px: 0 }}
      >
        Back to my SLAs
      </Button>

      <PageHeader
        title={slaData?.metric || "SLA metrics"}
        description={
          slaData
            ? `A reading passes when it is at or above ${slaData.threshold}. Three consecutive failing readings settle the SLA for the client.`
            : undefined
        }
        actions={
          <>
            {slaData && <StatusChip status={slaData.status} size="medium" />}
            <Chip
              size="small"
              variant="outlined"
              label={ws.connected ? "Live updates on" : "Live updates off"}
              sx={{ alignSelf: "center" }}
            />
            <Button variant="outlined" onClick={() => navigate(`/sla/${slaAddress}/settlement`)}>
              Settlement
            </Button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={loadSLAMetrics} />}

      {loading ? (
        <>
          <StatRowSkeleton />
          <TableSkeleton rows={6} />
        </>
      ) : (
        <>
          {slaData && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <LifecycleStepper status={slaData.status} />
              </CardContent>
            </Card>
          )}

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Average reading" value={stats.avg} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Min / max" value={`${stats.min} / ${stats.max}`} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ height: "100%" }}>
                <CardContent>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                    Pass rate
                  </Typography>
                  <Typography variant="h5" sx={{ mt: 0.25, mb: 1 }}>
                    {stats.compliance}%
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={stats.compliance}
                    color={stats.compliance >= 80 ? "success" : "warning"}
                  />
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Readings"
                value={metrics.length}
                hint={`${stats.pass} pass · ${stats.fail} fail`}
              />
            </Grid>
          </Grid>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: "100%" }}>
                <CardHeader title="Terms" />
                <CardContent>
                  <Grid container spacing={1.5}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Threshold
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {slaData?.threshold}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Created
                      </Typography>
                      <Typography variant="body2">{formatDateTime(slaData?.createdAt)}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Client payment
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {slaData?.payment} ETH
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Provider stake
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {slaData?.stake} ETH
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: "100%" }}>
                <CardHeader title="Parties" />
                <CardContent>
                  <Typography variant="caption" color="text.secondary">
                    Client
                  </Typography>
                  <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all", mb: 1.5 }}>
                    {slaData?.client}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Provider
                  </Typography>
                  <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                    {slaData?.provider}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card>
            <CardHeader title="Recent readings" subheader="Newest first" />
            {metrics.length === 0 ? (
              <CardContent>
                <EmptyState
                  title="No readings yet"
                  description="The oracle submits a reading on every interval while the SLA is active. Readings appear here as soon as they are recorded."
                />
              </CardContent>
            ) : (
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Timestamp</TableCell>
                      <TableCell align="right">Value</TableCell>
                      <TableCell align="center">Result</TableCell>
                      <TableCell align="right">Vs threshold</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {metrics.map((metric) => (
                      <TableRow key={metric.id} hover>
                        <TableCell>{formatDateTime(metric.timestamp)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {metric.value}
                        </TableCell>
                        <TableCell align="center">
                          <Box
                            component="span"
                            sx={{
                              display: "inline-flex",
                              px: 1,
                              py: 0.25,
                              borderRadius: "999px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              backgroundColor:
                                metric.status === "PASS" ? tokens.color.successSoft : tokens.color.errorSoft,
                              color: metric.status === "PASS" ? tokens.color.success : tokens.color.error,
                            }}
                          >
                            {metric.status === "PASS" ? "Pass" : "Fail"}
                          </Box>
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            color: metric.status === "PASS" ? tokens.color.success : tokens.color.error,
                            fontWeight: 600,
                          }}
                        >
                          {metric.status === "PASS"
                            ? "OK"
                            : `${slaData?.threshold - metric.value} below threshold`}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>
        </>
      )}
    </Container>
  );
}
