import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import apiService from "../services/apiService";
import useAuthStore from "../store/authStore";
import { formatDuration } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import StatusChip from "../components/StatusChip";
import LifecycleStepper from "../components/LifecycleStepper";
import ErrorState from "../components/ErrorState";
import { tokens } from "../theme";

export default function SLASettlement() {
  const { slaId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const [settlement, setSettlement] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDecision, setPendingDecision] = useState(null);

  const fetchSettlement = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await apiService.getSettlement(token, slaId);
      setSettlement(data.sla);
      setOutcome(data.settlement);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to fetch settlement details");
    } finally {
      setLoading(false);
    }
  }, [slaId, token]);

  useEffect(() => {
    fetchSettlement();
  }, [fetchSettlement]);

  const runCheck = async (decision) => {
    try {
      setChecking(true);
      setError(null);
      setActionMessage(null);

      if (decision === "BREACHED") {
        const data = await apiService.checkBreach(token, slaId);
        setActionMessage(
          data.breached
            ? "SLA breached. The escrow has been paid to the client."
            : "The SLA has not breached yet. No payout was executed.",
        );
      } else {
        const data = await apiService.checkDeadline(token, slaId);
        setActionMessage(
          data.success
            ? "SLA successful. The escrow has been paid to the provider."
            : data.message || "The SLA is not eligible for success settlement yet.",
        );
      }

      await fetchSettlement();
    } catch (err) {
      setError(err.message || "Settlement check failed");
    } finally {
      setChecking(false);
    }
  };

  const handleConfirmDecision = async () => {
    setConfirmOpen(false);
    await runCheck(pendingDecision);
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Typography variant="body2" color="text.secondary">
          Loading settlement details...
        </Typography>
      </Container>
    );
  }

  if (!settlement) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <ErrorState title="SLA not found" message={error} onRetry={fetchSettlement} />
        <Button onClick={() => navigate("/sla-list")} sx={{ mt: 2 }}>
          Back to my SLAs
        </Button>
      </Container>
    );
  }

  const totalPool = Number(settlement.clientPayment) + Number(settlement.providerStake);

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <Button size="small" startIcon={<ArrowBackIcon />} onClick={() => navigate("/sla-list")} sx={{ mb: 1.5, px: 0 }}>
        Back to my SLAs
      </Button>

      <PageHeader
        title="Settlement"
        description="How the escrow is paid out once the SLA succeeds, is breached or is resolved by the arbitrator."
        actions={<StatusChip status={settlement.status} size="medium" />}
      />

      {error && <ErrorState message={error} onRetry={fetchSettlement} />}
      {actionMessage && (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setActionMessage(null)}>
          {actionMessage}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <LifecycleStepper status={settlement.status} />
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardHeader title="Overview" subheader={`Contract ${slaId.slice(0, 10)}...${slaId.slice(-8)}`} />
        <CardContent>
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary">
                Client
              </Typography>
              <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                {settlement.client}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary">
                Provider
              </Typography>
              <Typography variant="body2" className="mono" sx={{ wordBreak: "break-all" }}>
                {settlement.provider}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary">
                Compliance
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}>
                <LinearProgress
                  variant="determinate"
                  value={settlement.compliance}
                  sx={{ flex: 1 }}
                  color={settlement.compliance >= 95 ? "success" : "warning"}
                />
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {settlement.compliance}%
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary">
                Period
              </Typography>
              <Typography variant="body2">
                {formatDuration(settlement.elapsedSeconds)} elapsed of {formatDuration(settlement.duration)}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={settlement.percentComplete}
                sx={{ mt: 0.75 }}
              />
            </Grid>
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary">
                {settlement.metricsSubmitted} readings recorded
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardHeader title="Escrow" />
        <CardContent>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Component</TableCell>
                <TableCell align="right">Amount (ETH)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>Client payment</TableCell>
                <TableCell align="right">{settlement.clientPayment}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Provider stake</TableCell>
                <TableCell align="right">{settlement.providerStake}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Total pool</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  {totalPool} ETH
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardHeader title="Outcome" subheader={outcome?.outcome || "PENDING"} />
        <CardContent>
          {outcome?.outcome === "SUCCESS" && (
            <Alert severity="success" sx={{ mb: 2 }}>
              The provider met the terms. The full escrow is paid to the provider.
            </Alert>
          )}
          {outcome?.outcome === "BREACHED" && (
            <Alert severity="error" sx={{ mb: 2 }}>
              The provider breached the SLA. The full escrow is paid to the client.
            </Alert>
          )}
          {outcome?.outcome === "PENDING" && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Settlement is pending. It happens automatically after three consecutive failing readings or
              when the period ends.
            </Alert>
          )}

          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              backgroundColor: tokens.color.surfaceMuted,
              border: `1px solid ${tokens.color.border}`,
              mb: 2,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Reason
            </Typography>
            <Typography variant="body2">{outcome?.reason || "Not settled yet"}</Typography>
          </Box>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary">
                Client receives
              </Typography>
              <Typography variant="h6">{outcome?.clientReceives || 0} ETH</Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary">
                Provider receives
              </Typography>
              <Typography variant="h6">{outcome?.providerReceives || 0} ETH</Typography>
            </Grid>
          </Grid>

          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              onClick={() => setDecisionOpen(true)}
              disabled={checking || settlement.status !== "ACTIVE"}
            >
              {checking ? "Processing..." : "Evaluate settlement"}
            </Button>
            <Button variant="outlined" onClick={fetchSettlement} disabled={checking}>
              Refresh
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="How settlement works" />
        <CardContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            <strong>Escrow:</strong> the client payment and the provider stake are held by the SLA contract.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            <strong>Success:</strong> if the period ends without three consecutive failing readings, the
            provider receives the full pool.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            <strong>Breach:</strong> three consecutive readings below the threshold settle the SLA in favour
            of the client.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            <strong>Dispute:</strong> either party can open a dispute while the SLA is active; the arbitrator
            resolves it on-chain.
          </Typography>
        </CardContent>
      </Card>

      <Dialog open={decisionOpen} onClose={() => setDecisionOpen(false)}>
        <DialogTitle>Evaluate settlement</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Choose the outcome to evaluate on-chain. The contract only executes a payout when its
            conditions are met.
          </DialogContentText>
          <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              color="error"
              onClick={() => {
                setPendingDecision("BREACHED");
                setDecisionOpen(false);
                setConfirmOpen(true);
              }}
            >
              Mark as breached
            </Button>
            <Button
              variant="contained"
              color="success"
              onClick={() => {
                setPendingDecision("SUCCESS");
                setDecisionOpen(false);
                setConfirmOpen(true);
              }}
            >
              Mark as successful
            </Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDecisionOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Confirm settlement</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Settle this SLA as {pendingDecision === "BREACHED" ? "breached" : "successful"}? This triggers
            on-chain settlement and transfers the escrow according to the SLA rules.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button
            onClick={handleConfirmDecision}
            variant="contained"
            color={pendingDecision === "BREACHED" ? "error" : "success"}
          >
            Execute settlement
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
