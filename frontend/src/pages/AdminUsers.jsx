import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";

export default function AdminUsers() {
  const navigate = useNavigate();
  const { role } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    if (role !== "admin") {
      navigate("/dashboard");
      return;
    }

    // Simulate loading users data
    setTimeout(() => {
      setUsers([
        {
          id: 1,
          address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
          role: "client",
          identity: "customer",
          slaCount: 8,
          status: "active",
          joinedDate: "2025-01-15",
        },
        {
          id: 2,
          address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
          role: "provider",
          identity: "company",
          slaCount: 12,
          status: "active",
          joinedDate: "2025-02-01",
        },
        {
          id: 3,
          address: "0x3C44CdDdB6a900c2Ff0644667Eb19be1f1EaB4b1",
          role: "client",
          identity: "customer",
          slaCount: 3,
          status: "active",
          joinedDate: "2025-02-10",
        },
        {
          id: 4,
          address: "0x8ba1f109551bD432803012645Ac136ddd64dBA72",
          role: "provider",
          identity: "company",
          slaCount: 5,
          status: "inactive",
          joinedDate: "2025-01-20",
        },
      ]);
      setLoading(false);
    }, 1000);
  }, [role, navigate]);

  const handleViewDetails = (user) => {
    setSelectedUser(user);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedUser(null);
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
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4">👥 User Management</Typography>
        <Typography variant="body2" color="textSecondary">
          Total Users: {users.length}
        </Typography>
      </Box>

      <TableContainer component={Card}>
        <Table>
          <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Wallet Address</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Identity</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600 }}>
                SLAs
              </TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Joined</TableCell>
              <TableCell align="center" sx={{ fontWeight: 600 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id} hover>
                <TableCell>
                  <Typography variant="caption" sx={{ fontFamily: "monospace" }}>
                    {user.address.slice(0, 10)}...{user.address.slice(-8)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={user.role.toUpperCase()}
                    size="small"
                    color={user.role === "admin" ? "error" : "primary"}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>{user.identity}</TableCell>
                <TableCell align="right">{user.slaCount}</TableCell>
                <TableCell>
                  <Chip
                    label={user.status.toUpperCase()}
                    size="small"
                    color={user.status === "active" ? "success" : "default"}
                  />
                </TableCell>
                <TableCell>{user.joinedDate}</TableCell>
                <TableCell align="center">
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => handleViewDetails(user)}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Details Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>User Details</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {selectedUser && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <TextField
                label="Wallet Address"
                value={selectedUser.address}
                fullWidth
                disabled
                size="small"
              />
              <TextField label="Role" value={selectedUser.role} fullWidth disabled size="small" />
              <TextField
                label="Identity"
                value={selectedUser.identity}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="SLAs"
                value={selectedUser.slaCount}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Status"
                value={selectedUser.status}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Joined Date"
                value={selectedUser.joinedDate}
                fullWidth
                disabled
                size="small"
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
