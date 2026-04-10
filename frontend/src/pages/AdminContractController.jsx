import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Alert,
  CircularProgress,
  Stack,
  Divider,
} from "@mui/material";
import apiService from "../services/apiService";
import useAuthStore from "../store/authStore";

const statusColor = {
  CREATED: "default",
  FUNDED: "info",
  ACTIVE: "success",
  BREACHED: "error",
  SUCCESS: "success",
  DECLINED: "warning",
  RESOLVED: "warning",
};

const isOverStatus = (status) => {
  return ["BREACHED", "SUCCESS", "DECLINED", "RESOLVED"].includes((status || "").toUpperCase());
};

const displayStatus = (status) => {
  return isOverStatus(status) ? `OVER (${status})` : status;
};

export default function AdminContractController() {
  const { token } = useAuthStore();
  const [slas, setSlas] = useState([]);
  const [oracleBalance, setOracleBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSla, setSelectedSla] = useState(null);
  const [decision, setDecision] = useState(null);

  const totalPool = useMemo(() => {
    return slas.reduce(
      (sum, sla) => sum + Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0),
      0,
    );
  }, [slas]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [slaResp, oracleResp] = await Promise.all([
        apiService.request("/api/sla/list-all", {
          method: "GET",
          headers: apiService.getAuthHeaders(token),
        }),
        apiService.request("/api/oracle/balance", {
          method: "GET",
          headers: apiService.getAuthHeaders(token),
        }),
      ]);

      setSlas(slaResp.slas || []);
      setOracleBalance(oracleResp.oracle || null);
    } catch (err) {
      setError(err.message || "Failed to load admin controller data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchData();
    }
  }, [token]);

  const openDecisionDialog = (sla, nextDecision) => {
    setSelectedSla(sla);
    setDecision(nextDecision);
    setDialogOpen(true);
  };

  const handleExecute = async () => {
    if (!selectedSla || !decision) {
      return;
    }

    try {
      setActionLoading(true);
      setError(null);
      setSuccess(null);

      const response = await apiService.request(`/api/sla/${selectedSla.sla_address}/admin-settle`, {
        method: "POST",
        headers: apiService.getAuthHeaders(token),
        body: JSON.stringify({ decision }),
      });

      const payout = response.payout || { clientReceives: 0, providerReceives: 0 };
      setSuccess(
        `${response.status} executed. Tx: ${response.transactionHash}. Client: ${payout.clientReceives} ETH, Provider: ${payout.providerReceives} ETH`,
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

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
        Admin Contract Controller
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Review party-to-party contracts and terminate/settle in favor of client (BREACHED) or provider (SUCCESS).
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary">
                Oracle Wallet
              </Typography>
              <Typography variant="body1" sx={{ fontFamily: "monospace", mt: 0.5 }}>
                {oracleBalance?.address || "N/A"}
              </Typography>
              <Typography variant="h6" sx={{ mt: 1 }}>
                Balance: {oracleBalance?.balanceEth || "0"} ETH
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary">
                Contracts / Total Escrow Pool
              </Typography>
              <Typography variant="h6" sx={{ mt: 1 }}>
                {slas.length} contracts / {totalPool} ETH
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Stack spacing={2}>
        {slas.map((sla) => {
          const pool = Number(sla.payment_amount || 0) + Number(sla.provider_stake || 0);
          const isOver = isOverStatus(sla.status);
          return (
            <Card key={sla.id || sla.sla_address}>
              <CardContent>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} md={8}>
                    <Typography variant="subtitle1" sx={{ fontFamily: "monospace" }}>
                      {sla.sla_address}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      Client: {sla.client_address}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Provider: {sla.provider_address}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Metric: {sla.metric_name} | Threshold: {sla.threshold}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Pool: {pool} ETH (Payment {sla.payment_amount} + Stake {sla.provider_stake})
                    </Typography>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: "wrap" }}>
                      <Chip label={displayStatus(sla.status)} color={statusColor[sla.status] || "default"} />
                      <Chip label={`Duration: ${sla.duration}s`} variant="outlined" />
                    </Stack>
                    <Divider sx={{ my: 1 }} />
                    <Stack direction="row" spacing={1}>
                      <Button
                        variant="contained"
                        color="error"
                        onClick={() => openDecisionDialog(sla, "BREACHED")}
                        disabled={actionLoading || !sla.sla_address?.startsWith("0x") || isOver}
                      >
                        Terminate: Breached
                      </Button>
                      <Button
                        variant="contained"
                        color="success"
                        onClick={() => openDecisionDialog(sla, "SUCCESS")}
                        disabled={actionLoading || !sla.sla_address?.startsWith("0x") || isOver}
                      >
                        Terminate: Successful
                      </Button>
                    </Stack>
                    {isOver && (
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                        This SLA is over and cannot be settled again.
                      </Typography>
                    )}
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          );
        })}
      </Stack>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
        <DialogTitle>Confirm Contract Termination</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to settle this contract as {decision}? This will execute on-chain settlement and transfer escrowed ETH accordingly.
          </DialogContentText>
          {selectedSla && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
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
            {actionLoading ? "Executing..." : "Yes, Execute"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
