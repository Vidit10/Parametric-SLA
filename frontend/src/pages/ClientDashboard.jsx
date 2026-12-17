import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Container,
  Grid,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import TimelineOutlinedIcon from "@mui/icons-material/TimelineOutlined";
import useAuthStore from "../store/authStore";
import apiService from "../services/apiService";
import { formatDateTime } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import StatusChip from "../components/StatusChip";
import LifecycleStepper from "../components/LifecycleStepper";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import OnboardingChecklist from "../components/OnboardingChecklist";
import { CardListSkeleton, StatRowSkeleton } from "../components/LoadingState";

function ClientDashboard() {
  const navigate = useNavigate();
  const { user, role, token, walletAddress } = useAuthStore();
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
      const result = await apiService.getUserSLAs(token);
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
    const active = slas.filter((s) => (s.status || "").toUpperCase() === "ACTIVE");
    const completed = slas.filter((s) => (s.status || "").toUpperCase() === "SUCCESS");
    const breached = slas.filter((s) => (s.status || "").toUpperCase() === "BREACHED");
    const totalLocked = active.reduce(
      (sum, s) => sum + Number(s.payment_amount || 0) + Number(s.provider_stake || 0),
      0,
    );
    const settled = completed.length + breached.length;
    const successRate = settled > 0 ? Math.round((completed.length / settled) * 100) : null;

    return { active, completed, breached, totalLocked, successRate };
  }, [slas]);

  const isProvider = role === "provider";
  const displayName = user?.name || walletAddress || "there";

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title={`Welcome, ${displayName}`}
        description={
          isProvider
            ? "Track the SLAs you have staked and the readings that decide their outcome."
            : "Create agreements, follow their readings and see how the escrow settles."
        }
        actions={
          <>
            {!isProvider && (
              <Button variant="contained" startIcon={<AddCircleOutlineIcon />} onClick={() => navigate("/create-sla")}>
                Create SLA
              </Button>
            )}
            <Button variant="outlined" onClick={() => navigate("/sla-list")}>
              {isProvider ? "Review available SLAs" : "View my SLAs"}
            </Button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {loading ? (
        <>
          <StatRowSkeleton />
          <CardListSkeleton count={2} />
        </>
      ) : (
        <>
          {!isProvider && (
            <OnboardingChecklist
              slas={slas}
              walletAddress={walletAddress}
              onCreate={() => navigate("/create-sla")}
            />
          )}

          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Active SLAs" value={stats.active.length} icon={<TimelineOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Value locked"
                value={`${stats.totalLocked.toFixed(2)} ETH`}
                hint="Across active SLAs"
                icon={<AccountBalanceWalletOutlinedIcon />}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Provider success rate"
                value={stats.successRate === null ? "—" : `${stats.successRate}%`}
                hint={stats.successRate === null ? "No settled SLAs yet" : "Completed vs breached"}
                icon={<CheckCircleOutlineIcon />}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Completed SLAs"
                value={stats.completed.length}
                hint={stats.breached.length > 0 ? `${stats.breached.length} breached` : undefined}
                icon={<CheckCircleOutlineIcon />}
              />
            </Grid>
          </Grid>

          <Typography variant="h5" sx={{ mb: 2 }}>
            Your SLAs
          </Typography>

          {slas.length === 0 ? (
            <EmptyState
              icon={<TimelineOutlinedIcon />}
              title="No SLAs yet"
              description="An SLA holds the client payment and the provider stake in escrow, then settles from on-chain readings. Create one to see the full lifecycle."
              actionLabel={!isProvider ? "Create your first SLA" : undefined}
              onAction={() => navigate("/create-sla")}
            />
          ) : (
            <Grid container spacing={2}>
              {slas.map((sla) => (
                <Grid item xs={12} md={6} key={sla.id || sla.sla_address}>
                  <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
                    <CardContent sx={{ flex: 1 }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="h6" noWrap>
                            {sla.metric_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Threshold {sla.threshold} · {formatDateTime(sla.created_at)}
                          </Typography>
                        </Box>
                        <StatusChip status={sla.status} />
                      </Box>

                      <Box sx={{ my: 2.5 }}>
                        <LifecycleStepper status={sla.status} />
                      </Box>

                      <Grid container spacing={1.5}>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">
                            Client payment
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {sla.payment_amount} ETH
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">
                            Provider stake
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {sla.provider_stake} ETH
                          </Typography>
                        </Grid>
                        <Grid item xs={12}>
                          <Typography variant="caption" color="text.secondary">
                            {isProvider ? "Client" : "Provider"}
                          </Typography>
                          <Typography variant="body2" className="mono" noWrap>
                            {isProvider ? sla.client_address : sla.provider_address}
                          </Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                    <CardActions sx={{ px: 2.5, pb: 2.5, pt: 0, gap: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        fullWidth
                        onClick={() => navigate(`/sla/${sla.sla_address}/metrics`)}
                      >
                        View metrics
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        fullWidth
                        onClick={() => navigate(`/sla/${sla.sla_address}/settlement`)}
                      >
                        Settlement
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}
    </Container>
  );
}

export default ClientDashboard;
