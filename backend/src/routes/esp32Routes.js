// ESP32 Data Collection Endpoint and Handler

const express = require("express");
const db = require("../src/db");

const router = express.Router();

// Middleware to verify API key
const verifyAPIKey = async (req, res, next) => {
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
};

/**
 * POST /api/esp32/data
 * Receive and process sensor data from ESP32
 *
 * Expected payload:
 * {
 *   "sensor_type": "temperature|humidity|uptime|latency|etc",
 *   "value": 23.5,
 *   "unit": "°C",
 *   "timestamp": 1703001600000,
 *   "raw_data": { ... optional raw sensor data ... }
 * }
 */
router.post("/data", verifyAPIKey, async (req, res) => {
  try {
    const { sensor_type, value, unit, timestamp, raw_data } = req.body;
    const device = req.device;

    // Validate required fields
    if (!sensor_type || value === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Record metric in database
    const metric = await db.recordMetric(
      device.sla_address,
      parseFloat(value),
      "esp32",
      {
        sensor_type,
        unit,
        device_id: device.device_id,
        timestamp: timestamp || new Date().getTime(),
        ...raw_data,
      }
    );

    // Update device heartbeat
    await db.updateESP32Heartbeat(device.device_id);

    // Get SLA threshold
    const slaRecord = await db.getSLARecord(device.sla_address);
    if (!slaRecord) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Check if metric passes threshold
    const passes = value <= slaRecord.threshold;

    // Record training data for ML
    const errorRate = !passes ? 100 : 0;
    const classification = !passes ? "RED" : "GREEN";
    await db.recordTrainingData(
      device.sla_address,
      parseFloat(value),
      errorRate,
      classification
    );

    // Record event
    await db.recordEvent(
      device.sla_address,
      "METRIC_RECORDED",
      `ESP32 metric: ${sensor_type}=${value}${unit}`,
      device.device_id,
      {
        passes_threshold: passes,
        sensor_type,
        value,
        threshold: slaRecord.threshold,
      }
    );

    res.json({
      success: true,
      metric_id: metric.id,
      passes_threshold: passes,
      threshold: slaRecord.threshold,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("ESP32 data error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/esp32/register
 * Register a new ESP32 device
 *
 * Expected payload:
 * {
 *   "device_id": "ESP32_001",
 *   "device_name": "Uptime Monitor #1",
 *   "sla_address": "0x...",
 *   "location": "Data Center US-East"
 * }
 *
 * Returns: { api_key: "generated_key" }
 */
router.post("/register", async (req, res) => {
  try {
    const { device_id, device_name, sla_address, location } = req.body;

    // Validate inputs
    if (!device_id || !sla_address) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Verify SLA exists
    const slaRecord = await db.getSLARecord(sla_address);
    if (!slaRecord) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Generate API key
    const apiKey = `esp32_${sla_address.slice(2, 10)}_${Math.random()
      .toString(36)
      .substring(2, 15)}`;

    // Register device
    const device = await db.registerESP32Device({
      deviceId: device_id,
      deviceName: device_name,
      slaAddress: sla_address,
      apiKey,
      location,
    });

    // Record registration event
    await db.recordEvent(
      sla_address,
      "DEVICE_REGISTERED",
      `ESP32 device registered: ${device_id}`,
      null,
      { device_id, location }
    );

    res.status(201).json({
      success: true,
      device_id: device.device_id,
      api_key: apiKey,
      message: "Device registered. Use api_key for data submissions.",
    });
  } catch (error) {
    console.error("Device registration error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/esp32/status/:device_id
 * Get device status and last heartbeat
 */
router.get("/status/:deviceId", async (req, res) => {
  try {
    const { deviceId } = req.params;

    const query = `
      SELECT 
        device_id, device_name, sla_address, location, 
        last_heartbeat, is_active, created_at
      FROM esp32_devices 
      WHERE device_id = $1;
    `;

    const result = await db.query(query, [deviceId]);
    if (!result.rows.length) {
      return res.status(404).json({ error: "Device not found" });
    }

    const device = result.rows[0];
    const lastHeartbeat = device.last_heartbeat
      ? new Date(device.last_heartbeat)
      : null;
    const timeSinceHeartbeat = lastHeartbeat
      ? Date.now() - new Date(lastHeartbeat).getTime()
      : null;

    res.json({
      device_id: device.device_id,
      device_name: device.device_name,
      sla_address: device.sla_address,
      location: device.location,
      is_active: device.is_active,
      last_heartbeat: lastHeartbeat?.toISOString(),
      time_since_heartbeat_ms: timeSinceHeartbeat,
      is_online: timeSinceHeartbeat && timeSinceHeartbeat < 60000, // Online if heartbeat < 1 min
      created_at: new Date(device.created_at).toISOString(),
    });
  } catch (error) {
    console.error("Status check error:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/esp32/batch
 * Submit multiple metrics at once (for devices with buffering)
 *
 * Expected payload:
 * {
 *   "metrics": [
 *     { "sensor_type": "temperature", "value": 23.5, "unit": "°C", "timestamp": 1703001600000 },
 *     { "sensor_type": "humidity", "value": 65.2, "unit": "%", "timestamp": 1703001605000 }
 *   ]
 * }
 */
router.post("/batch", verifyAPIKey, async (req, res) => {
  try {
    const { metrics } = req.body;
    const device = req.device;

    if (!Array.isArray(metrics) || !metrics.length) {
      return res.status(400).json({ error: "Invalid metrics array" });
    }

    const results = [];
    const slaRecord = await db.getSLARecord(device.sla_address);

    if (!slaRecord) {
      return res.status(404).json({ error: "SLA not found" });
    }

    // Process each metric
    for (const m of metrics) {
      const metric = await db.recordMetric(
        device.sla_address,
        parseFloat(m.value),
        "esp32",
        {
          sensor_type: m.sensor_type,
          unit: m.unit,
          device_id: device.device_id,
          timestamp: m.timestamp || new Date().getTime(),
        }
      );

      const passes = m.value <= slaRecord.threshold;
      const errorRate = !passes ? 100 : 0;
      const classification = !passes ? "RED" : "GREEN";

      await db.recordTrainingData(
        device.sla_address,
        parseFloat(m.value),
        errorRate,
        classification
      );

      results.push({
        sensor_type: m.sensor_type,
        value: m.value,
        passes_threshold: passes,
      });
    }

    // Update heartbeat once
    await db.updateESP32Heartbeat(device.device_id);

    res.json({
      success: true,
      total_submitted: metrics.length,
      total_recorded: results.length,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Batch submission error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
