import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider, CssBaseline, Box, CircularProgress, Typography } from "@mui/material";
import useAuthStore from "./store/authStore";
import theme from "./theme";
import AppShell from "./components/AppShell";
import ProtectedRoute from "./components/ProtectedRoute";

const Login = lazy(() => import("./pages/Login"));
const ClientDashboard = lazy(() => import("./pages/ClientDashboard"));
const ProviderDashboard = lazy(() => import("./pages/ProviderDashboard"));
const CreateSLA = lazy(() => import("./pages/CreateSLA"));
const SLAList = lazy(() => import("./pages/SLAList"));
const SLAMetrics = lazy(() => import("./pages/SLAMetrics"));
const SLASettlement = lazy(() => import("./pages/SLASettlement"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminAnalytics = lazy(() => import("./pages/AdminAnalytics"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const AdminContractController = lazy(() => import("./pages/AdminContractController"));
const DiagnosticsPage = lazy(() => import("./pages/DiagnosticsPage"));

const homePathForRole = (role) => {
  if (role === "admin") return "/admin";
  if (role === "provider") return "/provider-dashboard";
  return "/dashboard";
};

function PageFallback() {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1.5,
        minHeight: "50vh",
      }}
    >
      <CircularProgress size={28} />
      <Typography variant="body2" color="text.secondary">
        Loading...
      </Typography>
    </Box>
  );
}

function Protected({ children, requiredRole }) {
  return (
    <ProtectedRoute requiredRole={requiredRole}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

function App() {
  const { isAuthenticated, role } = useAuthStore();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route
              path="/login"
              element={isAuthenticated ? <Navigate to={homePathForRole(role)} replace /> : <Login />}
            />

            <Route
              path="/diagnostics"
              element={
                isAuthenticated ? (
                  <AppShell>
                    <DiagnosticsPage />
                  </AppShell>
                ) : (
                  <DiagnosticsPage />
                )
              }
            />

            <Route
              path="/admin"
              element={
                <Protected requiredRole="admin">
                  <AdminDashboard />
                </Protected>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <Protected requiredRole="admin">
                  <AdminAnalytics />
                </Protected>
              }
            />
            <Route
              path="/admin/users"
              element={
                <Protected requiredRole="admin">
                  <AdminUsers />
                </Protected>
              }
            />
            <Route
              path="/admin/contracts"
              element={
                <Protected requiredRole="admin">
                  <AdminContractController />
                </Protected>
              }
            />

            <Route
              path="/dashboard"
              element={
                <Protected>
                  <ClientDashboard />
                </Protected>
              }
            />
            <Route
              path="/create-sla"
              element={
                <Protected>
                  <CreateSLA />
                </Protected>
              }
            />
            <Route
              path="/sla-list"
              element={
                <Protected>
                  <SLAList />
                </Protected>
              }
            />
            <Route
              path="/provider-dashboard"
              element={
                <Protected>
                  <ProviderDashboard />
                </Protected>
              }
            />
            <Route path="/my-stakes" element={<Navigate to="/provider-dashboard" replace />} />

            <Route
              path="/sla/:slaAddress/metrics"
              element={
                <Protected>
                  <SLAMetrics />
                </Protected>
              }
            />
            <Route
              path="/sla/:slaId/settlement"
              element={
                <Protected>
                  <SLASettlement />
                </Protected>
              }
            />

            <Route
              path="/unauthorized"
              element={
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
                  <Box sx={{ textAlign: "center" }}>
                    <Typography variant="h4" sx={{ mb: 1 }}>
                      403 - Access denied
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      You do not have permission to access this resource.
                    </Typography>
                  </Box>
                </Box>
              }
            />

            <Route
              path="/"
              element={<Navigate to={isAuthenticated ? homePathForRole(role) : "/login"} replace />}
            />

            <Route
              path="*"
              element={
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
                  <Box sx={{ textAlign: "center" }}>
                    <Typography variant="h4" sx={{ mb: 1 }}>
                      404 - Page not found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      The page you are looking for does not exist.
                    </Typography>
                  </Box>
                </Box>
              }
            />
          </Routes>
        </Suspense>
      </Router>
    </ThemeProvider>
  );
}

export default App;
