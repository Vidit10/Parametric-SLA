import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Button,
  Alert,
  CircularProgress,
  Typography,
  Grid,
  LinearProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";

export default function SLASettlement() {
  const { slaId } = useParams();
  const navigate = useNavigate();
  const [settlement, setSettlement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);
  const [breachInfo, setBreachInfo] = useState(null);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDecision, setPendingDecision] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

  useEffect(() => {
    fetchSettlement();
  }, [slaId]);

  const fetchSettlement = async () => {
    try {
      setLoading(true);
      const token = JSON.parse(localStorage.getItem("auth-storage"))?.state?.token;
      const response = await fetch(`${apiBaseUrl}/api/sla/${slaId}/settlement`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch settlement details");

      const data = await response.json();
      setSettlement(data.sla);
      setBreachInfo(data.settlement);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckBreach = async () => {
    try {
      setChecking(true);
      const token = JSON.parse(localStorage.getItem("auth-storage"))?.state?.token;
      const response = await fetch(`${apiBaseUrl}/api/sla/${slaId}/check-breach`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to check breach");

      const data = await response.json();
      if (data.breached) {
        setActionMessage("⚠️ SLA BREACHED! Funds transferred to client as per contract rules.");
      } else {
        setActionMessage("ℹ️ SLA not breached yet. No payout transfer executed.");
      }
      await fetchSettlement();
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  };

  const handleCheckDeadline = async () => {
    try {
      setChecking(true);
      const token = JSON.parse(localStorage.getItem("auth-storage"))?.state?.token;
      const response = await fetch(`${apiBaseUrl}/api/sla/${slaId}/check-deadline`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to check deadline");

      const data = await response.json();
      if (data.success) {
        setActionMessage("✅ SLA SUCCESSFUL! Funds transferred to provider as per contract rules.");
      } else {
        setActionMessage(data.message || "ℹ️ SLA not eligible for success settlement yet.");
      }
      await fetchSettlement();
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  };

  const handleOpenDecision = () => {
    setDecisionOpen(true);
  };

  const handleSelectDecision = (decision) => {
    setPendingDecision(decision);
    setDecisionOpen(false);
    setConfirmOpen(true);
  };

  const handleConfirmDecision = async () => {
    setConfirmOpen(false);
    if (pendingDecision === "BREACHED") {
      await handleCheckBreach();
      return;
    }
    await handleCheckDeadline();
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "80vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!settlement) {
    return (
      <Box sx={{ maxWidth: 800, mx: "auto", pt: 4 }}>
        <Alert severity="error">SLA not found</Alert>
        <Button onClick={() => navigate("/sla-list")} sx={{ mt: 2 }}>
          Back to SLAs
        </Button>
      </Box>
    );
  }

  const getOutcomeColor = (outcome) => {
    switch (outcome) {
      case "SUCCESS":
        return "success";
      case "BREACHED":
        return "error";
      case "PENDING":
        return "warning";
      default:
        return "default";
    }
  };

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto", pt: 4, pb: 6, px: 2 }}>
      <Card sx={{ mb: 3 }}>
        <CardHeader
          title="SLA Settlement Overview"
          subheader={`Contract: ${slaId.slice(0, 10)}...${slaId.slice(-8)}`}
        />
        <CardContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {actionMessage && <Alert severity="info" sx={{ mb: 2 }}>{actionMessage}</Alert>}

          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="textSecondary">
                Client
              </Typography>
              <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                {settlement.client.slice(0, 10)}...{settlement.client.slice(-8)}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="textSecondary">
                Provider
              </Typography>
              <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                {settlement.provider.slice(0, 10)}...{settlement.provider.slice(-8)}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="textSecondary">
                Status
              </Typography>
              <Chip
                label={settlement.status}
                color={getOutcomeColor(settlement.status)}
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="textSecondary">
                Compliance
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <LinearProgress
                  variant="determinate"
                  value={settlement.compliance}
                  sx={{ flex: 1 }}
                  color={settlement.compliance >= 95 ? "success" : "error"}
                />
                <Typography variant="body2">{settlement.compliance}%</Typography>
              </Box>
            </Grid>
          </Grid>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
              Progress
            </Typography>
            <LinearProgress
              variant="determinate"
              value={settlement.percentComplete}
              sx={{ mb: 1 }}
            />
            <Typography variant="caption" color="textSecondary">
              {settlement.elapsedSeconds} / {settlement.duration} seconds ({settlement.percentComplete}%)
            </Typography>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
              Metrics
            </Typography>
            <Typography variant="body2">
              📊 {settlement.metricsSubmitted} metrics submitted
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardHeader title="Financial Terms" />
        <CardContent>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Component</TableCell>
                  <TableCell align="right">Amount (ETH)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell>Client Payment</TableCell>
                  <TableCell align="right">{settlement.clientPayment}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Provider Stake</TableCell>
                  <TableCell align="right">{settlement.providerStake}</TableCell>
                </TableRow>
                <TableRow sx={{ backgroundColor: "rgba(25, 118, 210, 0.08)" }}>
                  <TableCell sx={{ fontWeight: "bold" }}>Total Pool</TableCell>
                  <TableCell align="right" sx={{ fontWeight: "bold" }}>
                    {Number(settlement.clientPayment) + Number(settlement.providerStake)} ETH
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardHeader
          title="Settlement Outcome"
          subheader={`${breachInfo?.outcome || "PENDING"}`}
        />
        <CardContent>
          {breachInfo?.outcome === "SUCCESS" && (
            <Alert severity="success" sx={{ mb: 2 }}>
              ✅ SLA SUCCESSFUL: Provider met all requirements and earned full compensation.
            </Alert>
          )}

          {breachInfo?.outcome === "BREACHED" && (
            <Alert severity="error" sx={{ mb: 2 }}>
              ⚠️ SLA BREACHED: Provider failed to meet threshold. Stake forfeited to client.
            </Alert>
          )}

          {breachInfo?.outcome === "PENDING" && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              ⏳ SETTLEMENT PENDING: Waiting for SLA period to end or breach to occur.
            </Alert>
          )}

          <Box sx={{ mb: 2, p: 2, backgroundColor: "rgba(0,0,0,0.02)", borderRadius: 1 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Reason
            </Typography>
            <Typography variant="body2">{breachInfo?.reason}</Typography>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Payouts
            </Typography>
            <Table size="small">
              <TableBody>
                <TableRow>
                  <TableCell>Client receives</TableCell>
                  <TableCell align="right" sx={{ color: "green", fontWeight: "bold" }}>
                    +{breachInfo?.clientReceives || 0} ETH
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Provider receives</TableCell>
                  <TableCell align="right" sx={{ color: "green", fontWeight: "bold" }}>
                    +{breachInfo?.providerReceives || 0} ETH
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Box>

          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              color="primary"
              onClick={handleOpenDecision}
              disabled={checking || settlement.status !== "ACTIVE"}
            >
              {checking ? "Processing..." : "Decide Settlement Outcome"}
            </Button>
            <Button variant="outlined" onClick={fetchSettlement} disabled={checking}>
              Refresh Status
            </Button>
            <Button variant="outlined" onClick={() => navigate("/sla-list")}>
              Back to SLAs
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Explanation Card */}
      <Card sx={{ backgroundColor: "rgba(33, 150, 243, 0.05)" }}>
        <CardHeader title="How Settlement Works" />
        <CardContent>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            📋 Stake Mechanism:
          </Typography>
          <Typography variant="body2" sx={{ mb: 2, ml: 2 }}>
            When you accept: {settlement.providerStake} ETH is deducted from your wallet and locked in the contract.
          </Typography>

          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            ✅ On Success (SLA period ends without 3 consecutive breaches):
          </Typography>
          <Typography variant="body2" sx={{ mb: 2, ml: 2 }}>
            Provider receives: {Number(settlement.clientPayment) + Number(settlement.providerStake)} ETH
            <br />
            (Client payment + provider stake returned + earned)
          </Typography>

          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            ❌ On Breach (3+ consecutive metric failures):
          </Typography>
          <Typography variant="body2" sx={{ mb: 2, ml: 2 }}>
            Client receives: {Number(settlement.clientPayment) + Number(settlement.providerStake)} ETH
            <br />
            Provider receives: 0 ETH (stake forfeited as penalty)
          </Typography>

          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            🔄 Flow:
          </Typography>
          <Typography variant="body2" component="div" sx={{ ml: 2 }}>
            1. Client creates SLA with payment amount<br/>
            2. Provider accepts → {settlement.providerStake} ETH locked as stake<br/>
            3. Oracle submits metrics periodically<br/>
            4. If 3+ breaches: automatic settlement to client<br/>
            5. If period ends without breach: provider gets everything<br/>
          </Typography>
        </CardContent>
      </Card>

      <Dialog open={decisionOpen} onClose={() => setDecisionOpen(false)}>
        <DialogTitle>Select Settlement Outcome</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Choose the outcome you want to evaluate and execute on-chain.
          </DialogContentText>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Button variant="contained" color="error" onClick={() => handleSelectDecision("BREACHED")}>
              Mark as Breached
            </Button>
            <Button variant="contained" color="success" onClick={() => handleSelectDecision("SUCCESS")}>
              Mark as Successful
            </Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDecisionOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Confirm Settlement</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to settle this SLA as {pendingDecision === "BREACHED" ? "BREACHED" : "SUCCESSFUL"}? This triggers contract execution and transfers funds according to SLA rules.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>No</Button>
          <Button onClick={handleConfirmDecision} variant="contained" color={pendingDecision === "BREACHED" ? "error" : "success"}>
            Yes, Execute
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
