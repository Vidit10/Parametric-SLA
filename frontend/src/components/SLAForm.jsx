import React from "react";
import { Container, Box, Button } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import CreateSLA from "../pages/CreateSLA";

function SLAForm() {
  return (
    <Container maxWidth="sm">
      <Box sx={{ py: 4 }}>
        <Button component={RouterLink} to="/" variant="outlined" sx={{ mb: 2 }}>
          ← Back to Dashboard
        </Button>
        <CreateSLA />
      </Box>
    </Container>
  );
}

export default SLAForm;
