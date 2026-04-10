import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Typography,
  CircularProgress,
  Alert,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";

export default function AdminAnalytics() {
  const navigate = useNavigate();
  const { role } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    totalSLAs: 0,
    activeSLAs: 0,
    breachedSLAs: 0,
    totalVolume: 0,
    avgComplianceRate: 0,
    topMetrics: [],
    slasByStatus: {},
  });

  useEffect(() => {
    if (role !== "admin") {
      navigate("/dashboard");
      return;
    }

    // Simulate loading analytics data
    setTimeout(() => {
      setAnalytics({
        totalSLAs: 42,
        activeSLAs: 28,
        breachedSLAs: 5,
        totalVolume: "245.8 ETH",
        avgComplianceRate: 94.2,
        topMetrics: [
          { name: "Uptime", count: 18 },
          { name: "Latency", count: 12 },
          { name: "Error Rate", count: 8 },
          { name: "Throughput", count: 4 },
        ],
        slasByStatus: {
          CREATED: 5,
          FUNDED: 8,
          ACTIVE: 22,
          BREACHED: 5,
          SUCCESS: 2,
        },
      });
      setLoading(false);
    }, 1000);
  }, [role, navigate]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        📊 Analytics Dashboard
      </Typography>

      {/* Key Metrics */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" gutterBottom>
                Total SLAs
              </Typography>
              <Typography variant="h4">{analytics.totalSLAs}</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" gutterBottom>
                Active SLAs
              </Typography>
              <Typography variant="h4" sx={{ color: "success.main" }}>
                {analytics.activeSLAs}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" gutterBottom>
                Breached SLAs
              </Typography>
              <Typography variant="h4" sx={{ color: "error.main" }}>
                {analytics.breachedSLAs}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography color="textSecondary" gutterBottom>
                Avg Compliance
              </Typography>
              <Typography variant="h4" sx={{ color: "info.main" }}>
                {analytics.avgComplianceRate}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardHeader title="SLAs by Status" />
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "center" }}>
                <Typography variant="body2" color="textSecondary">
                  Status Distribution Chart
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardHeader title="Top Metrics" />
            <CardContent>
              {analytics.topMetrics.map((metric, idx) => (
                <Box
                  key={idx}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    mb: 1,
                    pb: 1,
                    borderBottom: idx < analytics.topMetrics.length - 1 ? "1px solid #eee" : "none",
                  }}
                >
                  <Typography>{metric.name}</Typography>
                  <Typography sx={{ fontWeight: 600 }}>{metric.count} SLAs</Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
