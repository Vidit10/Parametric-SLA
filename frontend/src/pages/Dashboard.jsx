import React from "react";
import { Box, Container, Typography, Button } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import CreateSLA from "./CreateSLA";
import SLAList from "../components/SLAList";
import EventListener from "../components/EventListener";
import { useContractConnection } from "../hooks/useContract";

function Dashboard() {
  const { connected, account } = useContractConnection();

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          SLA Dashboard
        </Typography>
        {connected && (
          <Typography variant="body2" color="textSecondary">
            Connected: {account?.substring(0, 10)}...
          </Typography>
        )}
      </Box>

      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          Create New SLA
        </Typography>
        <CreateSLA />
      </Box>

      <Box sx={{ mb: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom>
          Active SLAs
        </Typography>
        <SLAList />
      </Box>

      <Box>
        <Typography variant="h5" component="h2" gutterBottom>
          Events
        </Typography>
        <EventListener />
      </Box>
    </Container>
  );
}

export default Dashboard;
