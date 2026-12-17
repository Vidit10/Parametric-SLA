import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { ethers } from "ethers";
import config from "../../config/oracle.config.js";
import logger from "../logger.js";
import db from "../db.js";

const router = express.Router();

const NONCE_TTL_MS = 5 * 60 * 1000;
const pendingNonces = new Map(); // lowercased address -> { nonce, expiresAt }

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
 * GET /api/auth/wallet-message/:address
 * Returns a single-use message for the wallet to sign.
 */
router.get("/wallet-message/:address", (req, res) => {
  const { address } = req.params;

  if (!ethers.isAddress(address)) {
    return res.status(400).json({ error: "Invalid address" });
  }

  const nonce = crypto.randomBytes(16).toString("hex");
  const timestamp = new Date().toISOString();
  const message = [
    "Sign this message to authenticate with the Parametric SLA DApp.",
    "",
    `Address: ${ethers.getAddress(address)}`,
    `Timestamp: ${timestamp}`,
    `Nonce: ${nonce}`,
  ].join("\n");

  pendingNonces.set(address.toLowerCase(), {
    nonce,
    expiresAt: Date.now() + NONCE_TTL_MS,
  });

  res.json({ message, timestamp, expiresInSeconds: NONCE_TTL_MS / 1000 });
});

/**
 * POST /api/auth/wallet-login
 * Verifies the signed message and issues a JWT.
 */
router.post("/wallet-login", async (req, res) => {
  try {
    const { address, signature, message } = req.body;

    if (!address || !signature || !message) {
      return res.status(400).json({ error: "Address, signature, and message are required" });
    }

    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: "Invalid address" });
    }

    const nonceEntry = pendingNonces.get(address.toLowerCase());
    if (!nonceEntry || nonceEntry.expiresAt < Date.now()) {
      pendingNonces.delete(address.toLowerCase());
      return res.status(401).json({ error: "Login challenge expired. Request a new message." });
    }

    if (!message.includes(nonceEntry.nonce)) {
      return res.status(401).json({ error: "Message does not match the issued challenge" });
    }

    let recoveredAddress;
    try {
      recoveredAddress = ethers.verifyMessage(message, signature);
    } catch {
      return res.status(401).json({ error: "Invalid signature" });
    }

    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      return res.status(401).json({ error: "Invalid signature" });
    }

    // Single-use challenge.
    pendingNonces.delete(address.toLowerCase());

    const checksummedAddress = ethers.getAddress(address);
    const adminAddresses = normalizeAdminEntries(config.adminAddresses);

    let role = "client";
    let identity = "customer";

    if (adminAddresses.includes(checksummedAddress.toLowerCase())) {
      role = "admin";
      identity = "administrator";
    } else {
      const roleInfo = await db.getRoleForAddress(checksummedAddress);
      role = roleInfo.appRole;
      identity = roleInfo.identity;
    }

    const user = {
      address: checksummedAddress,
      role,
      identity,
      id: checksummedAddress,
      loginTime: new Date().toISOString(),
    };

    const token = jwt.sign(user, config.jwtSecret, { expiresIn: "7d" });

    logger.info(`Wallet login: ${checksummedAddress} (${role}/${identity})`);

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
 * POST /api/auth/verify
 */
router.post("/verify", (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: "Token required" });
    }
    const decoded = jwt.verify(token, config.jwtSecret);
    res.json({ success: true, user: decoded, message: "Token is valid" });
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
});

/**
 * POST /api/auth/refresh
 * Issues a new token from a token that is still cryptographically valid.
 */
router.post("/refresh", (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: "Token required" });
    }

    const decoded = jwt.verify(token, config.jwtSecret, { ignoreExpiration: true });
    const newToken = jwt.sign(
      {
        address: decoded.address,
        role: decoded.role,
        identity: decoded.identity,
        id: decoded.id,
      },
      config.jwtSecret,
      { expiresIn: "7d" },
    );

    res.json({ success: true, token: newToken, message: "Token refreshed" });
  } catch {
    res.status(401).json({ error: "Token refresh failed" });
  }
});

export default router;
