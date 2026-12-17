import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Card,
  Container,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import apiService from "../services/apiService";
import { formatDateTime } from "../utils/helpers";
import PageHeader from "../components/PageHeader";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { TableSkeleton } from "../components/LoadingState";

export default function AdminUsers() {
  const navigate = useNavigate();
  const { role, token } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [slas, setSLAs] = useState([]);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const result = await apiService.getAllSLAs(token);
      setSLAs(result.slas || []);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (role !== "admin") {
      navigate("/dashboard");
      return;
    }
    load();
  }, [role, navigate, load]);

  const users = useMemo(() => {
    const map = new Map();

    const touch = (address, roleType, createdAt) => {
      if (!address) return;
      const key = address.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { address, asClient: 0, asProvider: 0, firstSeen: createdAt });
      }
      const entry = map.get(key);
      if (roleType === "client") entry.asClient += 1;
      if (roleType === "provider") entry.asProvider += 1;
      if (createdAt && new Date(createdAt) < new Date(entry.firstSeen)) {
        entry.firstSeen = createdAt;
      }
    };

    slas.forEach((sla) => {
      touch(sla.client_address, "client", sla.created_at);
      touch(sla.provider_address, "provider", sla.created_at);
    });

    return Array.from(map.values())
      .map((u) => ({
        ...u,
        slaCount: u.asClient + u.asProvider,
        identity:
          u.asClient > 0 && u.asProvider > 0
            ? "company-customer"
            : u.asProvider > 0
              ? "company"
              : "customer",
      }))
      .sort((a, b) => b.slaCount - a.slaCount);
  }, [slas]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, px: { xs: 2, sm: 3 } }}>
      <PageHeader
        title="Participants"
        description="Wallets derived from SLA participation. Roles are inferred from whether a wallet appears as client or provider."
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : users.length === 0 ? (
        <EmptyState
          title="No participants yet"
          description="Wallets appear here as soon as they create or accept an SLA."
        />
      ) : (
        <Card>
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Wallet</TableCell>
                  <TableCell>Identity</TableCell>
                  <TableCell align="right">As client</TableCell>
                  <TableCell align="right">As provider</TableCell>
                  <TableCell align="right">Total SLAs</TableCell>
                  <TableCell>First seen</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.address} hover>
                    <TableCell className="mono">{user.address}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{user.identity}</Typography>
                    </TableCell>
                    <TableCell align="right">{user.asClient}</TableCell>
                    <TableCell align="right">{user.asProvider}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                      {user.slaCount}
                    </TableCell>
                    <TableCell>{formatDateTime(user.firstSeen)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </Container>
  );
}
