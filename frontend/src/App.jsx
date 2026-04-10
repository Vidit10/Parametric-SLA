import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ThemeProvider, createTheme, CssBaseline, Box } from "@mui/material";
import useAuthStore from "./store/authStore";

// Pages
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminUsers from "./pages/AdminUsers";
import AdminContractController from "./pages/AdminContractController";
import ClientDashboard from "./pages/ClientDashboard";
import CreateSLA from "./pages/CreateSLA";
import Dashboard from "./pages/Dashboard";
import SLAList from "./pages/SLAList";
import ProviderDashboard from "./pages/ProviderDashboard";
import SLAMetrics from "./pages/SLAMetrics";
import SLASettlement from "./pages/SLASettlement";
import DiagnosticsPage from "./pages/DiagnosticsPage";

// Components
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

// Create theme
const theme = createTheme({
  palette: {
    primary: {
      main: "#667eea",
      light: "#8b9ef5",
      dark: "#4c51bf",
    },
    secondary: {
      main: "#764ba2",
      light: "#9575d3",
      dark: "#5a3a7f",
    },
    success: {
      main: "#10b981",
      light: "#6ee7b7",
      dark: "#059669",
    },
    error: {
      main: "#ef4444",
      light: "#fca5a5",
      dark: "#dc2626",
    },
    warning: {
      main: "#f59e0b",
      light: "#fcd34d",
      dark: "#d97706",
    },
    info: {
      main: "#3b82f6",
      light: "#93c5fd",
      dark: "#1d4ed8",
    },
    background: {
      default: "#f9fafb",
      paper: "#ffffff",
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontWeight: 700, letterSpacing: "-0.5px" },
    h2: { fontWeight: 700, letterSpacing: "-0.5px" },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          transition: "all 0.3s ease",
        },
        contained: {
          boxShadow: "0 4px 12px rgba(102, 126, 234, 0.4)",
          "&:hover": { boxShadow: "0 8px 24px rgba(102, 126, 234, 0.6)" },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: "12px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: { "& .MuiOutlinedInput-root": { borderRadius: "8px" } },
      },
    },
  },
});

function AppLayout({ children }) {
  const { isAuthenticated } = useAuthStore();

  return (
    <>
      {isAuthenticated && <Navbar />}
      <Box
        sx={{
          backgroundColor: "#f9fafb",
          minHeight: isAuthenticated ? "calc(100vh - 64px)" : "100vh",
        }}
      >
        {children}
      </Box>
    </>
  );
}

function App() {
  const { isAuthenticated } = useAuthStore();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={
              isAuthenticated ? (
                <Navigate
                  to={
                    useAuthStore.getState().role === "admin"
                      ? "/admin"
                      : "/dashboard"
                  }
                  replace
                />
              ) : (
                <Login />
              )
            }
          />

          {/* Diagnostics (public, no auth required) */}
          <Route
            path="/diagnostics"
            element={
              <AppLayout>
                <DiagnosticsPage />
              </AppLayout>
            }
          />

          {/* Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AppLayout>
                  <AdminDashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute requiredRole="admin">
                <AppLayout>
                  <AdminAnalytics />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requiredRole="admin">
                <AppLayout>
                  <AdminUsers />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/contracts"
            element={
              <ProtectedRoute requiredRole="admin">
                <AppLayout>
                  <AdminContractController />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <ClientDashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/create-sla"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <CreateSLA />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/sla-list"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <SLAList />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/provider-dashboard"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <ProviderDashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-stakes"
            element={<Navigate to="/provider-dashboard" replace />}
          />

          <Route
            path="/sla/:slaAddress/metrics"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <SLAMetrics />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/sla/:slaId/settlement"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <SLASettlement />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          {/* Unauthorized Route */}
          <Route
            path="/unauthorized"
            element={
              <AppLayout>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minHeight: "100vh",
                  }}
                >
                  <Box sx={{ textAlign: "center" }}>
                    <h1>403 - Access Denied</h1>
                    <p>You do not have permission to access this resource.</p>
                  </Box>
                </Box>
              </AppLayout>
            }
          />

          {/* Default Route */}
          <Route
            path="/"
            element={
              <Navigate
                to={isAuthenticated ? "/dashboard" : "/login"}
                replace
              />
            }
          />

          {/* 404 */}
          <Route
            path="*"
            element={
              <AppLayout>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minHeight: "100vh",
                  }}
                >
                  <Box sx={{ textAlign: "center" }}>
                    <h1>404 - Page Not Found</h1>
                    <p>The page you are looking for does not exist.</p>
                  </Box>
                </Box>
              </AppLayout>
            }
          />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
