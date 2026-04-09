import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Typography,
  CircularProgress,
  Alert,
  Chip,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";
import { useParams } from "react-router-dom";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import AssignmentIcon from "@mui/icons-material/Assignment";
import { useWebSocket } from "../hooks/useWebSocket";

export default function SLAMetrics() {
  const { slaAddress } = useParams();
  const [slaData, setSLAData] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const wsHookRef = useRef(null);

  // Initialize WebSocket
  const ws = useWebSocket("ws://localhost:3001");
  wsHookRef.current = ws;

  useEffect(() => {
    loadSLAMetrics();
    
    // Subscribe to SLA via WebSocket for real-time updates
    if (ws.isConnected()) {
      ws.subscribeToSLA(slaAddress, localStorage.getItem("userId") || "user");
    }

    // Listen for real-time metric updates
    const unsubscribe = ws.subscribe("METRIC_UPDATE", (message) => {
      if (message.slaAddress === slaAddress) {
        setMetrics(prev => [message.metric, ...prev].slice(0, 100));
      }
    });

    // Listen for SLA status changes
    const unsubscribeStatus = ws.subscribe("SLA_STATUS_CHANGED", (message) => {
      if (message.slaAddress === slaAddress) {
        setSLAData(prev => ({
          ...prev,
          status: message.newStatus,
        }));
      }
    });

    // Listen for breach alerts
    const unsubscribeBreach = ws.subscribe("SLA_BREACH", (message) => {
      if (message.slaAddress === slaAddress) {
        setError(`⚠️ SLA BREACH: ${message.breachData.reason}`);
      }
    });

    // Fallback polling every 5 seconds if WebSocket not available
    const interval = setInterval(loadSLAMetrics, 5000);

    return () => {
      clearInterval(interval);
      unsubscribe();
      unsubscribeStatus();
      unsubscribeBreach();
      ws.unsubscribeFromSLA(slaAddress);
    };
  }, [slaAddress, ws]);

  const loadSLAMetrics = async () => {
    try {
      setLoading(true);

      // Mock SLA data
      const mockSLA = {
        id: 1,
        address: slaAddress || "0x5555...",
        client: "0xf39Fd...",
        provider: "0x70997...",
        metric: "API Response Time",
        unit: "ms",
        threshold: 200,
        payment: 10,
        stake: 5,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - 86400000),
        acceptedAt: new Date(Date.now() - 82800000),
        successCriteria: "Average response time < 200ms",
      };

      // Mock metrics data
      const mockMetrics = [
        {
          id: 1,
          timestamp: new Date(Date.now() - 600000),
          value: 150,
          status: "PASS",
        },
        {
          id: 2,
          timestamp: new Date(Date.now() - 540000),
          value: 180,
          status: "PASS",
        },
        {
          id: 3,
          timestamp: new Date(Date.now() - 480000),
          value: 195,
          status: "PASS",
        },
        {
          id: 4,
          timestamp: new Date(Date.now() - 420000),
          value: 210,
          status: "FAIL",
        },
        {
          id: 5,
          timestamp: new Date(Date.now() - 360000),
          value: 205,
          status: "FAIL",
        },
        {
          id: 6,
          timestamp: new Date(Date.now() - 300000),
          value: 190,
          status: "PASS",
        },
        {
          id: 7,
          timestamp: new Date(Date.now() - 240000),
          value: 175,
          status: "PASS",
        },
        {
          id: 8,
          timestamp: new Date(Date.now() - 180000),
          value: 160,
          status: "PASS",
        },
        {
          id: 9,
          timestamp: new Date(Date.now() - 120000),
          value: 185,
          status: "PASS",
        },
        {
          id: 10,
          timestamp: new Date(Date.now() - 60000),
          value: 198,
          status: "PASS",
        },
      ];

      setSLAData(mockSLA);
      setMetrics(mockMetrics);
      setError(null);
    } catch (err) {
      console.error("Failed to load SLA metrics:", err);
      setError("Failed to load SLA metrics");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    return status === "PASS" ? "success" : "error";
  };

  const calculateStats = () => {
    if (!metrics.length) return { avg: 0, min: 0, max: 0, pass: 0, fail: 0 };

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
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  const stats = calculateStats();

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 1 }}>
          {slaData?.metric}
        </Typography>
        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
          <Chip
            label={slaData?.status}
            color={slaData?.status === "ACTIVE" ? "success" : "default"}
            variant="outlined"
          />
          <Chip
            icon={<AssignmentIcon />}
            label={`Threshold: ${slaData?.threshold}${slaData?.unit}`}
            variant="outlined"
          />
        </Box>
      </Box>

      {/* Key Stats */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" variant="body2">
                Average
              </Typography>
              <Typography variant="h5" sx={{ mt: 1 }}>
                {stats.avg}
              </Typography>
              <Typography color="textSecondary" variant="caption">
                {slaData?.unit}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" variant="body2">
                Min / Max
              </Typography>
              <Typography variant="h5" sx={{ mt: 1 }}>
                {stats.min} / {stats.max}
              </Typography>
              <Typography color="textSecondary" variant="caption">
                {slaData?.unit}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" variant="body2">
                Pass Rate
              </Typography>
              <Typography
                variant="h5"
                sx={{ mt: 1, color: "success.main", fontWeight: 700 }}
              >
                {stats.compliance}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={stats.compliance}
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" variant="body2">
                Status
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography
                  variant="body2"
                  sx={{ color: "success.main", fontWeight: 700 }}
                >
                  {stats.pass} Pass
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ color: "error.main", fontWeight: 700 }}
                >
                  {stats.fail} Fail
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* SLA Details */}
      <Card sx={{ mb: 4 }}>
        <CardHeader title="SLA Details" />
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="textSecondary">
                <strong>Success Criteria:</strong> {slaData?.successCriteria}
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                <strong>Payment:</strong> {slaData?.payment} ETH
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                <strong>Provider Stake:</strong> {slaData?.stake} ETH
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="textSecondary">
                <strong>Created:</strong>{" "}
                {new Date(slaData?.createdAt).toLocaleString()}
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                <strong>Accepted:</strong>{" "}
                {new Date(slaData?.acceptedAt).toLocaleString()}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Metrics History */}
      <Card>
        <CardHeader title="Recent Metrics" />
        <TableContainer component={Paper} sx={{ boxShadow: "none" }}>
          <Table>
            <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell align="right">Value</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="right">Vs Threshold</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {metrics
                .slice()
                .reverse()
                .map((metric) => (
                  <TableRow key={metric.id}>
                    <TableCell>
                      {new Date(metric.timestamp).toLocaleTimeString()}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {metric.value} {slaData?.unit}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={metric.status}
                        size="small"
                        color={getStatusColor(metric.status)}
                        icon={
                          metric.status === "PASS" ? (
                            <TrendingDownIcon sx={{ fontSize: 16 }} />
                          ) : (
                            <TrendingUpIcon sx={{ fontSize: 16 }} />
                          )
                        }
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        variant="body2"
                        sx={{
                          color:
                            metric.value <= slaData?.threshold
                              ? "success.main"
                              : "error.main",
                          fontWeight: 600,
                        }}
                      >
                        {metric.value <= slaData?.threshold
                          ? "✓ OK"
                          : `✕ ${metric.value - slaData?.threshold} over`}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
