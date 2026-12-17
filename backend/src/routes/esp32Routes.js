import express from "express";
import crypto from "crypto";
import db from "../db.js";
import logger from "../logger.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * Device authentication: ESP32 devices send their API key in the X-API-Key header.
 */
const verifyAPIKey = async (req, res, next) => {
  try {
    const apiKey = req.headers["x-api-key"] || req.query.api_key;

    if (!apiKey) {
      return res.status(401).json({ error: "Missing API key" });
    }

    const device = await db.getESP32Device(apiKey);
    if (!device) {
      return res.status(403).json({ error: "Invalid API key" });
    }

    req.device = device;
    next();
  } catch (error) {
    next(error);
  }
};

const isSlaParty = (sla, address) => {
  const normalized = (address || "").toLowerCase();
  return (
    (sla.client_address || "").toLowerCase() === normalized ||
    (sla.provider_address || "").toLowerCase() === normalized
  );
};

/**
 * POST /api/esp32/register
 * Registers a device for an SLA. Only the SLA client or provider may register.
 */
router.post("/register", authMiddleware, async (req, res) => {
  try {
    const { device_id, device_name, sla_address, location } = req.body;

    if (!device_id || !sla_address) {
      return res.status(400).json({ error: "device_id and sla_address are required" });
    }

    const slaRecord = await db.getSLARecord(sla_address);
    if (!slaRecord) {
      return res.status(404).json({ error: "SLA not found" });
    }

    if (!isSlaParty(slaRecord, req.user.address)) {
      return res.status(403).json({ error: "Only the SLA client or provider can register devices" });
    }

    const existing = await db.getESP32DeviceById(device_id);
    if (existing) {
      return res.status(409).json({ error: "Device already registered" });
    }

    const apiKey = `esp32_${crypto.randomBytes(24).toString("hex")}`;

    const device = await db.registerESP32Device({
      deviceId: device_id,
      deviceName: device_name,
      slaAddress: sla_address,
      apiKey,
      location,
    });

    await db.recordEvent({
      slaAddress: sla_address,
      eventType: "DEVICE_REGISTERED",
      description: `ESP32 device registered: ${device_id}`,
      provider: req.user.address,
      details: { device_id, location },
    });

    res.status(201).json({
      success: true,
      device_id: device.device_id,
      api_key: apiKey,
      message: "Device registered. Use the api_key for data submissions.",
    });
  } catch (error) {
    logger.error(`Device registration error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/esp32/data
 * Receives a sensor reading from an authenticated device.
 */
router.post("/data", verifyAPIKey, async (req, res) => {
  try {
    const { sensor_type, value, unit, timestamp, raw_data } = req.body;
    const device = req.device;

    if (!sensor_type || value === undefined) {
      return res.status(400).json({ error: "sensor_type and value are required" });
    }

    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) {
      return res.status(400).json({ error: "value must be numeric" });
    }

    const slaRecord = await db.getSLARecord(device.sla_address);
    if (!slaRecord) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const metric = await db.recordMetric(device.sla_address, numericValue, "esp32", {
      sensor_type,
      unit,
      device_id: device.device_id,
      timestamp: timestamp || Date.now(),
      ...raw_data,
    });

    await db.updateESP32Heartbeat(device.device_id);

    // A metric passes when it is greater than or equal to the SLA threshold.
    const passes = numericValue >= Number(slaRecord.threshold);

    await db.recordTrainingData(
      device.sla_address,
      numericValue,
      passes ? 0 : 100,
      passes ? "GREEN" : "RED",
    );

    await db.recordEvent({
      slaAddress: device.sla_address,
      eventType: "METRIC_RECORDED",
      description: `ESP32 metric: ${sensor_type}=${numericValue}${unit || ""}`,
      provider: device.device_id,
      details: {
        passes_threshold: passes,
        sensor_type,
        value: numericValue,
        threshold: slaRecord.threshold,
      },
    });

    res.json({
      success: true,
      metric_id: metric.id,
      passes_threshold: passes,
      threshold: slaRecord.threshold,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error(`ESP32 data error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/esp32/batch
 * Receives buffered readings from an authenticated device.
 */
router.post("/batch", verifyAPIKey, async (req, res) => {
  try {
    const { metrics } = req.body;
    const device = req.device;

    if (!Array.isArray(metrics) || metrics.length === 0) {
      return res.status(400).json({ error: "metrics must be a non-empty array" });
    }

    const slaRecord = await db.getSLARecord(device.sla_address);
    if (!slaRecord) {
      return res.status(404).json({ error: "SLA not found" });
    }

    const results = [];

    for (const m of metrics) {
      const numericValue = Number(m?.value);
      if (!Number.isFinite(numericValue)) {
        results.push({ sensor_type: m?.sensor_type, error: "Invalid value" });
        continue;
      }

      await db.recordMetric(device.sla_address, numericValue, "esp32", {
        sensor_type: m.sensor_type,
        unit: m.unit,
        device_id: device.device_id,
        timestamp: m.timestamp || Date.now(),
      });

      const passes = numericValue >= Number(slaRecord.threshold);
      await db.recordTrainingData(
        device.sla_address,
        numericValue,
        passes ? 0 : 100,
        passes ? "GREEN" : "RED",
      );

      results.push({ sensor_type: m.sensor_type, value: numericValue, passes_threshold: passes });
    }

    await db.updateESP32Heartbeat(device.device_id);

    res.json({
      success: true,
      total_submitted: metrics.length,
      total_recorded: results.filter((r) => !r.error).length,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error(`ESP32 batch error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/esp32/status/:deviceId
 */
router.get("/status/:deviceId", async (req, res) => {
  try {
    const device = await db.getESP32DeviceById(req.params.deviceId);
    if (!device) {
      return res.status(404).json({ error: "Device not found" });
    }

    const lastHeartbeat = device.last_heartbeat ? new Date(device.last_heartbeat) : null;
    const timeSinceHeartbeat = lastHeartbeat ? Date.now() - lastHeartbeat.getTime() : null;

    res.json({
      device_id: device.device_id,
      device_name: device.device_name,
      sla_address: device.sla_address,
      location: device.location,
      is_active: device.is_active,
      last_heartbeat: lastHeartbeat?.toISOString() || null,
      time_since_heartbeat_ms: timeSinceHeartbeat,
      is_online: timeSinceHeartbeat !== null && timeSinceHeartbeat < 60000,
      created_at: new Date(device.created_at).toISOString(),
    });
  } catch (error) {
    logger.error(`Device status error: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

export default router;
