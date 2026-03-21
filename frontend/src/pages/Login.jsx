import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  Grid,
  CircularProgress,
  Divider,
  Chip,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import useAuthStore from "../store/authStore";
import walletService from "../services/walletService";
import contractService from "../services/contractService";

const StyledContainer = styled(Container)(({ theme }) => ({
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
}));

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(4),
  borderRadius: "12px",
  boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
  maxWidth: "450px",
  width: "100%",
}));

const LogoBox = styled(Box)(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  marginBottom: theme.spacing(3),
  backgroundColor: theme.palette.primary.main,
  borderRadius: "50%",
  width: "60px",
  height: "60px",
  margin: "0 auto 24px",
  color: "white",
}));

function Login() {
  const navigate = useNavigate();
  const { login, loginWithWallet } = useAuthStore();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [role, setRole] = useState("client");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [walletAvailable, setWalletAvailable] = useState(false);
  const [loginMode, setLoginMode] = useState("form"); // 'form' or 'wallet'
  const [connectedAccount, setConnectedAccount] = useState(null);

  // Check wallet availability on mount
  useEffect(() => {
    const checkWallet = async () => {
      const available = walletService.isWalletAvailable();
      setWalletAvailable(available);

      // Check if user was previously connected
      if (available) {
        const account = await walletService.getAccount();
        if (account) {
          setConnectedAccount(account);
        }
      }
    };

    checkWallet();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleRoleChange = (event, newRole) => {
    if (newRole) {
      setRole(newRole);
    }
  };

  const validateForm = () => {
    if (!formData.email || !formData.password) {
      setError("Please fill in all fields");
      return false;
    }
    if (!formData.email.includes("@")) {
      setError("Please enter a valid email");
      return false;
    }
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }
    return true;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Simulate API call - In production, call your backend
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Mock user data based on role
      const userData = {
        id: Math.random().toString(36).substr(2, 9),
        email: formData.email,
        name: formData.email.split("@")[0],
        role: role,
      };

      // Mock token
      const token = `token_${Math.random().toString(36).substr(2, 9)}`;

      login(userData, role, token);

      // Redirect based on role
      const redirectPath = role === "admin" ? "/admin" : "/dashboard";
      navigate(redirectPath);
    } catch (err) {
      setError("Login failed. Please try again.");
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleWalletConnect = async () => {
    setError(null);
    setLoading(true);

    try {
      // Request wallet connection
      const { account } = await walletService.requestAccount();
      setConnectedAccount(account);

      // Get user profile from contract
      try {
        const profile = await contractService.getUserProfile(account);
        const derivedRole = profile.role;

        // Auto-login with wallet
        loginWithWallet(account, derivedRole, {
          name: `${account.slice(0, 6)}...${account.slice(-4)}`,
          address: account,
          balance: profile.balance,
        });

        // Redirect based on derived role
        const redirectPath = derivedRole === "admin" ? "/admin" : "/dashboard";
        navigate(redirectPath);
      } catch (contractError) {
        // If contract call fails, still allow login with derived role 'client'
        console.warn("Could not fetch profile from contract:", contractError);
        loginWithWallet(account, "client", {
          name: `${account.slice(0, 6)}...${account.slice(-4)}`,
          address: account,
        });
        navigate("/dashboard");
      }
    } catch (err) {
      const errorMsg = err.message || "Failed to connect wallet";
      setError(errorMsg);
      console.error("Wallet connection error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoRole) => {
    const demoData = {
      id: `demo_${demoRole}`,
      email: `${demoRole}@parametricsla.com`,
      name: demoRole.charAt(0).toUpperCase() + demoRole.slice(1),
      role: demoRole,
      isDemo: true,
    };

    const token = `demo_token_${Math.random().toString(36).substr(2, 9)}`;
    login(demoData, demoRole, token);

    const redirectPath = demoRole === "admin" ? "/admin" : "/dashboard";
    navigate(redirectPath);
  };

  return (
    <StyledContainer maxWidth="sm">
      <StyledPaper elevation={10}>
        <LogoBox>
          <LockOutlinedIcon sx={{ fontSize: 32 }} />
        </LogoBox>

        <Typography
          variant="h5"
          component="h1"
          align="center"
          gutterBottom
          sx={{ fontWeight: 700, mb: 1 }}
        >
          Parametric SLA DApp
        </Typography>

        <Typography
          variant="body2"
          align="center"
          color="textSecondary"
          sx={{ mb: 3 }}
        >
          Secure Service Level Agreement Management
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Login Mode Toggle */}
        {walletAvailable && (
          <Box sx={{ mb: 3 }}>
            <ToggleButtonGroup
              fullWidth
              value={loginMode}
              exclusive
              onChange={(e, newMode) => {
                if (newMode) setLoginMode(newMode);
              }}
              size="small"
            >
              <ToggleButton value="form" sx={{ py: 1 }}>
                <Typography variant="body2">Email</Typography>
              </ToggleButton>
              <ToggleButton value="wallet" sx={{ py: 1 }}>
                <AccountBalanceWalletIcon sx={{ mr: 0.5, fontSize: 18 }} />
                <Typography variant="body2">Wallet</Typography>
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>
        )}

        {/* Email/Password Form */}
        {loginMode === "form" && (
          <Box
            component="form"
            onSubmit={handleLogin}
            sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
          >
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                Select Role
              </Typography>

              <ToggleButtonGroup
                fullWidth
                value={role}
                exclusive
                onChange={handleRoleChange}
              >
                <ToggleButton value="client" sx={{ py: 1 }}>
                  Client
                </ToggleButton>
                <ToggleButton value="provider" sx={{ py: 1 }}>
                  Provider
                </ToggleButton>
                <ToggleButton value="admin" sx={{ py: 1 }}>
                  Admin
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <TextField
              fullWidth
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="your@email.com"
              variant="outlined"
              disabled={loading}
            />

            <TextField
              fullWidth
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="••••••••"
              variant="outlined"
              disabled={loading}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              sx={{
                py: 1.2,
                fontWeight: 600,
                textTransform: "none",
                fontSize: "16px",
              }}
            >
              {loading ? "Signing in..." : "Sign In"}
            </Button>

            <Box sx={{ borderTop: "1px solid #e0e0e0", pt: 2.5 }}>
              <Typography
                variant="caption"
                display="block"
                align="center"
                color="textSecondary"
                sx={{ mb: 2 }}
              >
                Quick Demo Access
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    size="small"
                    onClick={() => handleDemoLogin("client")}
                    disabled={loading}
                    sx={{ textTransform: "none" }}
                  >
                    Demo Client
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    size="small"
                    onClick={() => handleDemoLogin("provider")}
                    disabled={loading}
                    sx={{ textTransform: "none" }}
                  >
                    Demo Provider
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Box>
        )}

        {/* Wallet Login */}
        {loginMode === "wallet" && walletAvailable && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Paper
              sx={{
                p: 2,
                bgcolor: "primary.light",
                color: "primary.dark",
                borderRadius: "8px",
              }}
            >
              <Typography variant="body2">
                🔐 Connect your Web3 wallet to access the DApp with your
                on-chain identity. Your role will be derived from contract
                interactions.
              </Typography>
            </Paper>

            {connectedAccount && (
              <Chip
                icon={<AccountBalanceWalletIcon />}
                label={`${connectedAccount.slice(0, 6)}...${connectedAccount.slice(-4)}`}
                color="primary"
                variant="outlined"
                deleteIcon={
                  <Typography variant="caption">Connected</Typography>
                }
              />
            )}

            <Button
              fullWidth
              variant="contained"
              size="large"
              startIcon={
                loading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <AccountBalanceWalletIcon />
                )
              }
              onClick={handleWalletConnect}
              disabled={loading}
              sx={{
                py: 1.2,
                fontWeight: 600,
                textTransform: "none",
                fontSize: "16px",
              }}
            >
              {loading
                ? "Connecting..."
                : connectedAccount
                  ? "Continue with Wallet"
                  : "Connect MetaMask"}
            </Button>

            <Box sx={{ borderTop: "1px solid #e0e0e0", pt: 2.5 }}>
              <Typography
                variant="caption"
                display="block"
                align="center"
                color="textSecondary"
                sx={{ mb: 2 }}
              >
                Or use demo accounts
              </Typography>

              <Button
                fullWidth
                variant="outlined"
                size="small"
                onClick={() => handleDemoLogin("client")}
                disabled={loading}
                sx={{ textTransform: "none", mb: 1 }}
              >
                Demo Client
              </Button>

              <Button
                fullWidth
                variant="outlined"
                size="small"
                onClick={() => handleDemoLogin("provider")}
                disabled={loading}
                sx={{ textTransform: "none" }}
              >
                Demo Provider
              </Button>
            </Box>
          </Box>
        )}

        {/* MetaMask Not Available */}
        {!walletAvailable && loginMode === "wallet" && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Alert severity="warning">
              MetaMask is not installed. Please install it to use wallet login.
            </Alert>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => setLoginMode("form")}
              disabled={loading}
            >
              Back to Email Login
            </Button>
          </Box>
        )}

        {!walletAvailable && loginMode === "form" && (
          <Typography
            variant="caption"
            display="block"
            align="center"
            sx={{ mt: 3, color: "text.secondary" }}
          >
            Demo credentials: any email & password (min 6 chars)
          </Typography>
        )}
      </StyledPaper>
    </StyledContainer>
  );
}

export default Login;
