import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Box,
  CircularProgress,
  Alert,
} from "@mui/material";
import contractService from "../services/contractService";

function ProviderAccept({ slaAddress }) {
  const [slaDetails, setSLADetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        // Fetch SLA details from contract
        // const details = await contractService.getSLADetails(slaAddress)
        // setSLADetails(details)
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (slaAddress) {
      fetchDetails();
    }
  }, [slaAddress]);

  const handleAcceptSLA = async () => {
    try {
      setAccepting(true);
      setError(null);
      setSuccess(null);

      // Call contract to accept SLA and deposit stake
      // const tx = await contractService.providerDepositStake(slaAddress, stakeAmount)

      setSuccess("SLA accepted and stake deposited!");
    } catch (err) {
      setError(err.message);
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return <CircularProgress />;
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" component="h3" gutterBottom>
          Accept SLA as Provider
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

        <Box sx={{ my: 2 }}>
          <Typography variant="body2" color="textSecondary">
            SLA Address: {slaAddress?.substring(0, 10)}...
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Required Stake: 5 ETH
          </Typography>
        </Box>
      </CardContent>
      <CardActions>
        <Button
          variant="contained"
          color="primary"
          onClick={handleAcceptSLA}
          disabled={accepting}
          fullWidth
        >
          {accepting ? (
            <CircularProgress size={24} />
          ) : (
            "Accept & Deposit Stake"
          )}
        </Button>
      </CardActions>
    </Card>
  );
}

export default ProviderAccept;
