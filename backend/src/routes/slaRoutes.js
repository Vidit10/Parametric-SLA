import express from "express";
import logger from "../utils/logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * Get all SLAs for a user
 */
router.get("/list", authMiddleware, async (req, res) => {
  try {
    const userAddress = req.user.address || req.user.email;
    logger.info(`Fetching SLAs for: ${userAddress}`);

    // In production: Query contract or database
    const slas = [
      {
        id: "sla-001",
        provider: "0x1234...5678",
        metric: "Uptime",
        threshold: 99.5,
        status: "ACTIVE",
        clientPayment: "10",
        providerStake: "5",
        createdAt: new Date(),
      },
    ];

    res.json({
      success: true,
      count: slas.length,
      slas,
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

    // In production: Query contract
    const sla = {
      id: slaId,
      client: "0xabc...def",
      provider: "0x1234...5678",
      metric: "Uptime",
      threshold: 99.5,
      status: "ACTIVE",
      currentMetricValue: 99.8,
      avgMetricValue: 99.6,
      totalBreaches: 2,
      breachRate: 5.5,
      metrics: [
        { timestamp: Date.now() - 3600000, value: 99.8, breached: false },
        { timestamp: Date.now() - 1800000, value: 98.9, breached: true },
        { timestamp: Date.now(), value: 99.8, breached: false },
      ],
    };

    res.json({
      success: true,
      sla,
    });
  } catch (error) {
    logger.error(`Error fetching SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA" });
  }
});

/**
 * Create new SLA
 */
router.post("/create", authMiddleware, async (req, res) => {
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

    const newSLA = {
      id: `sla-${Date.now()}`,
      client: req.user.address || req.user.email,
      provider,
      metric,
      threshold,
      duration,
      clientPayment,
      providerStake,
      status: "CREATED",
      createdAt: new Date(),
    };

    // In production: Call contract factory

    res.json({
      success: true,
      message: "SLA created successfully",
      sla: newSLA,
    });
  } catch (error) {
    logger.error(`Error creating SLA: ${error.message}`);
    res.status(500).json({ error: "Failed to create SLA" });
  }
});

/**
 * Get SLA history
 */
router.get("/:slaId/history", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;

    const history = [
      {
        timestamp: Date.now() - 7200000,
        event: "SLA_CREATED",
        details: "SLA contract created",
      },
      {
        timestamp: Date.now() - 3600000,
        event: "CLIENT_FUNDED",
        details: "Client deposited 10 ETH",
      },
      {
        timestamp: Date.now() - 1800000,
        event: "PROVIDER_FUNDED",
        details: "Provider staked 5 ETH",
      },
      {
        timestamp: Date.now(),
        event: "SLA_ACTIVE",
        details: "SLA is now active",
      },
    ];

    res.json({
      success: true,
      count: history.length,
      history,
    });
  } catch (error) {
    logger.error(`Error fetching SLA history: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch SLA history" });
  }
});

/**
 * Initiate dispute
 */
router.post("/:slaId/dispute", authMiddleware, async (req, res) => {
  try {
    const { slaId } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: "Dispute reason required" });
    }

    logger.info(`Dispute initiated for SLA ${slaId}: ${reason}`);

    res.json({
      success: true,
      message: "Dispute initiated successfully",
      disputeId: `dispute-${Date.now()}`,
      status: "PENDING",
    });
  } catch (error) {
    logger.error(`Error initiating dispute: ${error.message}`);
    res.status(500).json({ error: "Failed to initiate dispute" });
  }
});

export default router;
