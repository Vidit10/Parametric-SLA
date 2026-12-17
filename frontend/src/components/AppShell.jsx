import React, { useMemo, useState } from "react";
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import MonitorHeartOutlinedIcon from "@mui/icons-material/MonitorHeartOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import useAuthStore from "../store/authStore";
import walletService from "../services/walletService";
import { tokens } from "../theme";
import HowItWorksDialog from "./HowItWorksDialog";

const DRAWER_WIDTH = 248;
const CHAIN_NAME = import.meta.env.VITE_CHAIN_NAME || "Local network";

const navForRole = (role) => {
  if (role === "admin") {
    return [
      { label: "Overview", path: "/admin", icon: <DashboardOutlinedIcon /> },
      { label: "Contracts", path: "/admin/contracts", icon: <GavelOutlinedIcon /> },
      { label: "Analytics", path: "/admin/analytics", icon: <InsightsOutlinedIcon /> },
      { label: "Users", path: "/admin/users", icon: <PeopleOutlineIcon /> },
    ];
  }
  if (role === "provider") {
    return [
      { label: "Dashboard", path: "/provider-dashboard", icon: <DashboardOutlinedIcon /> },
      { label: "My SLAs", path: "/sla-list", icon: <ListAltOutlinedIcon /> },
    ];
  }
  return [
    { label: "Dashboard", path: "/dashboard", icon: <DashboardOutlinedIcon /> },
    { label: "Create SLA", path: "/create-sla", icon: <AddCircleOutlineIcon /> },
    { label: "My SLAs", path: "/sla-list", icon: <ListAltOutlinedIcon /> },
  ];
};

const homePathForRole = (role) => {
  if (role === "admin") return "/admin";
  if (role === "provider") return "/provider-dashboard";
  return "/dashboard";
};

function BrandMark({ compact = false }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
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
          fontSize: "0.875rem",
          flexShrink: 0,
        }}
      >
        PS
      </Box>
      {!compact && (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ lineHeight: 1.2, whiteSpace: "nowrap" }}>
            Parametric SLA
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.2 }}>
            Escrow-backed agreements
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default function AppShell({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, walletAddress, isWalletConnected, logout, disconnectWallet } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  const navItems = useMemo(() => navForRole(role), [role]);
  const displayName = user?.name || walletAddress || "Account";
  const displayAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : null;

  const go = (path) => {
    setMobileOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setMenuAnchor(null);
    logout();
    navigate("/login");
  };

  const handleDisconnect = () => {
    setMenuAnchor(null);
    walletService.disconnect();
    disconnectWallet();
    logout();
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  const sidebarContent = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box sx={{ px: 2.5, pt: 2.5, pb: 2 }}>
        <Box
          role="button"
          tabIndex={0}
          onClick={() => go(homePathForRole(role))}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") go(homePathForRole(role));
          }}
          sx={{ cursor: "pointer", borderRadius: 2, outlineOffset: 4 }}
        >
          <BrandMark />
        </Box>
      </Box>

      <List sx={{ px: 1.5, py: 0.5, flex: 1 }} aria-label="Primary navigation">
        {navItems.map((item) => (
          <ListItemButton
            key={item.path}
            selected={isActive(item.path)}
            onClick={() => go(item.path)}
            sx={{ mb: 0.5 }}
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText
              primary={item.label}
              primaryTypographyProps={{ fontSize: "0.875rem", fontWeight: isActive(item.path) ? 600 : 500 }}
            />
          </ListItemButton>
        ))}
      </List>

      <Box sx={{ px: 1.5, pb: 1 }}>
        <List disablePadding>
          <ListItemButton onClick={() => setHowItWorksOpen(true)} sx={{ mb: 0.5 }}>
            <ListItemIcon>
              <HelpOutlineIcon />
            </ListItemIcon>
            <ListItemText primary="How it works" primaryTypographyProps={{ fontSize: "0.875rem", fontWeight: 500 }} />
          </ListItemButton>
          <ListItemButton onClick={() => go("/diagnostics")} selected={isActive("/diagnostics")}>
            <ListItemIcon>
              <MonitorHeartOutlinedIcon />
            </ListItemIcon>
            <ListItemText
              primary="System diagnostics"
              primaryTypographyProps={{ fontSize: "0.875rem", fontWeight: 500 }}
            />
          </ListItemButton>
        </List>
      </Box>

      <Divider />

      <Box sx={{ p: 2 }}>
        <Tooltip title="Network the wallet is expected to use">
          <Chip size="small" variant="outlined" label={CHAIN_NAME} sx={{ mb: 1.5, maxWidth: "100%" }} />
        </Tooltip>
        <Box
          role="button"
          tabIndex={0}
          onClick={(event) => setMenuAnchor(event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") setMenuAnchor(event.currentTarget);
          }}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.25,
            p: 1,
            borderRadius: 2,
            cursor: "pointer",
            "&:hover": { backgroundColor: tokens.color.surfaceMuted },
          }}
        >
          <Avatar
            sx={{
              width: 32,
              height: 32,
              bgcolor: tokens.color.primarySoft,
              color: tokens.color.primaryDark,
              fontSize: "0.8125rem",
              fontWeight: 700,
            }}
          >
            {walletAddress ? <PersonOutlineIcon sx={{ fontSize: 18 }} /> : displayName.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }} noWrap>
              {displayAddress || displayName}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ textTransform: "capitalize" }}>
              {role || "client"}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }} aria-label="Sidebar">
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
              borderRight: `1px solid ${tokens.color.border}`,
              backgroundColor: tokens.color.surface,
            },
          }}
          open
        >
          {sidebarContent}
        </Drawer>

        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box" },
          }}
        >
          {sidebarContent}
        </Drawer>
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            display: { xs: "block", md: "none" },
            backgroundColor: tokens.color.surface,
            color: tokens.color.text,
            borderBottom: `1px solid ${tokens.color.border}`,
          }}
        >
          <Toolbar sx={{ gap: 1 }}>
            <IconButton
              edge="start"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              sx={{ color: tokens.color.text }}
            >
              <MenuIcon />
            </IconButton>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <BrandMark compact />
            </Box>
            <IconButton aria-label="Account menu" onClick={(event) => setMenuAnchor(event.currentTarget)}>
              <Avatar
                sx={{
                  width: 30,
                  height: 30,
                  bgcolor: tokens.color.primarySoft,
                  color: tokens.color.primaryDark,
                  fontSize: "0.75rem",
                  fontWeight: 700,
                }}
              >
                {walletAddress ? <PersonOutlineIcon sx={{ fontSize: 17 }} /> : displayName.charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          {children}
        </Box>
      </Box>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {displayName}
          </Typography>
          {isWalletConnected && walletAddress && (
            <Typography variant="caption" color="text.secondary" className="mono">
              {displayAddress}
            </Typography>
          )}
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            go("/diagnostics");
          }}
        >
          System diagnostics
        </MenuItem>
        {isWalletConnected && walletAddress ? (
          <MenuItem onClick={handleDisconnect} sx={{ color: "error.main" }}>
            <LogoutIcon sx={{ fontSize: 18, mr: 1 }} />
            Disconnect wallet
          </MenuItem>
        ) : (
          <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
            <LogoutIcon sx={{ fontSize: 18, mr: 1 }} />
            Sign out
          </MenuItem>
        )}
      </Menu>

      <HowItWorksDialog open={howItWorksOpen} onClose={() => setHowItWorksOpen(false)} />
    </Box>
  );
}
