import React from "react";
import {
  Container,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Box,
  Chip,
  LinearProgress,
  styled,
  Alert,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import AssignmentIcon from "@mui/icons-material/Assignment";
import TimelapseIcon from "@mui/icons-material/Timelapse";

const StyledCard = styled(Card)(({ theme }) => ({
  borderRadius: "12px",
  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
  transition: "all 0.3s ease",
  height: "100%",
  "&:hover": {
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
    transform: "translateY(-4px)",
  },
}));

const StatBox = styled(Box)(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(2),
  padding: theme.spacing(2),
  borderRadius: "8px",
  backgroundColor: "#f5f5f5",
  "& .stat-icon": {
    fontSize: "32px",
    color: theme.palette.primary.main,
  },
}));

function ClientDashboard() {
  const navigate = useNavigate();
  const { user, role } = useAuthStore();

  const myActiveSLAs = [
    {
      id: 1,
      metric: "Uptime",
      threshold: 95,
      current: 98,
      status: "active",
      provider: "Provider X",
      payment: "5 ETH",
      daysLeft: 25,
    },
    {
      id: 2,
      metric: "Temperature",
      threshold: 30,
      current: 28,
      status: "active",
      provider: "Provider Y",
      payment: "3 ETH",
      daysLeft: 12,
    },
    {
      id: 3,
      metric: "Latency",
      threshold: 50,
      current: 45,
      status: "success",
      provider: "Provider Z",
      payment: "4 ETH",
      daysLeft: 0,
    },
  ];

  const getStatusColor = (status) => {
    const colors = {
      active: "success",
      breached: "error",
      success: "primary",
    };
    return colors[status] || "default";
  };

  const getProgressValue = (current, threshold) => {
    return Math.min((current / threshold) * 100, 100);
  };

  const isProvider = role === "provider";

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          Welcome, {user?.name}! 👋
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {isProvider
            ? "Monitor your SLA stakes and earnings"
            : "Create and monitor your SLA contracts"}
        </Typography>
      </Box>

      {/* Quick Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatBox>
            <AssignmentIcon className="stat-icon" />
            <Box>
              <Typography variant="caption" color="textSecondary">
                Active SLAs
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {myActiveSLAs.filter((s) => s.status === "active").length}
              </Typography>
            </Box>
          </StatBox>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatBox>
            <AccountBalanceWalletIcon className="stat-icon" />
            <Box>
              <Typography variant="caption" color="textSecondary">
                Total Value Locked
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                12 ETH
              </Typography>
            </Box>
          </StatBox>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatBox>
            <TrendingUpIcon className="stat-icon" />
            <Box>
              <Typography variant="caption" color="textSecondary">
                Success Rate
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                98%
              </Typography>
            </Box>
          </StatBox>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatBox>
            <TimelapseIcon className="stat-icon" />
            <Box>
              <Typography variant="caption" color="textSecondary">
                Completed SLAs
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                24
              </Typography>
            </Box>
          </StatBox>
        </Grid>
      </Grid>

      {/* Action Buttons */}
      <Box sx={{ display: "flex", gap: 2, mb: 4, flexWrap: "wrap" }}>
        {!isProvider && (
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate("/create-sla")}
            sx={{ fontWeight: 600, textTransform: "none", fontSize: "16px" }}
          >
            ➕ Create New SLA
          </Button>
        )}
        {isProvider && (
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate("/available-slas")}
            sx={{ fontWeight: 600, textTransform: "none", fontSize: "16px" }}
          >
            🔍 Browse Available SLAs
          </Button>
        )}
        <Button
          variant="outlined"
          size="large"
          sx={{ fontWeight: 600, textTransform: "none", fontSize: "16px" }}
        >
          📊 View Analytics
        </Button>
      </Box>

      {/* Active SLAs Section */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
          {isProvider ? "My Active Stakes" : "My Active SLAs"}
        </Typography>

        <Grid container spacing={3}>
          {myActiveSLAs.map((sla) => (
            <Grid item xs={12} md={6} lg={4} key={sla.id}>
              <StyledCard>
                <CardContent>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "start",
                      mb: 2,
                    }}
                  >
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {sla.metric}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {sla.provider}
                      </Typography>
                    </Box>
                    <Chip
                      label={sla.status}
                      color={getStatusColor(sla.status)}
                      size="small"
                    />
                  </Box>

                  {/* Progress Bar */}
                  <Box sx={{ mb: 2 }}>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 1,
                      }}
                    >
                      <Typography variant="caption" color="textSecondary">
                        Current Value
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>
                        {sla.current} / {sla.threshold}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={getProgressValue(sla.current, sla.threshold)}
                      sx={{
                        height: 8,
                        borderRadius: "4px",
                        backgroundColor: "#e0e0e0",
                        "& .MuiLinearProgress-bar": {
                          backgroundColor:
                            sla.current >= sla.threshold
                              ? "#4caf50"
                              : "#ff9800",
                        },
                      }}
                    />
                  </Box>

                  {/* Details */}
                  <Grid container spacing={1} sx={{ mb: 2 }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="textSecondary">
                        Payment
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {sla.payment}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="textSecondary">
                        Days Left
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {sla.daysLeft > 0 ? `${sla.daysLeft}d` : "Completed"}
                      </Typography>
                    </Grid>
                  </Grid>

                  {sla.status === "success" && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                      SLA successfully completed!
                    </Alert>
                  )}
                </CardContent>

                <CardActions>
                  <Button size="small" fullWidth variant="outlined">
                    View Details
                  </Button>
                </CardActions>
              </StyledCard>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Container>
  );
}

export default ClientDashboard;
