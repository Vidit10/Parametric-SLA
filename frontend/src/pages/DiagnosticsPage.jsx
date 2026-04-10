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
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
} from "@mui/material";
import {
  CheckCircle,
  Error as ErrorIcon,
  HourglassEmpty,
} from "@mui/icons-material";
import contractService from "../services/contractService";

export default function DiagnosticsPage() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);

  const runDiagnostics = async () => {
    setLoading(true);
    const newResults = [];

    try {
      // Step 1: Initialize provider
      newResults.push({
        step: "Initialize Web3 Provider",
        status: "running",
      });
      setResults([...newResults]);

      await contractService.initializeProvider();
      newResults[0].status = "success";
      newResults[0].message = "Connected to Hardhat network";
      setResults([...newResults]);

      // Step 2: Check contract address
      newResults.push({
        step: "Check Contract Address",
        status: "running",
      });
      setResults([...newResults]);

      const factoryAddress = contractService.getContractAddress();
      newResults[1].status = "success";
      newResults[1].message = `Address: ${factoryAddress}`;
      setResults([...newResults]);

      // Step 3: Verify deployment
      newResults.push({
        step: "Verify Contract Deployment",
        status: "running",
      });
      setResults([...newResults]);

      await contractService.verifyContractDeployment();
      newResults[2].status = "success";
      newResults[2].message = "Contract is deployed and callable";
      setResults([...newResults]);

      // Step 4: Check signer
      newResults.push({
        step: "Check Signer",
        status: "running",
      });
      setResults([...newResults]);

      const signer = contractService.signer;
      if (signer) {
        const address = await contractService.getSignerAddress();
        newResults[3].status = "success";
        newResults[3].message = `Connected as ${address}`;
      } else {
        throw new Error("No signer available");
      }
      setResults([...newResults]);

      // All tests passed
      newResults.push({
        step: "All Diagnostics",
        status: "success",
        message: "✅ System ready for SLA creation!",
      });
      setResults([...newResults]);
    } catch (error) {
      const lastIndex = newResults.length - 1;
      newResults[lastIndex].status = "error";
      newResults[lastIndex].message = error.message;
      
      // Mark all subsequent steps as skipped
      newResults.push({
        step: "Diagnostics Failed",
        status: "error",
        message: "Could not complete diagnostics. Check the console for details.",
      });

      setResults([...newResults]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto-run diagnostics on mount
    runDiagnostics();
  }, []);

  const getIcon = (status) => {
    switch (status) {
      case "success":
        return <CheckCircle sx={{ color: "#4caf50" }} />;
      case "error":
        return <ErrorIcon sx={{ color: "#f44336" }} />;
      case "running":
        return <HourglassEmpty sx={{ color: "#2196f3" }} />;
      default:
        return null;
    }
  };

  return (
    <Box sx={{ maxWidth: 700, mx: "auto", pt: 4, pb: 6, px: 2 }}>
      <Card>
        <CardHeader
          title="System Diagnostics"
          subheader="Verify your setup is correct"
        />
        <CardContent>
          {loading && (
            <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
              <CircularProgress />
            </Box>
          )}

          {results.length > 0 && (
            <>
              <List>
                {results.map((result, index) => (
                  <Box key={index}>
                    <ListItem>
                      <ListItemIcon>{getIcon(result.status)}</ListItemIcon>
                      <ListItemText
                        primary={result.step}
                        secondary={result.message}
                        primaryTypographyProps={{
                          sx: { fontWeight: result.status === "error" ? "bold" : "normal" },
                        }}
                      />
                    </ListItem>
                    {index < results.length - 1 && <Divider />}
                  </Box>
                ))}
              </List>

              {!loading && (
                <Box sx={{ mt: 3 }}>
                  <Button
                    variant="contained"
                    onClick={runDiagnostics}
                    fullWidth
                  >
                    Run Again
                  </Button>
                </Box>
              )}

              {results.some((r) => r.status === "error") && (
                <Alert severity="error" sx={{ mt: 3 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold" }}>
                    Setup Required
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    The contract is not deployed at the configured address. Follow these steps:
                  </Typography>
                  <Box component="ol" sx={{ pl: 2, mb: 1 }}>
                    <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
                      Open a terminal and stop Hardhat (Ctrl+C in contracts terminal)
                    </Typography>
                    <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
                      Restart Hardhat: <code>npm run dev:contracts</code>
                    </Typography>
                    <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
                      In another terminal, deploy: <code>cd contracts && npx hardhat run scripts/deploy.js --network localhost</code>
                    </Typography>
                    <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
                      Copy the new contract address from the deployment output
                    </Typography>
                    <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
                      Update <code>VITE_CONTRACT_ADDRESS</code> in <code>frontend/.env</code>
                    </Typography>
                    <Typography component="li" variant="body2" sx={{ mb: 0.5 }}>
                      Reload this page (F5)
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ fontStyle: "italic" }}>
                    Then click "Run Again" to verify.
                  </Typography>
                </Alert>
              )}

              {results.some((r) => r.status === "success") && !results.some((r) => r.status === "error") && (
                <Alert severity="success" sx={{ mt: 3 }}>
                  ✅ All systems operational! You can now <strong>Create SLA</strong>
                </Alert>
              )}
            </>
          )}

          {results.length === 0 && !loading && (
            <Button
              variant="contained"
              onClick={runDiagnostics}
              fullWidth
            >
              Start Diagnostics
            </Button>
          )}

          <Paper sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5" }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold" }}>
              💡 Troubleshooting Tips
            </Typography>
            <Typography variant="body2" sx={{ mb: 1 }}>
              <strong>Contract not found:</strong> Make sure Hardhat is running on port 8545
            </Typography>
            <Typography variant="body2" sx={{ mb: 1 }}>
              <strong>MetaMask network:</strong> Switch to Hardhat network (Localhost 8545)
            </Typography>
            <Typography variant="body2">
              <strong>Fresh Hardhat:</strong> Always redeploy after restarting Hardhat
            </Typography>
          </Paper>

          <Button
            variant="outlined"
            onClick={() => {
              // Open browser console
              console.log("📋 Diagnostics Summary:");
              results.forEach((r) => {
                console.log(`  ${r.step}: ${r.status} - ${r.message}`);
              });
            }}
            fullWidth
            sx={{ mt: 2 }}
          >
            View Console Logs
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}
