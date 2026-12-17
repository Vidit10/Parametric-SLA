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
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import apiService from "../services/apiService";
import contractService from "../services/contractService";
import useAuthStore from "../store/authStore";
import { formatDateTime, isTerminalStatus } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import StatusChip from "../components/StatusChip";
import LifecycleStepper from "../components/LifecycleStepper";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { CardListSkeleton } from "../components/LoadingState";

const FILTERS = {
  all: () => true,
  action: (sla) => ["CREATED", "FUNDED"].includes((sla.status || "").toUpperCase()),
  active: (sla) => (sla.status || "").toUpperCase() === "ACTIVE",
  closed: (sla) => isTerminalStatus(sla.status),
};

export default function SLAList() {
  const navigate = useNavigate();
  const { token, user, role } = useAuthStore();
  const [slas, setSlas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [selectedSLA, setSelectedSLA] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [slaToDelete, setSlaToDelete] = useState(null);

  const userAddress = useMemo(() => user?.address || user?.walletAddress || null, [user]);

  const loadSLAs = useCallback(async () => {
    if (!token) {
      setError("You are not authenticated. Please sign in again.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await apiService.getUserSLAs(token);
      setSlas(result.slas || []);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load SLAs. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadSLAs();
  }, [loadSLAs]);

  const isProviderForSla = (sla) =>
    !!userAddress && (sla.provider_address || "").toLowerCase() === userAddress.toLowerCase();

  const isCustomerForSla = (sla) =>
    !!userAddress && (sla.client_address || "").toLowerCase() === userAddress.toLowerCase();

  const openDetails = async (sla) => {
    setSelectedSLA(sla);
    setDetailsOpen(true);
    setHistoryLoading(true);
    try {
      const result = await apiService.getSLAHistory(token, sla.sla_address);
      setHistory(result.history || []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const resolveAddressIfNeeded = async (sla) => {
    if (ethers.isAddress(sla.sla_address)) {
      return sla.sla_address;
    }

    try {
      const resolved = await apiService.resolveSLAAddress(token, sla.id, sla.transaction_hash || null);
      return resolved.slaAddress;
    } catch (err) {
      if (err.message.includes("not found")) {
        return contractService.resolveSLAAddressFromChain(sla);
      }
      throw err;
    }
  };

  const handleAcceptSLA = async (sla) => {
    try {
      setActionLoading(true);
      setError(null);
      const targetSlaAddress = await resolveAddressIfNeeded(sla);
      if (!isProviderForSla(sla)) {
        throw new Error(`Wrong wallet connected. Switch to the provider wallet ${sla.provider_address}.`);
      }
      await contractService.depositProviderStake(targetSlaAddress, sla.provider_stake);
      await loadSLAs();
    } catch (err) {
      setError(err.message || "Failed to accept SLA");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeclineSLA = async (sla) => {
    if (!window.confirm("Decline this SLA? The client's escrow deposit will be refunded.")) {
      return;
    }
    try {
      setActionLoading(true);
      setError(null);
      const targetSlaAddress = await resolveAddressIfNeeded(sla);
      await contractService.declineSLA(targetSlaAddress);
      await loadSLAs();
    } catch (err) {
      setError(err.message || "Failed to decline SLA");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSLA = async (slaAddress) => {
    try {
      setActionLoading(true);
      await apiService.deleteSLA(token, slaAddress);
      setSlas((prev) => prev.filter((s) => s.sla_address !== slaAddress));
      setDeleteConfirmOpen(false);
      setSlaToDelete(null);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to delete SLA");
    } finally {
      setActionLoading(false);
    }
  };

  const visibleSLAs = useMemo(() => slas.filter(FILTERS[filter]), [slas, filter]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="My SLAs"
        description={`Signed in as ${role || "client"}${user?.identity ? ` · ${user.identity}` : ""}. Filter by state to focus on what needs attention.`}
        actions={
          <Button variant="contained" startIcon={<AddCircleOutlineIcon />} onClick={() => navigate("/create-sla")}>
            Create SLA
          </Button>
        }
      />

      {error && <ErrorState message={error} onRetry={loadSLAs} />}

      {loading ? (
        <CardListSkeleton count={4} />
      ) : slas.length === 0 ? (
        <EmptyState
          icon={<ListAltOutlinedIcon />}
          title="No SLAs for this wallet"
          description="Create an SLA as a client, or ask a client to name your wallet as the provider. Agreements you take part in appear here."
          actionLabel="Create your first SLA"
          onAction={() => navigate("/create-sla")}
        />
      ) : (
        <>
          <Tabs
            value={filter}
            onChange={(_, value) => setFilter(value)}
            sx={{ mb: 2.5, borderBottom: 1, borderColor: "divider", minHeight: 40 }}
            aria-label="Filter SLAs by state"
          >
            <Tab value="all" label={`All (${slas.length})`} sx={{ minHeight: 40 }} />
            <Tab
              value="action"
              label={`Needs action (${slas.filter(FILTERS.action).length})`}
              sx={{ minHeight: 40 }}
            />
            <Tab value="active" label={`Active (${slas.filter(FILTERS.active).length})`} sx={{ minHeight: 40 }} />
            <Tab value="closed" label={`Closed (${slas.filter(FILTERS.closed).length})`} sx={{ minHeight: 40 }} />
          </Tabs>

          {visibleSLAs.length === 0 ? (
            <EmptyState
              icon={<ListAltOutlinedIcon />}
              title="Nothing in this view"
              description="No SLAs match the selected filter. Switch back to All to see every agreement."
              actionLabel="Show all SLAs"
              onAction={() => setFilter("all")}
            />
          ) : (
            <Grid container spacing={2}>
              {visibleSLAs.map((sla) => {
                const status = (sla.status || "").toUpperCase();
                const isProvider = isProviderForSla(sla);
                const isClient = isCustomerForSla(sla);
                const canRespond = isProvider && ["CREATED", "FUNDED"].includes(status);

                return (
                  <Grid item xs={12} md={6} key={sla.id || sla.sla_address}>
                    <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
                      <CardContent sx={{ flex: 1 }}>
                        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="h6" noWrap>
                              {sla.metric_name || "Metric"} SLA
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Threshold {sla.threshold} · {formatDateTime(sla.created_at)}
                            </Typography>
                          </Box>
                          <StatusChip status={status} />
                        </Box>

                        <Box sx={{ my: 2.5 }}>
                          <LifecycleStepper status={status} />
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
                              Contract
                            </Typography>
                            <Typography variant="body2" className="mono" noWrap>
                              {sla.sla_address}
                            </Typography>
                          </Grid>
                        </Grid>

                        {(isClient || isProvider) && (
                          <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                            {isClient && (
                              <Typography variant="caption" color="text.secondary">
                                You are the client
                              </Typography>
                            )}
                            {isProvider && (
                              <Typography variant="caption" color="text.secondary">
                                You are the provider
                              </Typography>
                            )}
                          </Stack>
                        )}
                      </CardContent>

                      <CardActions sx={{ px: 2.5, pb: 2.5, pt: 0, gap: 1, flexWrap: "wrap" }}>
                        <Button size="small" variant="outlined" onClick={() => openDetails(sla)}>
                          Details
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => navigate(`/sla/${sla.sla_address}/metrics`)}
                        >
                          Metrics
                        </Button>
                        {isClient && ["CREATED", "DECLINED"].includes(status) && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            disabled={actionLoading}
                            onClick={() => {
                              setSlaToDelete(sla);
                              setDeleteConfirmOpen(true);
                            }}
                          >
                            Delete
                          </Button>
                        )}
                        {canRespond && (
                          <>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              disabled={actionLoading}
                              onClick={() => handleAcceptSLA(sla)}
                            >
                              Accept &amp; stake
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              disabled={actionLoading}
                              onClick={() => handleDeclineSLA(sla)}
                            >
                              Decline
                            </Button>
                          </>
                        )}
                      </CardActions>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </>
      )}

      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>SLA details and history</DialogTitle>
        <DialogContent>
          {selectedSLA && (
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={1.5} sx={{ mb: 2 }}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary">
                    Contract
                  </Typography>
                  <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                    {selectedSLA.sla_address}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">
                    Status
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <StatusChip status={selectedSLA.status} />
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">
                    Threshold
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {selectedSLA.threshold}
                  </Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">
                    Created
                  </Typography>
                  <Typography variant="body2">{formatDateTime(selectedSLA.created_at)}</Typography>
                </Grid>
              </Grid>

              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Event log
              </Typography>

              {historyLoading ? (
                <Typography variant="body2" color="text.secondary">
                  Loading events...
                </Typography>
              ) : history.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No events recorded for this SLA yet.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {history.map((item, index) => (
                    <Box
                      key={`${item.timestamp}-${index}`}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor: "divider",
                        backgroundColor: "background.default",
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {item.event}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        {formatDateTime(item.timestamp)}
                      </Typography>
                      {item.details && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                          {typeof item.details === "string" ? item.details : JSON.stringify(item.details)}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteConfirmOpen}
        onClose={() => {
          setDeleteConfirmOpen(false);
          setSlaToDelete(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Delete SLA record</DialogTitle>
        <DialogContent>
          {slaToDelete && (
            <Box sx={{ pt: 1 }}>
              <Alert severity="warning" sx={{ mb: 2 }}>
                This removes the record from the application database. On-chain state and gas costs are not
                affected.
              </Alert>
              <Typography variant="body2">
                <strong>Metric:</strong> {slaToDelete.metric_name}
              </Typography>
              <Typography variant="body2">
                <strong>Threshold:</strong> {slaToDelete.threshold}
              </Typography>
              <Typography variant="body2">
                <strong>Payment:</strong> {slaToDelete.payment_amount} ETH
              </Typography>
              <Typography variant="body2">
                <strong>Status:</strong> {slaToDelete.status}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setDeleteConfirmOpen(false);
              setSlaToDelete(null);
            }}
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={() => slaToDelete && handleDeleteSLA(slaToDelete.sla_address)}
            variant="contained"
            color="error"
            disabled={actionLoading}
          >
            {actionLoading ? "Deleting..." : "Delete SLA"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
