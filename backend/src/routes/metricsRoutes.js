import express from "express";
import { ethers } from "ethers";
import db from "../db.js";
import logger from "../logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { getSLAContract } from "../blockchain.js";

const router = express.Router();

const parseMetricValue = (raw) => {
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
};

/**
 * POST /api/metrics/submit
 * Submit a metric reading to an SLA contract (authenticated).
 */
router.post("/submit", authMiddleware, async (req, res) => {
  try {
    const { slaAddress, metricValue } = req.body;

    if (!slaAddress || metricValue === undefined) {
      return res.status(400).json({ error: "Missing slaAddress or metricValue" });
    }
    if (!ethers.isAddress(slaAddress)) {
      return res.status(400).json({ error: "Invalid slaAddress" });
    }

    const value = parseMetricValue(metricValue);
    if (value === null) {
      return res.status(400).json({ error: "metricValue must be a non-negative number" });
    }

    const sla = await db.getSLARecord(slaAddress);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const contract = getSLAContract(slaAddress);
    const tx = await contract.updateMetric(value);
    const receipt = await tx.wait();

    const metric = await db.recordMetric(slaAddress, value, "api", { submitted_by: req.user.address });
    req.app.locals.wsManager?.broadcastMetricUpdate(slaAddress, metric);

    res.json({
      success: true,
      message: "Metric submitted successfully",
      transactionHash: receipt.hash,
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
 * Submit up to 100 metric readings (authenticated).
 */
router.post("/batch", authMiddleware, async (req, res) => {
  try {
    const { metrics } = req.body;

    if (!Array.isArray(metrics) || metrics.length === 0) {
      return res.status(400).json({ error: "metrics must be a non-empty array" });
    }
    if (metrics.length > 100) {
      return res.status(400).json({ error: "A maximum of 100 metrics can be submitted per request" });
    }

    const results = [];

    for (const metric of metrics) {
      const { slaAddress, value } = metric || {};
      try {
        if (!slaAddress || !ethers.isAddress(slaAddress)) {
          results.push({ slaAddress, error: "Invalid or missing slaAddress" });
          continue;
        }
        const parsed = parseMetricValue(value);
        if (parsed === null) {
          results.push({ slaAddress, error: "Invalid value" });
          continue;
        }

        const contract = getSLAContract(slaAddress);
        const tx = await contract.updateMetric(parsed);
        const receipt = await tx.wait();

        await db.recordMetric(slaAddress, parsed, "batch_api", { submitted_by: req.user.address });
        results.push({ slaAddress, success: true, transactionHash: receipt.hash });
      } catch (error) {
        results.push({ slaAddress, error: error.message });
      }
    }

    res.json({ success: true, submitted: results.length, results });
  } catch (error) {
    logger.error(`Failed to batch submit: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/metrics/:slaAddress
 */
router.get("/:slaAddress", async (req, res) => {
  try {
    const { slaAddress } = req.params;
    const limit = Math.min(Number.parseInt(req.query.limit, 10) || 100, 1000);
    const offset = Number.parseInt(req.query.offset, 10) || 0;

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
        value: Number(m.metric_value),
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
 * GET /api/metrics/:slaAddress/range?start=&end=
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
    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    const metrics = await db.getMetricsInTimeRange(slaAddress, startTime, endTime);

    res.json({
      sla_address: slaAddress,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      count: metrics.length,
      metrics: metrics.map((m) => ({
        id: m.id,
        value: Number(m.metric_value),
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
 */
router.get("/:slaAddress/summary", async (req, res) => {
  try {
    const { slaAddress } = req.params;
    const limit = Number.parseInt(req.query.limit, 10) || 24;
    const summaries = await db.getComplianceSummary(slaAddress, limit);

    const overallStats = {
      total_readings: summaries.reduce((sum, s) => sum + (s.total_readings || 0), 0),
      total_passing: summaries.reduce((sum, s) => sum + (s.passing_readings || 0), 0),
      total_failing: summaries.reduce((sum, s) => sum + (s.failing_readings || 0), 0),
      overall_compliance: 0,
    };

    if (overallStats.total_readings > 0) {
      overallStats.overall_compliance = Math.round(
        (overallStats.total_passing / overallStats.total_readings) * 100,
      );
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
        avg_value: Number(s.avg_metric_value),
        min_value: Number(s.min_metric_value),
        max_value: Number(s.max_metric_value),
        compliance_percentage: Number(s.compliance_percentage),
      })),
    });
  } catch (error) {
    logger.error(`Get summary error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/metrics/:slaAddress/status
 */
router.get("/:slaAddress/status", async (req, res) => {
  try {
    const { slaAddress } = req.params;

    const sla = await db.getSLARecord(slaAddress);
    if (!sla) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const recentMetrics = await db.getMetricsForSLA(slaAddress, 5, 0);
    const summaries = await db.getComplianceSummary(slaAddress, 1);
    const lastHourSummary = summaries[0] || null;
    const events = await db.getEventsForSLA(slaAddress, 5);

    res.json({
      sla_address: slaAddress,
      status: sla.status,
      settlement_status: sla.settlement_status,
      metric_name: sla.metric_name,
      metric_unit: sla.metric_unit,
      threshold: Number(sla.threshold),
      recent_metrics: recentMetrics.map((m) => ({
        value: Number(m.metric_value),
        timestamp: new Date(m.metric_timestamp).toISOString(),
        passes: m.passes_threshold,
      })),
      last_hour_summary: lastHourSummary
        ? {
            passing: lastHourSummary.passing_readings,
            failing: lastHourSummary.failing_readings,
            total: lastHourSummary.total_readings,
            compliance: Number(lastHourSummary.compliance_percentage),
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
