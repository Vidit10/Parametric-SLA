import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Container,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import TimelineOutlinedIcon from "@mui/icons-material/TimelineOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import apiService from "../services/apiService";
import useAuthStore from "../store/authStore";
import { formatAddress, formatDateTime } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import StatusChip from "../components/StatusChip";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { StatRowSkeleton, TableSkeleton } from "../components/LoadingState";

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

export default function AdminDashboard() {
  const { token } = useAuthStore();
  const [slas, setSLAs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const result = await apiService.getAllSLAs(token);
      setSLAs(result.slas || []);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load SLAs");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const countBy = (status) => slas.filter((s) => (s.status || "").toUpperCase() === status).length;
    const active = countBy("ACTIVE");
    const completed = countBy("SUCCESS");
    const breached = countBy("BREACHED");
    const pending = countBy("CREATED") + countBy("FUNDED");
    const totalPool = slas.reduce(
      (sum, s) => sum + Number(s.payment_amount || 0) + Number(s.provider_stake || 0),
      0,
    );
    const participants = new Set();
    slas.forEach((s) => {
      if (s.client_address) participants.add(s.client_address.toLowerCase());
      if (s.provider_address) participants.add(s.provider_address.toLowerCase());
    });
    return { active, completed, breached, pending, totalPool, participants: participants.size };
  }, [slas]);

  const chartData = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: monthKey(d),
        month: d.toLocaleString("en-US", { month: "short" }),
        slas: 0,
        completed: 0,
        breaches: 0,
      });
    }
    const byKey = new Map(months.map((m) => [m.key, m]));
    slas.forEach((s) => {
      const bucket = byKey.get(monthKey(new Date(s.created_at)));
      if (!bucket) return;
      bucket.slas += 1;
      if ((s.status || "").toUpperCase() === "SUCCESS") bucket.completed += 1;
      if ((s.status || "").toUpperCase() === "BREACHED") bucket.breaches += 1;
    });
    return months;
  }, [slas]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="Admin overview"
        description="Every SLA in the system, its escrow pool and its current state."
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {loading ? (
        <>
          <StatRowSkeleton />
          <TableSkeleton rows={6} />
        </>
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Total SLAs" value={slas.length} icon={<AssignmentOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Active agreements" value={stats.active} icon={<TimelineOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Participants" value={stats.participants} icon={<PeopleOutlineIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Breaches detected" value={stats.breached} icon={<WarningAmberOutlinedIcon />} />
            </Grid>
          </Grid>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={8}>
              <Card sx={{ height: "100%" }}>
                <CardHeader title="SLA activity" subheader="Last 6 months" />
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e7ee" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="slas" stroke="#4f46e5" name="Total SLAs" strokeWidth={2} />
                      <Line type="monotone" dataKey="completed" stroke="#0f9d6e" name="Completed" strokeWidth={2} />
                      <Line type="monotone" dataKey="breaches" stroke="#d92d20" name="Breaches" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card sx={{ height: "100%" }}>
                <CardHeader title="Status overview" />
                <CardContent>
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                    {[
                      { label: "Active", value: stats.active },
                      { label: "Completed", value: stats.completed },
                      { label: "Breached", value: stats.breached },
                      { label: "Pending", value: stats.pending },
                    ].map((row) => (
                      <Box key={row.label} sx={{ display: "flex", justifyContent: "space-between" }}>
                        <Typography variant="body2" color="text.secondary">
                          {row.label}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {row.value}
                        </Typography>
                      </Box>
                    ))}
                    <Box
                      sx={{
                        borderTop: "1px solid",
                        borderColor: "divider",
                        pt: 1.5,
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        Total escrow pool
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {stats.totalPool.toFixed(2)} ETH
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card>
            <CardHeader title="All SLAs" />
            {slas.length === 0 ? (
              <CardContent>
                <EmptyState
                  title="No SLAs yet"
                  description="Agreements created by clients appear here with their escrow pool and current state."
                />
              </CardContent>
            ) : (
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Metric</TableCell>
                      <TableCell>Client</TableCell>
                      <TableCell>Provider</TableCell>
                      <TableCell align="right">Threshold</TableCell>
                      <TableCell align="right">Pool (ETH)</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {slas.map((sla) => (
                      <TableRow key={sla.id || sla.sla_address} hover>
                        <TableCell sx={{ fontWeight: 500 }}>{sla.metric_name}</TableCell>
                        <TableCell className="mono" title={sla.client_address}>
                          {formatAddress(sla.client_address)}
                        </TableCell>
                        <TableCell className="mono" title={sla.provider_address}>
                          {formatAddress(sla.provider_address)}
                        </TableCell>
                        <TableCell align="right">{sla.threshold}</TableCell>
                        <TableCell align="right">
                          {(Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0)).toFixed(2)}
                        </TableCell>
                        <TableCell>{formatDateTime(sla.created_at)}</TableCell>
                        <TableCell>
                          <StatusChip status={sla.status} />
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
