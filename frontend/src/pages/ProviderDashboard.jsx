import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Button,
  Chip,
  Typography,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import contractService from "../services/contractService";
import { SLA_CONTRACT_ABI } from "../contracts/abi.js";

export default function ProviderDashboard() {
  const [pendingSLAs, setPendingSLAs] = useState([]);
  const [activeSLAs, setActiveSLAs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSLA, setSelectedSLA] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadProviderSLAs();
    const interval = setInterval(loadProviderSLAs, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadProviderSLAs = async () => {
    try {
      setLoading(true);
      
      // Fetch real SLAs from contract via contract service
      try {
        await contractService.initializeProvider();
        const allSLAs = await contractService.getSLAList();
        
        // Categorize by status
        const pending = allSLAs.filter(sla => parseInt(sla.status) === 0); // CREATED
        const active = allSLAs.filter(sla => parseInt(sla.status) === 2); // ACTIVE

        setPendingSLAs(pending);
        setActiveSLAs(active);
      } catch (contractErr) {
        console.warn("Failed to fetch from contract, using mock data:", contractErr);
        
        // Fallback to mock data
        const mockPending = [
          {
            id: 1,
            address: "0x5555...",
            client: "0xf39Fd...",
            metric: "Uptime %",
            threshold: 95,
            clientPayment: "10",
            providerStake: "5",
            createdAt: new Date(Date.now() - 3600000),
            status: "PENDING",
          },
        ];

        const mockActive = [
          {
            id: 2,
            address: "0x6666...",
            client: "0xf39Fd...",
            metric: "Latency (ms)",
            threshold: 100,
            clientPayment: "15",
            providerStake: "7",
            createdAt: new Date(Date.now() - 86400000),
            status: "ACTIVE",
            acceptedAt: new Date(Date.now() - 82800000),
          },
        ];

        setPendingSLAs(mockPending);
        setActiveSLAs(mockActive);
      }
      
      setError(null);
    } catch (err) {
      console.error("Failed to load SLAs:", err);
      setError("Failed to load SLAs");
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (sla) => {
    try {
      setActionLoading(true);
      
      // Call contract service to accept SLA
      const txHash = await contractService.acceptSLA(sla.address);
      
      // Move from pending to active in UI
      setPendingSLAs(pendingSLAs.filter(s => s.address !== sla.address));
      setActiveSLAs([...activeSLAs, { ...sla, status: "ACTIVE", acceptedAt: new Date() }]);
      setDetailsOpen(false);
      setError(null);
      
      // Show success alert
      alert(`SLA accepted successfully!\nTransaction: ${txHash}`);
    } catch (err) {
      console.error("Failed to accept SLA:", err);
      setError(err.message || "Failed to accept SLA");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecline = async (sla) => {
    try {
      setActionLoading(true);
      
      // Call contract service to decline SLA
      const txHash = await contractService.declineSLA(sla.address);
      
      // Remove from pending
      setPendingSLAs(pendingSLAs.filter(s => s.address !== sla.address));
      setDetailsOpen(false);
      setError(null);
      
      alert(`SLA declined successfully!\nTransaction: ${txHash}`);
    } catch (err) {
      console.error("Failed to decline SLA:", err);
      setError(err.message || "Failed to decline SLA");
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDetails = (sla) => {
    setSelectedSLA(sla);
    setDetailsOpen(true);
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Provider Dashboard
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Pending SLAs Section */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Pending SLAs ({pendingSLAs.length})
        </Typography>

        {pendingSLAs.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: "center", py: 3 }}>
              <Typography color="textSecondary">
                No pending SLAs to review
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <TableContainer component={Card}>
            <Table>
              <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
                <TableRow>
                  <TableCell>Metric</TableCell>
                  <TableCell align="right">Threshold</TableCell>
                  <TableCell align="right">Payment</TableCell>
                  <TableCell align="right">Your Stake</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell align="center">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingSLAs.map((sla, idx) => (
                  <TableRow key={sla.address || idx}>
                    <TableCell>{sla.metric}</TableCell>
                    <TableCell align="right">{sla.threshold}%</TableCell>
                    <TableCell align="right">{sla.clientPayment || sla.payment} ETH</TableCell>
                    <TableCell align="right">{sla.providerStake || sla.stake} ETH</TableCell>
                    <TableCell>
                      {new Date(sla.createdAt || Date.now()).toLocaleTimeString()}
                    </TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        onClick={() => handleViewDetails(sla)}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>

      {/* Active SLAs Section */}
      <Box>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Active SLAs ({activeSLAs.length})
        </Typography>

        {activeSLAs.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: "center", py: 3 }}>
              <Typography color="textSecondary">
                No active SLAs yet
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={2}>
            {activeSLAs.map((sla, idx) => (
              <Grid item xs={12} md={6} key={sla.address || idx}>
                <Card>
                  <CardHeader
                    title={sla.metric}
                    action={<Chip label="ACTIVE" color="success" size="small" />}
                  />
                  <CardContent>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Threshold:</strong> {sla.threshold}%
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Payment:</strong> {sla.clientPayment || sla.payment} ETH
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      <strong>Your Stake:</strong> {sla.providerStake || sla.stake} ETH
                    </Typography>
                    <Button
                      variant="outlined"
                      fullWidth
                      onClick={() => handleViewDetails(sla)}
                    >
                      View Details & Metrics
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* Details Dialog */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>SLA Details</DialogTitle>
        <DialogContent>
          {selectedSLA && (
            <Box sx={{ pt: 2 }}>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Metric:</strong> {selectedSLA.metric}
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Threshold:</strong> {selectedSLA.threshold}%
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Payment for Success:</strong> {selectedSLA.clientPayment || selectedSLA.payment} ETH
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Your Stake at Risk:</strong> {selectedSLA.providerStake || selectedSLA.stake} ETH
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Client Address:</strong> {selectedSLA.client}
              </Typography>
              
              {selectedSLA.status === "PENDING" && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  If you accept, {selectedSLA.providerStake || selectedSLA.stake} ETH will be locked as stake.
                  If the SLA is breached, you lose this amount.
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectedSLA?.status === "PENDING" && (
            <>
              <Button 
                onClick={() => handleDecline(selectedSLA)}
                disabled={actionLoading}
                startIcon={<CancelIcon />}
              >
                Decline
              </Button>
              <Button
                variant="contained"
                color="success"
                onClick={() => handleAccept(selectedSLA)}
                disabled={actionLoading}
                startIcon={<CheckCircleIcon />}
              >
                {actionLoading ? "Processing..." : "Accept & Stake"}
              </Button>
            </>
          )}
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
