import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  Box,
  Grid,
  Alert,
  CircularProgress,
} from "@mui/material";
import contractService from "../services/contractService";
import useAuthStore from "../store/authStore";

function SLAList() {
  const { user } = useAuthStore();
  const [slas, setSLAs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadSLAs = async () => {
      try {
        setLoading(true);
        setError(null);
        
        await contractService.initializeProvider();
        const slaDetails = await contractService.getUserSLAs(user);
        setSLAs(slaDetails);
      } catch (err) {
        console.error("Failed to load SLAs:", err);
        setError("Failed to load SLAs. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadSLAs();
    }
  }, [user]);

  const handleAccept = async (slaAddress) => {
    try {
      await contractService.acceptSLA(slaAddress);
      // Reload SLAs
      const slaDetails = await contractService.getUserSLAs(user);
      setSLAs(slaDetails);
    } catch (err) {
      console.error("Failed to accept SLA:", err);
      setError(err.message);
    }
  };

  const handleDecline = async (slaAddress) => {
    try {
      await contractService.declineSLA(slaAddress);
      // Reload SLAs
      const slaDetails = await contractService.getUserSLAs(user);
      setSLAs(slaDetails);
    } catch (err) {
      console.error("Failed to decline SLA:", err);
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (slas.length === 0) {
    return (
      <Alert severity="info">No SLAs found. Create one to get started!</Alert>
    );
  }

  return (
    <Grid container spacing={2}>
      {slas.map((sla) => {
        const statusColors = {
          "0": "warning", // CREATED
          "1": "info",    // FUNDED
          "2": "success", // ACTIVE
          "3": "error",   // BREACHED
          "4": "primary", // SUCCESS
        };
        const statusLabels = {
          "0": "Created",
          "1": "Funded",
          "2": "Active",
          "3": "Breached",
          "4": "Success",
        };

        const isProvider = sla.provider?.toLowerCase() === user?.toLowerCase();
        const isClient = sla.client?.toLowerCase() === user?.toLowerCase();
        const isPending = sla.status === "0"; // CREATED status

        return (
          <Grid item xs={12} md={6} key={sla.address}>
            <Card>
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "start",
                  }}
                >
                  <Box>
                    <Typography variant="h6" component="h3">
                      {sla.metric || "SLA"} Contract
                    </Typography>
                    <Typography color="textSecondary" variant="body2" sx={{ wordBreak: "break-all" }}>
                      {sla.address.substring(0, 20)}...
                    </Typography>
                  </Box>
                  <Chip
                    label={statusLabels[sla.status] || "UNKNOWN"}
                    color={statusColors[sla.status] || "default"}
                  />
                </Box>

                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    <strong>Metric:</strong> {sla.metric}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Threshold:</strong> {sla.threshold}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Client Payment:</strong> {sla.clientPayment} ETH
                  </Typography>
                  <Typography variant="body2">
                    <strong>Provider Stake:</strong> {sla.providerStake} ETH
                  </Typography>
                  {isClient && (
                    <Typography variant="body2" sx={{ mt: 1, color: "blue" }}>
                      (You are the client)
                    </Typography>
                  )}
                  {isProvider && (
                    <Typography variant="body2" sx={{ mt: 1, color: "green" }}>
                      (You are the provider)
                    </Typography>
                  )}
                </Box>
              </CardContent>
              <CardActions>
                {isProvider && isPending && (
                  <>
                    <Button
                      size="small"
                      color="success"
                      onClick={() => handleAccept(sla.address)}
                    >
                      Accept
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleDecline(sla.address)}
                    >
                      Decline
                    </Button>
                  </>
                )}
                <Button size="small" href={`#/sla/${sla.address}`}>
                  View Details
                </Button>
              </CardActions>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
}

export default SLAList;
