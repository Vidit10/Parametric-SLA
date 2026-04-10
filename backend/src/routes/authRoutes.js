import express from "express";
import jwt from "jsonwebtoken";
import { ethers } from "ethers";
import logger from "../utils/logger.js";
import db from "../db.js";

const router = express.Router();
const JWT_SECRET =
  process.env.JWT_SECRET || "your-secret-key-change-in-production";

const normalizeAdminEntries = (rawEntries) => {
  return (rawEntries || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      try {
        if (ethers.isAddress(entry)) {
          return ethers.getAddress(entry).toLowerCase();
        }

        const maybePrivateKey = entry.startsWith("0x") ? entry : `0x${entry}`;
        if (/^0x[0-9a-fA-F]{64}$/.test(maybePrivateKey)) {
          return new ethers.Wallet(maybePrivateKey).address.toLowerCase();
        }
      } catch {
        return null;
      }
      return null;
    })
    .filter(Boolean);
};

/**
 * Login with email and password
 */
router.post("/login", (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    // In production: Hash password and compare with database
    // For demo: Accept any email with password
    const user = {
      email,
      role: role || "client",
      id: email,
      loginTime: new Date(),
    };

    // Generate JWT token
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });

    logger.info(`User logged in: ${email} as ${role}`);

    res.json({
      success: true,
      token,
      user,
      message: "Login successful",
    });
  } catch (error) {
    logger.error(`Login error: ${error.message}`);
    res.status(500).json({ error: "Login failed" });
  }
});

/**
 * Login with wallet signature
 */
router.post("/wallet-login", async (req, res) => {
  try {
    const { address, signature, message } = req.body;

    if (!address || !signature || !message) {
      return res.status(400).json({
        error: "Address, signature, and message are required",
      });
    }

    // Verify signature
    const recoveredAddress = ethers.verifyMessage(message, signature);

    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      return res.status(401).json({ error: "Invalid signature" });
    }

    // Determine role from database participation + configured admins
    let role = "client";
    let identity = "customer";
    const adminAddresses = normalizeAdminEntries(process.env.ADMIN_ADDRESSES);
    const normalizedAddress = ethers.getAddress(address).toLowerCase();
    if (
      adminAddresses.some(
        (admin) => admin === normalizedAddress,
      )
    ) {
      role = "admin";
      identity = "administrator";
    } else {
      const roleInfo = await db.getRoleForAddress(address);
      role = roleInfo.appRole;
      identity = roleInfo.identity;
    }

    const user = {
      address: ethers.getAddress(address),
      role,
      identity,
      id: address,
      loginTime: new Date(),
    };

    // Generate JWT token
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });

    logger.info(`Wallet user logged in: ${address} as ${role}`);

    res.json({
      success: true,
      token,
      user,
      role,
      identity,
      message: "Wallet login successful",
    });
  } catch (error) {
    logger.error(`Wallet login error: ${error.message}`);
    res.status(500).json({ error: "Wallet login failed" });
  }
});

/**
 * Verify JWT token
 */
router.post("/verify", (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: "Token required" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({
      success: true,
      user: decoded,
      message: "Token is valid",
    });
  } catch (error) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
});

/**
 * Refresh token
 */
router.post("/refresh", (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: "Token required" });
    }

    const decoded = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true });
    const newToken = jwt.sign(
      { email: decoded.email, role: decoded.role, id: decoded.id },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({
      success: true,
      token: newToken,
      message: "Token refreshed",
    });
  } catch (error) {
    res.status(401).json({ error: "Token refresh failed" });
  }
});

/**
 * Get message to sign for wallet login
 */
router.get("/wallet-message/:address", (req, res) => {
  const { address } = req.params;

  if (!ethers.isAddress(address)) {
    return res.status(400).json({ error: "Invalid address" });
  }

  const timestamp = new Date().toISOString();
  const message = `Sign this message to login to Parametric SLA DApp\n\nAddress: ${address}\nTimestamp: ${timestamp}\nNonce: ${Math.random().toString(36).substring(7)}`;

  res.json({
    message,
    timestamp,
  });
});

export default router;
