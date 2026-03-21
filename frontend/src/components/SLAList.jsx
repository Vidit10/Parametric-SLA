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
} from "@mui/material";
import contractService from "../services/contractService";
import useSLAStore from "../store/slaStore";

function SLAList() {
  const { slas } = useSLAStore();
  const [details, setDetails] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDetails = async () => {
      setLoading(true);
      const newDetails = {};

      for (const slaAddress of slas) {
        try {
          // In a real implementation, you would fetch actual details from the contract
          newDetails[slaAddress] = {
            status: "ACTIVE",
            metric: "uptime",
            threshold: 95,
            currentValue: 98,
          };
        } catch (error) {
          console.error(`Failed to load details for ${slaAddress}:`, error);
        }
      }

      setDetails(newDetails);
      setLoading(false);
    };

    if (slas.length > 0) {
      loadDetails();
    } else {
      setLoading(false);
    }
  }, [slas]);

  if (loading) {
    return <Typography>Loading SLAs...</Typography>;
  }

  if (slas.length === 0) {
    return (
      <Alert severity="info">No SLAs found. Create one to get started!</Alert>
    );
  }

  return (
    <Grid container spacing={2}>
      {slas.map((slaAddress) => {
        const detail = details[slaAddress] || {};
        const statusColor = detail.status === "ACTIVE" ? "success" : "error";

        return (
          <Grid item xs={12} md={6} key={slaAddress}>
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
                      {detail.metric || "SLA"} Contract
                    </Typography>
                    <Typography color="textSecondary" variant="body2">
                      {slaAddress.substring(0, 10)}...
                    </Typography>
                  </Box>
                  <Chip
                    label={detail.status || "UNKNOWN"}
                    color={statusColor}
                  />
                </Box>

                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    Threshold: {detail.threshold}%
                  </Typography>
                  <Typography variant="body2">
                    Current Value: {detail.currentValue}%
                  </Typography>
                </Box>
              </CardContent>
              <CardActions>
                <Button size="small" href={`#/sla/${slaAddress}`}>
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
