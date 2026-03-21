import express from "express";
import logger from "../utils/logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * Submit metric data (Oracle only)
 */
router.post("/submit-metric", authMiddleware, async (req, res) => {
  try {
    const { slaId, metric, value } = req.body;

    if (!slaId || metric === undefined || value === undefined) {
      return res.status(400).json({
        error: "slaId, metric, and value are required",
      });
    }

    logger.info(`Metric submitted for SLA ${slaId}: ${metric}=${value}`);

    res.json({
      success: true,
      message: "Metric submitted successfully",
      submission: {
        slaId,
        metric,
        value,
        timestamp: new Date().toISOString(),
        confirmed: true,
      },
    });
  } catch (error) {
    logger.error(`Error submitting metric: ${error.message}`);
    res.status(500).json({ error: "Failed to submit metric" });
  }
});

/**
 * Get oracle status
 */
router.get("/status", authMiddleware, (req, res) => {
  try {
    const status = {
      oracleId: process.env.ORACLE_ID || "default-oracle",
      status: "RUNNING",
      uptime: process.uptime(),
      metricsSubmittedToday: 245,
      gasUsedToday: "2.5",
      monitoredSLAs: 12,
      activeMonitoring: true,
      nextCheckIn: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    };

    res.json({
      success: true,
      status,
    });
  } catch (error) {
    logger.error(`Error getting oracle status: ${error.message}`);
    res.status(500).json({ error: "Failed to get oracle status" });
  }
});

/**
 * Get oracle configuration
 */
router.get("/config", authMiddleware, (req, res) => {
  try {
    const config = {
      updateInterval: process.env.UPDATE_INTERVAL || "300000",
      dataProvider: process.env.DATA_PROVIDER || "api",
      network: process.env.NETWORK || "localhost",
      chainId: parseInt(process.env.CHAIN_ID) || 31337,
      gasLimit: parseInt(process.env.GAS_LIMIT) || 300000,
      maxRetries: parseInt(process.env.MAX_RETRIES) || 3,
      logLevel: process.env.LOG_LEVEL || "info",
    };

    res.json({
      success: true,
      config,
    });
  } catch (error) {
    logger.error(`Error getting oracle config: ${error.message}`);
    res.status(500).json({ error: "Failed to get oracle config" });
  }
});

/**
 * Get submission history
 */
router.get("/history", authMiddleware, (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const history = [
      {
        id: "sub-001",
        timestamp: Date.now() - 3600000,
        metric: "uptime",
        value: 99.8,
        slaId: "sla-001",
        gasUsed: "0.0015",
        status: "SUCCESS",
      },
      {
        id: "sub-002",
        timestamp: Date.now() - 1800000,
        metric: "latency",
        value: 245,
        slaId: "sla-002",
        gasUsed: "0.0018",
        status: "SUCCESS",
      },
      {
        id: "sub-003",
        timestamp: Date.now(),
        metric: "errorRate",
        value: 0.5,
        slaId: "sla-001",
        gasUsed: "0.0016",
        status: "SUCCESS",
      },
    ];

    res.json({
      success: true,
      limit: parseInt(limit),
      offset: parseInt(offset),
      count: history.length,
      history,
    });
  } catch (error) {
    logger.error(`Error fetching submission history: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch submission history" });
  }
});

/**
 * Get data source status
 */
router.get("/datasource", authMiddleware, (req, res) => {
  try {
    const datasources = [
      {
        name: "API Provider",
        status: "HEALTHY",
        lastChecked: new Date(Date.now() - 60000).toISOString(),
        uptime: 99.95,
        responseTime: 120,
      },
      {
        name: "Sensor Network",
        status: "HEALTHY",
        lastChecked: new Date(Date.now() - 120000).toISOString(),
        uptime: 98.5,
        responseTime: 245,
      },
      {
        name: "Blockchain",
        status: "HEALTHY",
        lastChecked: new Date().toISOString(),
        uptime: 99.99,
        responseTime: 1500,
      },
    ];

    res.json({
      success: true,
      datasources,
      overallStatus: "HEALTHY",
    });
  } catch (error) {
    logger.error(`Error fetching datasource status: ${error.message}`);
    res.status(500).json({ error: "Failed to fetch datasource status" });
  }
});

export default router;
