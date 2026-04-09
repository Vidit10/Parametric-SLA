import express from "express";
import logger from "../utils/logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import db from "../db.js";

const router = express.Router();

/**
 * Get all SLAs for a user
 */
router.get("/list", authMiddleware, async (req, res) => {
  try {
    const userAddress = req.user.address || req.user.email;
    logger.info(`Fetching SLAs for: ${userAddress}`);

    // Query database for SLAs where user is client or provider
    const slas = await db.getSLAsByUser(userAddress);

    res.json({
      success: true,
      count: slas.length,
      slas: slas.map(sla => ({
        ...sla,
        createdAt: new Date(sla.created_at),
      })),
    });
  } catch (error) {
    logger.error(`Error fetching SLAs: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLAs" });
  }
});

/**
 * Get SLA details
 */
router.get("/:slaId", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Get metrics for this SLA
    const metrics = await db.getMetricsForSLA(slaId, 100);
    
    // Calculate compliance summary
    const summary = await db.getComplianceSummary(slaId);

    res.json({
      success: true,
      sla: {
        ...sla,
        metrics,
        compliance: summary,
      },
    });
  } catch (error) {
    logger.error(`Error fetching SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA" });
  }
});

/**
 * Create new SLA - records in database before blockchain call
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      provider,
      metric,
      threshold,
      duration,
      clientPayment,
      providerStake,
    } = req.body;

    if (!provider || !metric || !threshold) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    logger.info(`Creating SLA with provider: ${provider}`);

    // Create SLA record in database
    const slaRecord = await db.createSLARecord({
      client: req.user.address || req.user.email,
      provider,
      metric,
      threshold: parseFloat(threshold),
      duration: parseInt(duration),
      clientPayment: parseFloat(clientPayment),
      providerStake: parseFloat(providerStake),
      status: "CREATED",
    });

    res.json({
      success: true,
      message: "SLA created successfully",
      sla: slaRecord,
    });
  } catch (error) {
    logger.error(`Error creating SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to create SLA" });
  }
});

/**
 * Record SLA event (accept, decline, funded, etc.)
 */
router.post("/events", authMiddleware, async (req, res) => {
  try {
    const { slaAddress, eventType, provider, client, amount } = req.body;

    if (!slaAddress || !eventType) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    logger.info(`Recording event for SLA ${slaAddress}: ${eventType}`);

    // Record in database
    const event = await db.recordEvent({
      slaAddress,
      eventType,
      provider: provider || req.user.address || req.user.email,
      client: client || req.user.address || req.user.email,
      details: JSON.stringify({ amount }),
    });

    // Update SLA status based on event
    let newStatus = null;
    if (eventType === "PROVIDER_ACCEPTED") {
      newStatus = "FUNDED";
    } else if (eventType === "PROVIDER_DECLINED") {
      newStatus = "DECLINED";
    } else if (eventType === "CLIENT_FUNDED" && eventType === "PROVIDER_FUNDED") {
      newStatus = "ACTIVE";
    }

    if (newStatus) {
      const sla = await db.getSLARecord(slaAddress);
      if (sla) {
        await db.updateSLAStatus(slaAddress, newStatus);
      }
    }

    res.json({
      success: true,
      event,
    });
  } catch (error) {
    logger.error(`Error recording event: ${error.message}`);
    res.status(500).json({ error: "Failed to record event" });
  }
});

/**
 * Get SLA history
 */
router.get("/:slaId/history", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    // Query database for events
    const events = await db.getSLAEvents(slaId);

    res.json({
      success: true,
      count: events.length,
      history: events.map(evt => ({
        timestamp: new Date(evt.created_at),
        event: evt.event_type,
        details: evt.details,
      })),
    });
  } catch (error) {
    logger.error(`Error fetching SLA history: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA history" });
  }
});

/**
 * Check SLA deadline and settle if needed
 * POST /api/sla/:slaId/check-deadline
 */
router.post("/:slaId/check-deadline", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    logger.info(`Checking deadline for SLA ${slaId}`);

    // Get SLA from database
    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Check if duration has passed
    const createdAt = new Date(sla.created_at);
    const now = new Date();
    const elapsedSeconds = Math.floor((now - createdAt) / 1000);

    if (elapsedSeconds < sla.duration) {
      return res.json({
        success: false,
        message: "SLA period not yet ended",
        timeRemaining: sla.duration - elapsedSeconds,
        elapsedSeconds,
      });
    }

    // Call contract to check deadline
    const { ethers } = await import("ethers");
    const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const privateKey = process.env.ORACLE_PRIVATE_KEY || 
      "0x59c6995e6f3789eca1bde2eddcabbb1742f7ee6f13d39fefc959d8269c5f0b6e";
    
    const signer = new ethers.Wallet(privateKey, provider);

    const SLA_CONTRACT_ABI = [
      "function checkDeadline() public",
      "function status() public view returns (uint8)",
    ];

    const slaContract = new ethers.Contract(slaId, SLA_CONTRACT_ABI, signer);
    const tx = await slaContract.checkDeadline();
    const receipt = await tx.wait();

    // Update database status to SUCCESS
    await db.updateSLAStatus(slaId, "SUCCESS", new Date());

    // Record settlement event
    await db.recordEvent({
      slaAddress: slaId,
      eventType: "SLA_SETTLED_SUCCESS",
      provider: sla.provider_address,
      client: sla.client_address,
    });

    res.json({
      success: true,
      message: "SLA settled successfully",
      transactionHash: receipt.transactionHash,
      status: "SUCCESS",
    });
  } catch (error) {
    logger.error(`Failed to check deadline: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get SLA settlement details
 * GET /api/sla/:slaId/settlement
 */
router.get("/:slaId/settlement", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    const sla = await db.getSLARecord(slaId);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const createdAt = new Date(sla.created_at);
    const now = new Date();
    const elapsedSeconds = Math.floor((now - createdAt) / 1000);
    const percentComplete = Math.min(100, Math.floor((elapsedSeconds / sla.duration) * 100));

    // Get metrics to determine compliance
    const metrics = await db.getMetricsForSLA(slaId, 1000);
    const compliance = metrics.length > 0
      ? metrics.filter(m => m.metric_value >= sla.threshold).length / metrics.length * 100
      : 0;

    res.json({
      success: true,
      sla: {
        id: slaId,
        client: sla.client_address,
        provider: sla.provider_address,
        status: sla.status,
        createdAt,
        duration: sla.duration,
        elapsedSeconds,
        percentComplete,
        compliance: Math.round(compliance * 100) / 100,
        metricsSubmitted: metrics.length,
        clientPayment: sla.payment_amount,
        providerStake: sla.provider_stake,
      },
      settlement: {
        eligible: elapsedSeconds >= sla.duration,
        timeRemaining: Math.max(0, sla.duration - elapsedSeconds),
        estimatedPayout: compliance >= 95 ? sla.payment_amount + sla.provider_stake : sla.provider_stake,
      },
    });
  } catch (error) {
    logger.error(`Failed to get settlement details: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

export default router;
