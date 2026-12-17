import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import contractService from "../services/contractService";
import apiService from "../services/apiService";
import PageHeader from "../components/PageHeader";
import { tokens } from "../theme";

export default function DiagnosticsPage() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);

  const runDiagnostics = useCallback(async () => {
    setLoading(true);
    const newResults = [];
    const push = (step, status = "running", message) => {
      newResults.push({ step, status, message });
      setResults([...newResults]);
    };
    const complete = (message) => {
      newResults[newResults.length - 1].status = "success";
      newResults[newResults.length - 1].message = message;
      setResults([...newResults]);
    };

    try {
      push("Backend API");
      await apiService.getHealth();
      complete("Backend API is reachable");

      push("Wallet provider");
      await contractService.initializeProvider();
      complete("Wallet provider connected");

      push("Contract address");
      const factoryAddress = contractService.getContractAddress();
      complete(`Factory address: ${factoryAddress}`);

      push("Contract deployment");
      await contractService.verifyContractDeployment();
      complete("Contract is deployed and callable");

      push("Signer");
      const address = await contractService.getSignerAddress();
      const balance = await contractService.getUserBalance(address);
      complete(`Connected as ${address} (${balance} ETH)`);

      push("All checks", "success", "System ready for SLA operations");
    } catch (error) {
      const last = newResults[newResults.length - 1];
      if (last) {
        last.status = "error";
        last.message = error.message;
      }
      newResults.push({
        step: "Diagnostics failed",
        status: "error",
        message: "Fix the failing check above and run the diagnostics again.",
      });
      setResults([...newResults]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runDiagnostics();
  }, [runDiagnostics]);

  const getIcon = (status) => {
    if (status === "success") return <CheckCircleOutlineIcon sx={{ color: tokens.color.success }} />;
    if (status === "error") return <ErrorOutlineIcon sx={{ color: tokens.color.error }} />;
    return <HourglassEmptyIcon sx={{ color: tokens.color.info }} />;
  };

  const hasError = results.some((r) => r.status === "error");

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="System diagnostics"
        description="Checks the backend, wallet, contract address and signer in one pass."
        actions={
          <Button variant="outlined" onClick={runDiagnostics} disabled={loading}>
            {loading ? "Running..." : "Run again"}
          </Button>
        }
      />

      <Card sx={{ mb: 3 }}>
        <CardHeader title="Checks" />
        <CardContent sx={{ pt: 1 }}>
          <List disablePadding>
            {results.map((result, index) => (
              <Box key={result.step}>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon sx={{ minWidth: 36 }}>{getIcon(result.status)}</ListItemIcon>
                  <ListItemText
                    primary={result.step}
                    secondary={result.message}
                    primaryTypographyProps={{ fontSize: "0.875rem", fontWeight: 600 }}
                    secondaryTypographyProps={{ fontSize: "0.8125rem" }}
                  />
                </ListItem>
                {index < results.length - 1 && <Divider />}
              </Box>
            ))}
          </List>
        </CardContent>
      </Card>

      {hasError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Setup required
          </Typography>
          <Box component="ol" sx={{ pl: 2, m: 0 }}>
            <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
              Deploy the contracts and set <code>VITE_CONTRACT_ADDRESS</code> in <code>frontend/.env</code>.
            </Typography>
            <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
              Start the backend and point <code>VITE_API_BASE_URL</code> at it.
            </Typography>
            <Typography component="li" variant="body2">
              Connect MetaMask to the network configured by <code>VITE_CHAIN_ID</code>.
            </Typography>
          </Box>
        </Alert>
      )}

      {!hasError && !loading && results.length > 0 && (
        <Alert severity="success">All systems operational. You can create and manage SLAs.</Alert>
      )}
    </Container>
  );
}
