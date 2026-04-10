import React from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Menu,
  MenuItem,
  Avatar,
  styled,
  Container,
  Divider,
  Chip,
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import MenuIcon from "@mui/icons-material/Menu";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import useAuthStore from "../store/authStore";
import walletService from "../services/walletService";

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
  backdropFilter: "blur(8px)",
}));

const StyledToolbar = styled(Toolbar)(({ theme }) => ({
  display: "flex",
  justifyContent: "space-between",
  padding: theme.spacing(1, 2),
}));

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    role,
    logout,
    walletAddress,
    isWalletConnected,
    disconnectWallet,
  } = useAuthStore();
  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleClose();
    logout();
    navigate("/login");
  };

  const handleDisconnectWallet = () => {
    handleClose();
    walletService.disconnect();
    disconnectWallet();
    logout();
    navigate("/login");
  };

  const getNavLinks = () => {
    const links = [];

    if (role === "admin") {
      links.push({ label: "Dashboard", path: "/admin" });
      links.push({ label: "Contracts", path: "/admin/contracts" });
      links.push({ label: "Analytics", path: "/admin/analytics" });
      links.push({ label: "Users", path: "/admin/users" });
    } else if (role === "client") {
      links.push({ label: "Dashboard", path: "/dashboard" });
      links.push({ label: "Create SLA", path: "/create-sla" });
      links.push({ label: "My SLAs", path: "/sla-list" });
    } else if (role === "provider") {
      links.push({ label: "Dashboard", path: "/provider-dashboard" });
      links.push({ label: "Available SLAs", path: "/sla-list" });
    }

    return links;
  };

  const navLinks = getNavLinks();
  const displayName = user?.name || user?.email || "User";
  const displayAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : null;

  return (
    <StyledAppBar position="sticky">
      <StyledToolbar>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            cursor: "pointer",
          }}
          onClick={() => navigate(role === "admin" ? "/admin" : "/dashboard")}
        >
          <Avatar
            sx={{
              background: "rgba(255, 255, 255, 0.2)",
              color: "white",
              fontWeight: 700,
              width: 40,
              height: 40,
            }}
          >
            P
          </Avatar>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              letterSpacing: "-0.5px",
              display: { xs: "none", sm: "block" },
            }}
          >
            Parametric SLA
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 3, alignItems: "center" }}>
          <Box sx={{ display: { xs: "none", md: "flex" }, gap: 2 }}>
            {navLinks.map((link) => (
              <Button
                key={link.path}
                color="inherit"
                onClick={() => navigate(link.path)}
                sx={{
                  fontWeight: 500,
                  fontSize: "14px",
                  textTransform: "none",
                  borderBottom:
                    location.pathname === link.path
                      ? "2px solid white"
                      : "none",
                  pb: 0.5,
                  "&:hover": {
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    borderRadius: "4px",
                  },
                }}
              >
                {link.label}
              </Button>
            ))}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Avatar
              onClick={handleMenu}
              sx={{
                width: 36,
                height: 36,
                cursor: "pointer",
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                border: "2px solid rgba(255, 255, 255, 0.4)",
                "&:hover": {
                  backgroundColor: "rgba(255, 255, 255, 0.3)",
                },
              }}
            >
              {displayName?.charAt(0).toUpperCase()}
            </Avatar>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleClose}
            >
              <MenuItem disabled onClick={handleClose}>
                <Typography variant="body2">
                  <strong>{displayName}</strong>
                </Typography>
              </MenuItem>

              {user?.email && (
                <MenuItem disabled onClick={handleClose}>
                  <Typography variant="caption" color="textSecondary">
                    {user.email}
                  </Typography>
                </MenuItem>
              )}

              {isWalletConnected && walletAddress && (
                <>
                  <MenuItem disabled onClick={handleClose}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <AccountBalanceWalletIcon sx={{ fontSize: 16 }} />
                      <Typography variant="caption" color="textSecondary">
                        {displayAddress}
                      </Typography>
                    </Box>
                  </MenuItem>
                  <Divider />
                </>
              )}

              <MenuItem disabled onClick={handleClose}>
                <Typography
                  variant="caption"
                  sx={{ bgcolor: "#f0f0f0", px: 1, py: 0.5, borderRadius: 1 }}
                >
                  Role: <strong>{role?.toUpperCase()}</strong>
                </Typography>
              </MenuItem>

              <Divider />

              <MenuItem
                onClick={() => {
                  handleClose();
                  navigate("/diagnostics");
                }}
              >
                System Diagnostics
              </MenuItem>

              {isWalletConnected && walletAddress ? (
                <MenuItem
                  onClick={handleDisconnectWallet}
                  sx={{ color: "error.main" }}
                >
                  Disconnect Wallet & Logout
                </MenuItem>
              ) : (
                <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
                  Logout
                </MenuItem>
              )}
            </Menu>
          </Box>
        </Box>
      </StyledToolbar>
    </StyledAppBar>
  );
}

export default Navbar;
