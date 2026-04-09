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
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import contractService from "../services/contractService";
import useSLAStore from "../store/slaStore";

export default function SLAList() {
  const navigate = useNavigate();
  const [slas, setSlas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSLA, setSelectedSLA] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const { user } = useSLAStore();

  useEffect(() => {
    loadSLAs();
    // Poll for updates every 5 seconds
    const interval = setInterval(loadSLAs, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadSLAs = async () => {
    try {
      setLoading(true);
      const slaAddresses = await contractService.getSLAList();
      
      // For now, we'll return mock data
      // In production, fetch SLA details from contracts/database
      const mockSLAs = [
        {
          id: 1,
          address: "0x1234...",
          client: "0xf39Fd...",
          provider: "0x7099...",
          metric: "Uptime %",
          threshold: 95,
          status: "ACTIVE",
          createdAt: new Date(),
          payment: 10,
          stake: 5,
        },
      ];
      
      setSlas(mockSLAs);
      setError(null);
    } catch (err) {
      console.error("Failed to load SLAs:", err);
      setError("Failed to load SLAs. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      CREATED: "default",
      FUNDED: "info",
      ACTIVE: "success",
      BREACHED: "error",
      SUCCESS: "success",
      DISPUTED: "warning",
    };
    return colors[status] || "default";
  };

  const handleViewDetails = (sla) => {
    setSelectedSLA(sla);
    setDetailsOpen(true);
  };

  const handleViewMetrics = (sla) => {
    navigate(`/sla/${sla.address}/metrics`);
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
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between" }}>
        <Typography variant="h4">My SLAs</Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={() => navigate("/create-sla")}
        >
          Create New SLA
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {slas.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: "center", py: 5 }}>
            <Typography color="textSecondary" sx={{ mb: 2 }}>
              No SLAs created yet
            </Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate("/create-sla")}
            >
              Create Your First SLA
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {slas.map((sla) => (
            <Grid item xs={12} md={6} key={sla.id}>
              <Card
                sx={{
                  transition: "transform 0.2s, boxShadow 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 24px rgba(0,0,0,0.15)",
                  },
                }}
              >
                <CardHeader
                  title={`${sla.metric} SLA`}
                  subheader={`Threshold: ${sla.threshold}%`}
                  action={
                    <Chip
                      label={sla.status}
                      color={getStatusColor(sla.status)}
                      size="small"
                    />
                  }
                />
                <CardContent>
                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="textSecondary">
                        Payment
                      </Typography>
                      <Typography variant="h6">{sla.payment} ETH</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="textSecondary">
                        Provider Stake
                      </Typography>
                      <Typography variant="h6">{sla.stake} ETH</Typography>
                    </Grid>
                  </Grid>

                  <Typography variant="caption" color="textSecondary">
                    Provider: {sla.provider.slice(0, 10)}...
                  </Typography>

                  <Box sx={{ mt: 3, display: "flex", gap: 1 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      fullWidth
                      onClick={() => handleViewDetails(sla)}
                    >
                      Details
                    </Button>
                    {sla.status === "ACTIVE" && (
                      <Button
                        variant="contained"
                        size="small"
                        fullWidth
                        onClick={() => handleViewMetrics(sla)}
                      >
                        View Metrics
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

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
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Metric:</strong> {selectedSLA.metric}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Threshold:</strong> {selectedSLA.threshold}%
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Status:</strong> {selectedSLA.status}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Payment:</strong> {selectedSLA.payment} ETH
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Provider Stake:</strong> {selectedSLA.stake} ETH
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
