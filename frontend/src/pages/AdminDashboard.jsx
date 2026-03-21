import React, { useState } from "react";
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  styled,
} from "@mui/material";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AssignmentIcon from "@mui/icons-material/Assignment";
import PeopleIcon from "@mui/icons-material/People";
import WarningIcon from "@mui/icons-material/Warning";

const StyledCard = styled(Card)(({ theme }) => ({
  borderRadius: "12px",
  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
  transition: "all 0.3s ease",
  "&:hover": {
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
    transform: "translateY(-4px)",
  },
}));

const StatCard = styled(Card)(({ theme, color = "primary" }) => ({
  borderRadius: "12px",
  background: `linear-gradient(135deg, ${theme.palette[color].light} 0%, ${theme.palette[color].main} 100%)`,
  color: "white",
  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
  "& .icon": {
    fontSize: "32px",
    marginBottom: "8px",
    opacity: 0.8,
  },
}));

const mockChartData = [
  { month: "Jan", slas: 12, breaches: 2, completed: 10 },
  { month: "Feb", slas: 19, breaches: 1, completed: 18 },
  { month: "Mar", slas: 15, breaches: 3, completed: 12 },
  { month: "Apr", slas: 25, breaches: 2, completed: 23 },
  { month: "May", slas: 22, breaches: 1, completed: 21 },
  { month: "Jun", slas: 30, breaches: 2, completed: 28 },
];

const mockSLAData = [
  {
    id: 1,
    metric: "Uptime",
    client: "Client A",
    provider: "Provider X",
    status: "active",
    value: "99%",
    threshold: "95%",
  },
  {
    id: 2,
    metric: "Temperature",
    client: "Client B",
    provider: "Provider Y",
    status: "breached",
    value: "35°C",
    threshold: "30°C",
  },
  {
    id: 3,
    metric: "Latency",
    client: "Client C",
    provider: "Provider Z",
    status: "active",
    value: "45ms",
    threshold: "50ms",
  },
  {
    id: 4,
    metric: "Uptime",
    client: "Client D",
    provider: "Provider A",
    status: "success",
    value: "99.5%",
    threshold: "95%",
  },
  {
    id: 5,
    metric: "Availability",
    client: "Client E",
    provider: "Provider B",
    status: "active",
    value: "98%",
    threshold: "95%",
  },
];

function AdminDashboard() {
  const stats = [
    {
      title: "Total SLAs",
      value: "127",
      icon: <AssignmentIcon className="icon" />,
      color: "primary",
      change: "+12% from last month",
    },
    {
      title: "Active Agreements",
      value: "89",
      icon: <TrendingUpIcon className="icon" />,
      color: "success",
      change: "+5 this week",
    },
    {
      title: "Total Users",
      value: "456",
      icon: <PeopleIcon className="icon" />,
      color: "info",
      change: "+23 new users",
    },
    {
      title: "Breaches Detected",
      value: "8",
      icon: <WarningIcon className="icon" />,
      color: "error",
      change: "-1 from last month",
    },
  ];

  const getStatusColor = (status) => {
    const colors = {
      active: "success",
      breached: "error",
      success: "primary",
      pending: "warning",
    };
    return colors[status] || "default";
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          Admin Dashboard
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Real-time SLA management and analytics
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <StatCard color={stat.color}>
              <CardContent>
                {stat.icon}
                <Typography variant="h3" sx={{ fontWeight: 700, mb: 0.5 }}>
                  {stat.value}
                </Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  {stat.title}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.9 }}>
                  {stat.change}
                </Typography>
              </CardContent>
            </StatCard>
          </Grid>
        ))}
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={8}>
          <StyledCard>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                SLA Trends (Last 6 Months)
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={mockChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="slas"
                    stroke="#8884d8"
                    name="Total SLAs"
                  />
                  <Line
                    type="monotone"
                    dataKey="completed"
                    stroke="#82ca9d"
                    name="Completed"
                  />
                  <Line
                    type="monotone"
                    dataKey="breaches"
                    stroke="#ffc658"
                    name="Breaches"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </StyledCard>
        </Grid>

        <Grid item xs={12} md={4}>
          <StyledCard>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Status Overview
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography variant="body2">Active SLAs</Typography>
                  <Chip label="89" color="success" variant="outlined" />
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography variant="body2">Completed</Typography>
                  <Chip label="28" color="primary" variant="outlined" />
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography variant="body2">Breached</Typography>
                  <Chip label="8" color="error" variant="outlined" />
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography variant="body2">Pending</Typography>
                  <Chip label="2" color="warning" variant="outlined" />
                </Box>
              </Box>
            </CardContent>
          </StyledCard>
        </Grid>
      </Grid>

      {/* SLAs Table */}
      <StyledCard>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            All Active SLAs
          </Typography>
          <TableContainer>
            <Table>
              <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Metric</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Client</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Provider</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Value</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Threshold</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {mockSLAData.map((row) => (
                  <TableRow
                    key={row.id}
                    sx={{ "&:hover": { backgroundColor: "#fafafa" } }}
                  >
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {row.metric}
                      </Typography>
                    </TableCell>
                    <TableCell>{row.client}</TableCell>
                    <TableCell>{row.provider}</TableCell>
                    <TableCell>
                      <Chip label={row.value} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>{row.threshold}</TableCell>
                    <TableCell>
                      <Chip
                        label={row.status.toUpperCase()}
                        color={getStatusColor(row.status)}
                        size="small"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </StyledCard>
    </Container>
  );
}

export default AdminDashboard;
