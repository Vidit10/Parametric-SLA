import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import HourglassEmptyOutlinedIcon from "@mui/icons-material/HourglassEmptyOutlined";
import TimelineOutlinedIcon from "@mui/icons-material/TimelineOutlined";
import apiService from "../services/apiService";
import contractService from "../services/contractService";
import useAuthStore from "../store/authStore";
import { formatDateTime } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import StatusChip from "../components/StatusChip";
import LifecycleStepper from "../components/LifecycleStepper";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { CardListSkeleton, StatRowSkeleton } from "../components/LoadingState";

const PENDING_STATUSES = ["CREATED", "FUNDED"];

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const { token, walletAddress } = useAuthStore();
  const [slas, setSlas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [selectedSLA, setSelectedSLA] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadProviderSLAs = useCallback(async () => {
    if (!token || !walletAddress) {
      setLoading(false);
      return;
    }

    try {
      const result = await apiService.getUserSLAs(token);
      const mine = (result.slas || []).filter(
        (sla) => (sla.provider_address || "").toLowerCase() === walletAddress.toLowerCase(),
      );
      setSlas(mine);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load SLAs");
    } finally {
      setLoading(false);
    }
  }, [token, walletAddress]);

  useEffect(() => {
    loadProviderSLAs();
    const interval = setInterval(loadProviderSLAs, 10000);
    return () => clearInterval(interval);
  }, [loadProviderSLAs]);

  const { pending, active, stats } = useMemo(() => {
    const pendingSLAs = slas.filter((sla) => PENDING_STATUSES.includes((sla.status || "").toUpperCase()));
    const activeSLAs = slas.filter((sla) => (sla.status || "").toUpperCase() === "ACTIVE");
    const completed = slas.filter((sla) => (sla.status || "").toUpperCase() === "SUCCESS");
    const staked = activeSLAs.reduce((sum, sla) => sum + Number(sla.provider_stake || 0), 0);
    return {
      pending: pendingSLAs,
      active: activeSLAs,
      stats: { completed: completed.length, staked },
    };
  }, [slas]);

  const handleAccept = async (sla) => {
    try {
      setActionLoading(true);
      setError(null);
      setFeedback(null);
      await contractService.depositProviderStake(sla.sla_address, sla.provider_stake);
      setFeedback({ severity: "success", message: `Stake deposited for ${sla.metric_name}. The SLA is now active.` });
      setDetailsOpen(false);
      await loadProviderSLAs();
    } catch (err) {
      setError(err.message || "Failed to accept SLA");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecline = async (sla) => {
    try {
      setActionLoading(true);
      setError(null);
      setFeedback(null);
      await contractService.declineSLA(sla.sla_address);
      setFeedback({ severity: "info", message: `Declined ${sla.metric_name}. The client deposit has been refunded.` });
      setDetailsOpen(false);
      await loadProviderSLAs();
    } catch (err) {
      setError(err.message || "Failed to decline SLA");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="Provider dashboard"
        description="Review incoming offers, stake on the ones you accept and follow the readings that decide the outcome."
        actions={
          <Button variant="outlined" onClick={() => navigate("/sla-list")}>
            View all my SLAs
          </Button>
        }
      />

      {error && <ErrorState message={error} onRetry={loadProviderSLAs} />}
      {feedback && (
        <Alert severity={feedback.severity} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      {loading ? (
        <>
          <StatRowSkeleton />
          <CardListSkeleton count={2} />
        </>
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Awaiting your response" value={pending.length} icon={<HourglassEmptyOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Active stakes" value={active.length} icon={<TimelineOutlinedIcon />} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                label="Staked on active SLAs"
                value={`${stats.staked.toFixed(2)} ETH`}
                icon={<AccountBalanceWalletOutlinedIcon />}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard label="Completed SLAs" value={stats.completed} icon={<AssignmentTurnedInOutlinedIcon />} />
            </Grid>
          </Grid>

          <Typography variant="h5" sx={{ mb: 2 }}>
            Offers to review
          </Typography>

          {pending.length === 0 ? (
            <EmptyState
              icon={<HourglassEmptyOutlinedIcon />}
              title="Nothing waiting for you"
              description="When a client creates an SLA with your wallet as provider, it appears here so you can accept and stake or decline."
            />
          ) : (
            <Grid container spacing={2} sx={{ mb: 4 }}>
              {pending.map((sla) => (
                <Grid item xs={12} md={6} key={sla.id || sla.sla_address}>
                  <Card>
                    <CardContent>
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

                      <Grid container spacing={1.5} sx={{ mt: 1.5 }}>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">
                            You earn on success
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {sla.payment_amount} ETH
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">
                            Your stake at risk
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {sla.provider_stake} ETH
                          </Typography>
                        </Grid>
                        <Grid item xs={12}>
                          <Typography variant="caption" color="text.secondary">
                            Client
                          </Typography>
                          <Typography variant="body2" className="mono" noWrap>
                            {sla.client_address}
                          </Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                    <CardActions sx={{ px: 2.5, pb: 2.5, pt: 0, gap: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        fullWidth
                        onClick={() => {
                          setSelectedSLA(sla);
                          setDetailsOpen(true);
                        }}
                      >
                        Review
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        fullWidth
                        disabled={actionLoading}
                        onClick={() => handleAccept(sla)}
                      >
                        Accept &amp; stake
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}

          <Typography variant="h5" sx={{ mb: 2 }}>
            Active stakes
          </Typography>

          {active.length === 0 ? (
            <EmptyState
              icon={<TimelineOutlinedIcon />}
              title="No active stakes"
              description="Once you accept an offer and deposit the stake, the SLA becomes active and its readings appear here."
            />
          ) : (
            <Grid container spacing={2}>
              {active.map((sla) => (
                <Grid item xs={12} md={6} key={sla.id || sla.sla_address}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="h6" noWrap>
                            {sla.metric_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Threshold {sla.threshold}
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
                            Payment on success
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {sla.payment_amount} ETH
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">
                            Your stake
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {sla.provider_stake} ETH
                          </Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                    <CardActions sx={{ px: 2.5, pb: 2.5, pt: 0 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        fullWidth
                        onClick={() => navigate(`/sla/${sla.sla_address}/metrics`)}
                      >
                        View metrics
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Review offer</DialogTitle>
        <DialogContent>
          {selectedSLA && (
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={1.5}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Metric
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {selectedSLA.metric_name}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Threshold
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {selectedSLA.threshold}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Payment on success
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {selectedSLA.payment_amount} ETH
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Your stake at risk
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {selectedSLA.provider_stake} ETH
                  </Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">
                    Client
                  </Typography>
                  <Typography variant="body2" className="mono">
                    {selectedSLA.client_address}
                  </Typography>
                </Grid>
              </Grid>

              <Alert severity="warning" sx={{ mt: 2 }}>
                Accepting locks {selectedSLA.provider_stake} ETH as stake. Three consecutive readings below
                the threshold forfeit the stake to the client.
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectedSLA && (
            <>
              <Button onClick={() => handleDecline(selectedSLA)} disabled={actionLoading}>
                Decline
              </Button>
              <Button
                variant="contained"
                color="success"
                onClick={() => handleAccept(selectedSLA)}
                disabled={actionLoading}
              >
                {actionLoading ? "Processing..." : "Accept & stake"}
              </Button>
            </>
          )}
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
