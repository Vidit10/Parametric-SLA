import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import apiService from "../services/apiService";
import useAuthStore from "../store/authStore";
import { isTerminalStatus } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import StatusChip from "../components/StatusChip";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { CardListSkeleton, StatRowSkeleton } from "../components/LoadingState";

export default function AdminContractController() {
  const { token } = useAuthStore();
  const [slas, setSLAs] = useState([]);
  const [oracleBalance, setOracleBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSla, setSelectedSla] = useState(null);
  const [decision, setDecision] = useState(null);

  const totalPool = useMemo(
    () =>
      slas.reduce((sum, sla) => sum + Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0), 0),
    [slas],
  );

  const fetchData = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const [slaResp, oracleResp] = await Promise.all([
        apiService.getAllSLAs(token),
        apiService.getOracleBalance(token).catch(() => ({ oracle: null })),
      ]);
      setSLAs(slaResp.slas || []);
      setOracleBalance(oracleResp.oracle || null);
    } catch (err) {
      setError(err.message || "Failed to load admin controller data");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExecute = async () => {
    if (!selectedSla || !decision) return;
    try {
      setActionLoading(true);
      setError(null);
      setSuccess(null);
      const response = await apiService.adminSettle(token, selectedSla.sla_address, decision);
      const payout = response.payout || { clientReceives: 0, providerReceives: 0 };
      setSuccess(
        `${response.status} executed (${response.executionMode}). Tx ${response.transactionHash}. Client ${payout.clientReceives} ETH, provider ${payout.providerReceives} ETH.`,
      );
      setDialogOpen(false);
      setSelectedSla(null);
      setDecision(null);
      await fetchData();
    } catch (err) {
      setError(err.message || "Settlement failed");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="Contract controller"
        description="Settle an active contract in favour of the client (breached) or the provider (successful). Payouts always come from the contract escrow."
      />

      {error && <ErrorState message={error} onRetry={fetchData} />}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {loading ? (
        <>
          <StatRowSkeleton count={2} />
          <CardListSkeleton count={2} height={130} />
        </>
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">
                    Oracle wallet
                  </Typography>
                  <Typography variant="body2" className="mono" sx={{ mt: 0.5, wordBreak: "break-all" }}>
                    {oracleBalance?.address || "Not configured"}
                  </Typography>
                  <Typography variant="h6" sx={{ mt: 1 }}>
                    {oracleBalance?.balanceEth || "0"} ETH
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">
                    Contracts / total escrow pool
                  </Typography>
                  <Typography variant="h6" sx={{ mt: 1 }}>
                    {slas.length} contracts · {totalPool.toFixed(2)} ETH
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {slas.length === 0 ? (
            <EmptyState title="No SLAs found" description="Contracts appear here once clients create them." />
          ) : (
            <Stack spacing={2}>
              {slas.map((sla) => {
                const pool = Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0);
                const isOver = isTerminalStatus(sla.status);
                const canSettle = ["ACTIVE", "DISPUTED"].includes((sla.status || "").toUpperCase());
                const hasAddress = (sla.sla_address || "").startsWith("0x");

                return (
                  <Card key={sla.id || sla.sla_address}>
                    <CardContent>
                      <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} md={8}>
                          <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                            {sla.sla_address}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            {sla.metric_name} · threshold {sla.threshold} · pool {pool.toFixed(2)} ETH
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                            Client: {sla.client_address}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                            Provider: {sla.provider_address}
                          </Typography>
                        </Grid>

                        <Grid item xs={12} md={4}>
                          <Stack direction="row" spacing={1} sx={{ mb: 1.5, flexWrap: "wrap" }}>
                            <StatusChip status={sla.status} />
                          </Stack>
                          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                            <Button
                              size="small"
                              variant="contained"
                              color="error"
                              onClick={() => {
                                setSelectedSla(sla);
                                setDecision("BREACHED");
                                setDialogOpen(true);
                              }}
                              disabled={actionLoading || !hasAddress || !canSettle}
                            >
                              Settle as breached
                            </Button>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              onClick={() => {
                                setSelectedSla(sla);
                                setDecision("SUCCESS");
                                setDialogOpen(true);
                              }}
                              disabled={actionLoading || !hasAddress || !canSettle}
                            >
                              Settle as successful
                            </Button>
                          </Stack>
                          {isOver && (
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                              Closed. Cannot be settled again.
                            </Typography>
                          )}
                          {!isOver && !canSettle && (
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                              Only active or disputed SLAs can be settled.
                            </Typography>
                          )}
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                );
              })}
            </Stack>
          )}
        </>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
        <DialogTitle>Confirm settlement</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Settle this contract as {decision}? This executes on-chain settlement and transfers the escrowed
            ETH accordingly.
          </DialogContentText>
          {selectedSla && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                {selectedSla.sla_address}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={actionLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color={decision === "BREACHED" ? "error" : "success"}
            onClick={handleExecute}
            disabled={actionLoading}
          >
            {actionLoading ? "Executing..." : "Execute settlement"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
