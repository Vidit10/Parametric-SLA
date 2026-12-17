import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Typography,
} from "@mui/material";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import useAuthStore from "../store/authStore";
import walletService from "../services/walletService";
import contractService from "../services/contractService";
import apiService from "../services/apiService";
import { tokens } from "../theme";
import HowItWorksDialog from "../components/HowItWorksDialog";

const CHAIN_NAME = import.meta.env.VITE_CHAIN_NAME || "Local network";

const STEPS = [
  { title: "Create the agreement", body: "Set the metric, threshold, duration and payment. The payment is held in escrow." },
  { title: "Provider accepts and stakes", body: "Both deposits are locked in the same contract before monitoring starts." },
  { title: "Settle automatically", body: "The contract pays the client on a breach or the provider when the period ends." },
];

const redirectPathForRole = (role) => {
  if (role === "admin") return "/admin";
  if (role === "provider") return "/provider-dashboard";
  return "/dashboard";
};

function Login() {
  const navigate = useNavigate();
  const { loginWithWallet } = useAuthStore();

  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [walletAvailable, setWalletAvailable] = useState(false);
  const [connectedAccount, setConnectedAccount] = useState(null);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  useEffect(() => {
    const checkWallet = async () => {
      const available = walletService.isWalletAvailable();
      setWalletAvailable(available);
      if (available) {
        const account = await walletService.getAccount();
        if (account) setConnectedAccount(account);
      }
    };
    checkWallet();
  }, []);

  const handleWalletConnect = async () => {
    setError(null);
    setLoading(true);

    try {
      await walletService.ensureNetwork();
      const { account } = await walletService.requestAccount();
      setConnectedAccount(account);

      const { message } = await apiService.getWalletMessage(account);
      const signature = await walletService.signMessage(message);
      const authResult = await apiService.walletLogin({ address: account, signature, message });

      const profile = await contractService.getUserProfile(account).catch(() => null);
      const role = authResult.role || authResult.user?.role || "client";

      loginWithWallet(account, role, {
        address: account,
        balance: profile?.balance || null,
        identity: authResult.identity || authResult.user?.identity || "customer",
        token: authResult.token,
      });

      navigate(redirectPathForRole(role));
    } catch (err) {
      const message =
        err?.message === "Failed to fetch"
          ? "Cannot reach the backend API. Make sure the backend is running and VITE_API_BASE_URL is configured."
          : err.message || "Failed to connect wallet";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", backgroundColor: tokens.color.background }}>
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          justifyContent: "space-between",
          width: "46%",
          maxWidth: 620,
          p: 6,
          color: "#fff",
          background: `linear-gradient(160deg, ${tokens.color.primaryDark} 0%, ${tokens.color.primary} 55%, ${tokens.color.secondary} 100%)`,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
          <Box
            aria-hidden="true"
            sx={{
              width: 34,
              height: 34,
              borderRadius: "10px",
              backgroundColor: "rgba(255,255,255,0.16)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: "0.875rem",
            }}
          >
            PS
          </Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 650 }}>
            Parametric SLA
          </Typography>
        </Box>

        <Box>
          <Typography variant="h2" sx={{ color: "#fff", mb: 2, maxWidth: "16ch" }}>
            Service agreements that settle themselves.
          </Typography>
          <Typography variant="body1" sx={{ color: "rgba(255,255,255,0.82)", maxWidth: "46ch", mb: 4 }}>
            Encode the terms once. The escrow, the metric readings and the payout all live in the same
            smart contract.
          </Typography>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {STEPS.map((step, index) => (
              <Box key={step.title} sx={{ display: "flex", gap: 1.5 }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    backgroundColor: "rgba(255,255,255,0.16)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    flexShrink: 0,
                    mt: 0.25,
                  }}
                >
                  {index + 1}
                </Box>
                <Box>
                  <Typography variant="subtitle2" sx={{ color: "#fff" }}>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.78)" }}>
                    {step.body}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>

        <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.7)" }}>
          Non-custodial escrow. Settlement rules are enforced on-chain.
        </Typography>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 2.5, sm: 4 },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: 420,
            p: { xs: 3, sm: 4 },
            borderRadius: 3,
            border: `1px solid ${tokens.color.border}`,
            boxShadow: tokens.shadow.card,
          }}
        >
          <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", gap: 1.25, mb: 3 }}>
            <Box
              aria-hidden="true"
              sx={{
                width: 32,
                height: 32,
                borderRadius: "9px",
                background: `linear-gradient(135deg, ${tokens.color.primary} 0%, ${tokens.color.secondary} 100%)`,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.8125rem",
              }}
            >
              PS
            </Box>
            <Typography variant="subtitle1">Parametric SLA</Typography>
          </Box>

          <Box
            aria-hidden="true"
            sx={{
              width: 44,
              height: 44,
              borderRadius: "12px",
              backgroundColor: tokens.color.primarySoft,
              color: tokens.color.primary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mb: 2,
            }}
          >
            <LockOutlinedIcon />
          </Box>

          <Typography variant="h5" component="h1" sx={{ mb: 0.75 }}>
            Sign in with your wallet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Your wallet is your identity. Signing the login message is free and does not create a
            transaction.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {walletAvailable ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {connectedAccount && (
                <Chip
                  icon={<AccountBalanceWalletOutlinedIcon />}
                  label={`${connectedAccount.slice(0, 6)}...${connectedAccount.slice(-4)}`}
                  variant="outlined"
                  sx={{ alignSelf: "flex-start" }}
                />
              )}

              <Button
                fullWidth
                variant="contained"
                size="large"
                startIcon={
                  loading ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <AccountBalanceWalletOutlinedIcon />
                  )
                }
                onClick={handleWalletConnect}
                disabled={loading}
                sx={{ minHeight: 46 }}
              >
                {loading ? "Connecting..." : connectedAccount ? "Continue with wallet" : "Connect MetaMask"}
              </Button>

              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                <Chip size="small" variant="outlined" label={`Network: ${CHAIN_NAME}`} />
                <Typography variant="caption" color="text.secondary">
                  MetaMask will prompt to switch if needed.
                </Typography>
              </Box>
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Alert severity="warning">
                MetaMask is not installed. Install the browser extension to sign in.
              </Alert>
              <Button
                fullWidth
                variant="outlined"
                component="a"
                href="https://metamask.io/download/"
                target="_blank"
                rel="noreferrer"
              >
                Get MetaMask
              </Button>
            </Box>
          )}

          <Divider sx={{ my: 3 }} />

          <Button variant="text" onClick={() => setHowItWorksOpen(true)} sx={{ px: 0 }}>
            How does settlement work?
          </Button>
        </Paper>
      </Box>

      <HowItWorksDialog open={howItWorksOpen} onClose={() => setHowItWorksOpen(false)} />
    </Box>
  );
}

export default Login;
