import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Button,
  Chip,
  Typography,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Stack,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import apiService from "../services/apiService";
import contractService from "../services/contractService";
import useAuthStore from "../store/authStore";

const statusColorMap = {
  CREATED: "default",
  FUNDED: "info",
  ACTIVE: "success",
  BREACHED: "error",
  SUCCESS: "success",
  DECLINED: "warning",
  DISPUTED: "warning",
  RESOLVED: "warning",
};

const isOverStatus = (status) => {
  return ["BREACHED", "SUCCESS", "DECLINED", "RESOLVED"].includes((status || "").toUpperCase());
};

const displayStatus = (status) => {
  return isOverStatus(status) ? `OVER (${status})` : status;
};

export default function SLAList() {
  const navigate = useNavigate();
  const { token, user, role } = useAuthStore();
  const [slas, setSlas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSLA, setSelectedSLA] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [slaToDelete, setSlaToDelete] = useState(null);

  const userAddress = useMemo(() => {
    return user?.address || user?.walletAddress || null;
  }, [user]);

  const loadSLAs = async () => {
    if (!token) {
      setError("You are not authenticated. Please login again.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await apiService.getUserSLAs(token);
      setSlas(result.slas || []);
      setError(null);
    } catch (err) {
      console.error("Failed to load SLAs:", err);
      setError(err.message || "Failed to load SLAs. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSLAs();
  }, [token]);

  const openDetails = async (sla) => {
    setSelectedSLA(sla);
    setDetailsOpen(true);
    setHistoryLoading(true);
    try {
      const result = await apiService.getSLAHistory(token, sla.sla_address);
      setHistory(result.history || []);
    } catch (err) {
      console.error("Failed to load SLA history:", err);
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const isProviderForSla = (sla) => {
    if (!userAddress) {
      return false;
    }
    return (sla.provider_address || "").toLowerCase() === userAddress.toLowerCase();
  };

  const isCustomerForSla = (sla) => {
    if (!userAddress) {
      return false;
    }
    return (sla.client_address || "").toLowerCase() === userAddress.toLowerCase();
  };

  const handleDeleteSLA = async (slaAddress) => {
    if (!slas || !Array.isArray(slas)) {
      setError("SLA list is not available. Please refresh the page.");
      return;
    }

    try {
      setDeleteLoading(true);
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"}/api/sla/${slaAddress}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete SLA");
      }

      // Remove from UI - with safety check
      setSlas((prevSlas) => {
        if (!prevSlas || !Array.isArray(prevSlas)) {
          return prevSlas;
        }
        return prevSlas.filter((s) => s.sla_address !== slaAddress);
      });
      
      setError(null);
      setDeleteConfirmOpen(false);
      setSlaToDelete(null);
    } catch (err) {
      console.error("Failed to delete SLA:", err);
      setError(err.message || "Failed to delete SLA");
    } finally {
      setDeleteLoading(false);
    }
  };

  const openDeleteConfirm = (sla) => {
    setSlaToDelete(sla);
    setDeleteConfirmOpen(true);
  };

  const handleAcceptSLA = async (sla) => {
    try {
      setDeleteLoading(true);

      let targetSlaAddress = sla.sla_address;

      if (!ethers.isAddress(targetSlaAddress)) {
        if (!sla.id) {
          throw new Error("SLA record ID missing; cannot resolve contract address.");
        }

        const resolveResponse = await fetch(
          `${import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"}/api/sla/resolve-address`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              recordId: sla.id,
              transactionHash: sla.transaction_hash || null,
            }),
          }
        );

        if (!resolveResponse.ok) {
          const errorData = await resolveResponse.json().catch(() => ({}));
          if (resolveResponse.status === 404) {
            targetSlaAddress = await contractService.resolveSLAAddressFromChain(sla);
          } else {
            throw new Error(errorData.error || "Could not resolve deployed contract address yet");
          }
        }

        if (resolveResponse.ok) {
          const resolved = await resolveResponse.json();
          targetSlaAddress = resolved.slaAddress;
        }

        if (!ethers.isAddress(targetSlaAddress)) {
          throw new Error("Resolved SLA address is invalid");
        }
      }

      if ((sla.provider_address || "").toLowerCase() !== (userAddress || "").toLowerCase()) {
        throw new Error(`Wrong wallet connected. Please switch to provider wallet ${sla.provider_address}.`);
      }
      
      console.log("📋 Accepting SLA - Depositing provider stake:", sla.provider_stake, "ETH");
      
      // First, deposit the provider stake to the contract
      const tx = await contractService.depositProviderStake(targetSlaAddress, sla.provider_stake);
      console.log("✅ Provider stake deposited:", tx);

      // Then record the acceptance event in backend
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"}/api/sla/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slaAddress: targetSlaAddress,
          eventType: "PROVIDER_ACCEPTED",
          provider: userAddress,
          client: sla.client_address,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to accept SLA");
      }

      // Refresh from backend so status/actions always match source of truth
      await loadSLAs();

      setError(null);
    } catch (err) {
      console.error("❌ Failed to accept SLA:", err);
      setError(err.message || "Failed to accept SLA");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeclineSLA = async (sla) => {
    if (!window.confirm("Are you sure you want to decline this SLA?")) {
      return;
    }

    try {
      setDeleteLoading(true);
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"}/api/sla/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slaAddress: sla.sla_address,
          eventType: "PROVIDER_DECLINED",
          provider: userAddress,
          client: sla.client_address,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to decline SLA");
      }

      // Update SLA status in UI - with safety check
      setSlas((prevSlas) => {
        if (!prevSlas || !Array.isArray(prevSlas)) {
          return prevSlas;
        }
        return prevSlas.map((s) =>
          s.sla_address === sla.sla_address ? { ...s, status: "DECLINED" } : s
        );
      });
    } catch (err) {
      console.error("Failed to decline SLA:", err);
      setError(err.message || "Failed to decline SLA");
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between" }}>
        <Box>
          <Typography variant="h4">My SLAs</Typography>
          <Typography variant="body2" color="textSecondary">
            Role: {role || "client"} {user?.identity ? `• Identity: ${user.identity}` : ""}
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          onClick={() => navigate("/create-sla")}
        >
          Create New SLA
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {slas.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: "center", py: 5 }}>
            <Typography color="textSecondary" sx={{ mb: 2 }}>
              No SLAs found for this wallet yet.
            </Typography>
            <Button variant="outlined" onClick={loadSLAs}>
              Refresh
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {slas.map((sla) => (
            <Grid item xs={12} md={6} key={sla.id || sla.sla_address}>
              <Card
                sx={{
                  transition: "transform 0.2s, boxShadow 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 24px rgba(0,0,0,0.15)",
                  },
                }}
              >
                <CardHeader
                  title={`${sla.metric_name || "Metric"} SLA`}
                  subheader={`Threshold: ${sla.threshold} ${sla.metric_unit || ""}`}
                  action={
                    <Chip
                      label={displayStatus(sla.status)}
                      color={statusColorMap[sla.status] || "default"}
                      size="small"
                    />
                  }
                />
                <CardContent>
                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="textSecondary">
                        Payment
                      </Typography>
                      <Typography variant="h6">{sla.payment_amount} ETH</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="textSecondary">
                        Provider Stake
                      </Typography>
                      <Typography variant="h6">{sla.provider_stake} ETH</Typography>
                    </Grid>
                  </Grid>

                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    SLA: {sla.sla_address}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    Client: {sla.client_address}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                    Provider: {sla.provider_address}
                  </Typography>

                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    {isCustomerForSla(sla) && <Chip label="You are customer" size="small" color="primary" />}
                    {isProviderForSla(sla) && <Chip label="You are company/provider" size="small" color="secondary" />}
                  </Stack>

                  <Box sx={{ mt: 3, display: "flex", gap: 1, flexWrap: "wrap" }}>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => openDetails(sla)}
                      sx={{ flex: "1 1 auto" }}
                    >
                      View More
                    </Button>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => navigate(`/sla/${sla.sla_address}/metrics`)}
                      sx={{ flex: "1 1 auto" }}
                    >
                      Metrics
                    </Button>
                    {isCustomerForSla(sla) && (sla.status === "CREATED" || sla.status === "DECLINED") && (
                      <Button
                        variant="outlined"
                        color="error"
                        size="small"
                        onClick={() => openDeleteConfirm(sla)}
                        disabled={deleteLoading}
                        sx={{ flex: "1 1 auto" }}
                      >
                        Delete
                      </Button>
                    )}
                    {isProviderForSla(sla) && ["CREATED", "FUNDED"].includes((sla.status || "").toUpperCase()) && (
                      <>
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          onClick={() => handleAcceptSLA(sla)}
                          disabled={deleteLoading}
                          sx={{ flex: "1 1 auto" }}
                        >
                          Accept
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleDeclineSLA(sla)}
                          disabled={deleteLoading}
                          sx={{ flex: "1 1 auto" }}
                        >
                          Decline
                        </Button>
                      </>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>SLA Details & History</DialogTitle>
        <DialogContent>
          {selectedSLA && (
            <Box sx={{ pt: 1 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Address:</strong> {selectedSLA.sla_address}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Status:</strong> {selectedSLA.status}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Metric:</strong> {selectedSLA.metric_name}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Threshold:</strong> {selectedSLA.threshold} {selectedSLA.metric_unit}
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Created At:</strong> {new Date(selectedSLA.created_at).toLocaleString()}
              </Typography>

              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" sx={{ mb: 1 }}>
                Event Logs
              </Typography>

              {historyLoading ? (
                <CircularProgress size={20} />
              ) : history.length === 0 ? (
                <Typography variant="body2" color="textSecondary">
                  No past logs found for this SLA.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {history.map((item, index) => (
                    <Card key={`${item.timestamp}-${index}`} variant="outlined">
                      <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
                        <Typography variant="body2">
                          <strong>{item.event}</strong>
                        </Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                          {new Date(item.timestamp).toLocaleString()}
                        </Typography>
                        {item.details && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                            {typeof item.details === "string" ? item.details : JSON.stringify(item.details)}
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => {
          setDeleteConfirmOpen(false);
          setSlaToDelete(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ color: "error.main", fontWeight: "bold" }}>
          ⚠️ Delete SLA - Please Review
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Alert severity="warning" sx={{ mb: 2 }}>
              <Typography variant="body2" sx={{ fontWeight: "bold", mb: 1 }}>
                Important: Please verify all values before deleting
              </Typography>
              <Typography variant="body2">
                Once deleted, this SLA cannot be recovered. You can recreate it later if needed.
              </Typography>
            </Alert>

            {slaToDelete && (
              <Card variant="outlined" sx={{ mb: 2, bgcolor: "#f5f5f5" }}>
                <CardContent>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold" }}>
                    SLA Details to Delete:
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Metric:</strong> {slaToDelete.metric_name}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Threshold:</strong> {slaToDelete.threshold} {slaToDelete.metric_unit}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Payment:</strong> {slaToDelete.payment_amount} ETH
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 0.5 }}>
                    <strong>Provider:</strong> {slaToDelete.provider_address}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Status:</strong> {slaToDelete.status}
                  </Typography>
                </CardContent>
              </Card>
            )}

            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                ℹ️ <strong>Note:</strong> Gas fees will NOT be refunded even after deletion. Any transaction costs incurred during creation are final.
              </Typography>
            </Alert>

            <Box sx={{ p: 2, bgcolor: "#fff3cd", border: "1px solid #ffc107", borderRadius: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: "bold", mb: 1 }}>
                You understand that:
              </Typography>
              <Typography variant="body2" component="div" sx={{ ml: 1 }}>
                ✓ This SLA will be permanently deleted<br />
                ✓ Gas fees are non-refundable<br />
                ✓ You can create a new SLA anytime<br />
                ✓ All associated data will be removed
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            onClick={() => {
              setDeleteConfirmOpen(false);
              setSlaToDelete(null);
            }}
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={() => slaToDelete && handleDeleteSLA(slaToDelete.sla_address)}
            variant="contained"
            color="error"
            disabled={deleteLoading}
          >
            {deleteLoading ? "Deleting..." : "Yes, Delete This SLA"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
