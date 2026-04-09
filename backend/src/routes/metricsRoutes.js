import express from "express";
import db from "../db.js";
import logger from "../logger.js";
import { ethers } from "ethers";

const router = express.Router();

const SLA_CONTRACT_ABI = [
  "function updateMetric(uint256 _value) public",
  "function status() public view returns (uint8)",
];

/**
 * POST /api/metrics/submit
 * Submit metric to SLA contract
 */
router.post("/submit", async (req, res) => {
  try {
    const { slaAddress, metricValue } = req.body;

    if (!slaAddress || metricValue === undefined) {
      return res.status(400).json({ error: "Missing slaAddress or metricValue" });
    }

    logger.info(`Submitting metric ${metricValue} to SLA ${slaAddress}`);

    const value = parseFloat(metricValue);
    if (isNaN(value)) {
      return res.status(400).json({ error: "metricValue must be numeric" });
    }

    // Get blockchain connection
    const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const privateKey = process.env.ORACLE_PRIVATE_KEY || 
      "0x59c6995e6f3789eca1bde2eddcabbb1742f7ee6f13d39fefc959d8269c5f0b6e";
    
    const signer = new ethers.Wallet(privateKey, provider);
    const slaContract = new ethers.Contract(slaAddress, SLA_CONTRACT_ABI, signer);

    // Submit to blockchain
    const tx = await slaContract.updateMetric(Math.floor(value));
    const receipt = await tx.wait();

    // Record in database
    await db.recordMetric(slaAddress, value, "api", { submitted_by: "api" });

    res.json({
      success: true,
      message: "Metric submitted successfully",
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
    });
  } catch (error) {
    logger.error(`Failed to submit metric: ${error.message}`);
    res.status(500).json({ error: error.message || "Failed to submit metric" });
  }
});

/**
 * POST /api/metrics/batch
 * Batch submit metrics
 */
router.post("/batch", async (req, res) => {
  try {
    const { metrics } = req.body;

    if (!Array.isArray(metrics)) {
      return res.status(400).json({ error: "metrics must be an array" });
    }

    logger.info(`Batch submitting ${metrics.length} metrics`);

    const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const privateKey = process.env.ORACLE_PRIVATE_KEY || 
      "0x59c6995e6f3789eca1bde2eddcabbb1742f7ee6f13d39fefc959d8269c5f0b6e";
    
    const signer = new ethers.Wallet(privateKey, provider);

    const results = [];

    for (const metric of metrics) {
      try {
        const { slaAddress, value } = metric;
        if (!slaAddress || value === undefined) {
          results.push({ slaAddress, error: "Missing fields" });
          continue;
        }

        const slaContract = new ethers.Contract(slaAddress, SLA_CONTRACT_ABI, signer);
        const tx = await slaContract.updateMetric(Math.floor(value));
        const receipt = await tx.wait();

        await db.recordMetric(slaAddress, value, "batch_api");

        results.push({
          slaAddress,
          success: true,
          transactionHash: receipt.transactionHash,
        });
      } catch (error) {
        results.push({
          slaAddress: metric.slaAddress,
          error: error.message,
        });
      }
    }

    res.json({
      success: true,
      submitted: results.length,
      results,
    });
  } catch (error) {
    logger.error(`Failed to batch submit: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/metrics/:slaAddress
 * Get recent metrics for an SLA
 * Query params: limit=100, offset=0
 */
router.get("/:slaAddress", async (req, res) => {
  try {
    const { slaAddress } = req.params;
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    // Verify SLA exists
    const sla = await db.getSLARecord(slaAddress);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const metrics = await db.getMetricsForSLA(slaAddress, limit, offset);

    res.json({
      sla_address: slaAddress,
      count: metrics.length,
      limit,
      offset,
      metrics: metrics.map((m) => ({
        id: m.id,
        value: parseFloat(m.metric_value),
        timestamp: new Date(m.metric_timestamp).toISOString(),
        source: m.data_source,
        passes_threshold: m.passes_threshold,
      })),
    });
  } catch (error) {
    logger.error(`Get metrics error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/metrics/:slaAddress/range
 * Get metrics within a time range
 * Query params: start (ISO string), end (ISO string)
 */
router.get("/:slaAddress/range", async (req, res) => {
  try {
    const { slaAddress } = req.params;
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({ error: "start and end params required" });
    }

    const startTime = new Date(start);
    const endTime = new Date(end);

    if (isNaN(startTime) || isNaN(endTime)) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    const metrics = await db.getMetricsInTimeRange(
      slaAddress,
      startTime,
      endTime
    );

    res.json({
      sla_address: slaAddress,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      count: metrics.length,
      metrics: metrics.map((m) => ({
        id: m.id,
        value: parseFloat(m.metric_value),
        timestamp: new Date(m.metric_timestamp).toISOString(),
        source: m.data_source,
        passes_threshold: m.passes_threshold,
      })),
    });
  } catch (error) {
    logger.error(`Get metrics range error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/metrics/:slaAddress/summary
 * Get hourly compliance summary
 * Query params: limit=24
 */
router.get("/:slaAddress/summary", async (req, res) => {
  try {
    const { slaAddress } = req.params;
    const limit = parseInt(req.query.limit) || 24;

    const summaries = await db.getComplianceSummary(slaAddress, limit);

    // Calculate overall stats
    const overallStats = {
      total_readings: summaries.reduce((sum, s) => sum + (s.total_readings || 0), 0),
      total_passing: summaries.reduce((sum, s) => sum + (s.passing_readings || 0), 0),
      total_failing: summaries.reduce((sum, s) => sum + (s.failing_readings || 0), 0),
      overall_compliance: 0,
      avg_metric: 0,
      min_metric: null,
      max_metric: null,
    };

    if (overallStats.total_readings > 0) {
      overallStats.overall_compliance = Math.round(
        (overallStats.total_passing / overallStats.total_readings) * 100
      );
    }

    const avgValues = summaries
      .filter((s) => s.avg_metric_value)
      .map((s) => parseFloat(s.avg_metric_value));
    if (avgValues.length) {
      overallStats.avg_metric = (
        avgValues.reduce((a, b) => a + b) / avgValues.length
      ).toFixed(2);
      overallStats.min_metric = Math.min(...summaries.map((s) => parseFloat(s.min_metric_value)));
      overallStats.max_metric = Math.max(...summaries.map((s) => parseFloat(s.max_metric_value)));
    }

    res.json({
      sla_address: slaAddress,
      period: "hourly",
      count: summaries.length,
      overall_stats: overallStats,
      hourly_summaries: summaries.map((s) => ({
        hour_start: new Date(s.hour_start).toISOString(),
        total_readings: s.total_readings,
        passing_readings: s.passing_readings,
        failing_readings: s.failing_readings,
        avg_value: parseFloat(s.avg_metric_value),
        min_value: parseFloat(s.min_metric_value),
        max_value: parseFloat(s.max_metric_value),
        compliance_percentage: parseFloat(s.compliance_percentage),
      })),
    });
  } catch (error) {
    logger.error(`Get summary error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/metrics/:slaAddress/status
 * Get current SLA status and real-time metrics
 */
router.get("/:slaAddress/status", async (req, res) => {
  try {
    const { slaAddress } = req.params;

    const sla = await db.getSLARecord(slaAddress);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Get last 10 metrics
    const recentMetrics = await db.getMetricsForSLA(slaAddress, 10, 0);

    // Get last hour summary
    const hourAgo = new Date(Date.now() - 3600000);
    const summaries = await db.getComplianceSummary(slaAddress, 1);
    const lastHourSummary = summaries[0] || null;

    // Get recent events
    const events = await db.getEventsForSLA(slaAddress, 5);

    res.json({
      sla_address: slaAddress,
      status: sla.status,
      settlement_status: sla.settlement_status,
      metric_name: sla.metric_name,
      metric_unit: sla.metric_unit,
      threshold: parseFloat(sla.threshold),
      recent_metrics: recentMetrics.slice(0, 5).map((m) => ({
        value: parseFloat(m.metric_value),
        timestamp: new Date(m.metric_timestamp).toISOString(),
        passes: m.passes_threshold,
      })),
      last_hour_summary: lastHourSummary
        ? {
            passing: lastHourSummary.passing_readings,
            failing: lastHourSummary.failing_readings,
            total: lastHourSummary.total_readings,
            compliance: parseFloat(lastHourSummary.compliance_percentage),
          }
        : null,
      recent_events: events.map((e) => ({
        type: e.event_type,
        description: e.event_description,
        timestamp: new Date(e.event_timestamp).toISOString(),
      })),
      last_updated: new Date().toISOString(),
    });
  } catch (error) {
    logger.error(`Get status error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

export default router;

