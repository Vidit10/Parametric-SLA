// Backend database connection and models

import pkg from "pg";
const { Pool } = pkg;

// Database connection pool
const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || "parametric_sla",
});

// Handle connection errors
pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
  process.exit(-1);
});

const db = {
  query: (text, params) => pool.query(text, params),
  pool,

  // SLA Records
  async createSLARecord(slaData) {
    const query = `
      INSERT INTO sla_records (
        sla_address, client_address, provider_address, metric_name, metric_unit,
        threshold, payment_amount, provider_stake, status, transaction_hash, created_block_number
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *;
    `;
    const result = await pool.query(query, [
      slaData.slaAddress || slaData.address,
      slaData.client || slaData.clientAddress,
      slaData.provider || slaData.providerAddress,
      slaData.metric || slaData.metricName,
      slaData.metric_unit || "percentage",
      slaData.threshold,
      slaData.clientPayment || slaData.paymentAmount,
      slaData.providerStake,
      slaData.status || "CREATED",
      slaData.transactionHash,
      slaData.createdBlockNumber || 0,
    ]);
    return result.rows[0];
  },

  async getSLARecord(slaAddress) {
    const result = await pool.query(
      "SELECT * FROM sla_records WHERE sla_address = $1",
      [slaAddress]
    );
    return result.rows[0];
  },

  async getSLAsByUser(userAddress) {
    const query = `
      SELECT * FROM sla_records 
      WHERE client_address = $1 OR provider_address = $1
      ORDER BY created_at DESC;
    `;
    const result = await pool.query(query, [userAddress]);
    return result.rows;
  },

  async updateSLAStatus(slaAddress, status, settledAt = null, settlementStatus = null) {
    const query = `
      UPDATE sla_records 
      SET status = $2, settled_at = $3, settlement_status = $4
      WHERE sla_address = $1
      RETURNING *;
    `;
    const result = await pool.query(query, [
      slaAddress,
      status,
      settledAt,
      settlementStatus,
    ]);
    return result.rows[0];
  },

  // Metrics Data
  async recordMetric(slaAddress, value, source = "oracle", rawData = null) {
    const query = `
      INSERT INTO metrics_data (
        sla_address, metric_value, metric_timestamp, data_source, raw_data
      ) VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4)
      RETURNING *;
    `;
    const result = await pool.query(query, [
      slaAddress,
      value,
      source,
      rawData ? JSON.stringify(rawData) : null,
    ]);
    return result.rows[0];
  },

  async getMetricsForSLA(slaAddress, limit = 100, offset = 0) {
    const query = `
      SELECT * FROM metrics_data 
      WHERE sla_address = $1 
      ORDER BY metric_timestamp DESC
      LIMIT $2 OFFSET $3;
    `;
    const result = await pool.query(query, [slaAddress, limit, offset]);
    return result.rows;
  },

  async getMetricsInTimeRange(slaAddress, startTime, endTime) {
    const query = `
      SELECT * FROM metrics_data 
      WHERE sla_address = $1 
      AND metric_timestamp BETWEEN $2 AND $3
      ORDER BY metric_timestamp ASC;
    `;
    const result = await pool.query(query, [slaAddress, startTime, endTime]);
    return result.rows;
  },

  // Compliance Summary
  async recordCompliance(slaAddress, hour, stats) {
    const query = `
      INSERT INTO compliance_summary (
        sla_address, hour_start, total_readings, passing_readings, failing_readings,
        avg_metric_value, min_metric_value, max_metric_value, compliance_percentage
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (sla_address, hour_start) DO UPDATE
      SET total_readings = $3, passing_readings = $4, failing_readings = $5,
          avg_metric_value = $6, min_metric_value = $7, max_metric_value = $8,
          compliance_percentage = $9
      RETURNING *;
    `;
    const result = await pool.query(query, [
      slaAddress,
      hour,
      stats.total,
      stats.passing,
      stats.failing,
      stats.avg,
      stats.min,
      stats.max,
      stats.percentage,
    ]);
    return result.rows[0];
  },

  async getComplianceSummary(slaAddress, limit = 24) {
    const query = `
      SELECT * FROM compliance_summary 
      WHERE sla_address = $1 
      ORDER BY hour_start DESC
      LIMIT $2;
    `;
    const result = await pool.query(query, [slaAddress, limit]);
    return result.rows;
  },

  // ESP32 Devices
  async registerESP32Device(deviceData) {
    const query = `
      INSERT INTO esp32_devices (
        device_id, device_name, sla_address, api_key, location
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const result = await pool.query(query, [
      deviceData.deviceId,
      deviceData.deviceName,
      deviceData.slaAddress,
      deviceData.apiKey,
      deviceData.location,
    ]);
    return result.rows[0];
  },

  async getESP32Device(apiKey) {
    const result = await pool.query(
      "SELECT * FROM esp32_devices WHERE api_key = $1",
      [apiKey]
    );
    return result.rows[0];
  },

  async updateESP32Heartbeat(deviceId) {
    const query = `
      UPDATE esp32_devices 
      SET last_heartbeat = CURRENT_TIMESTAMP 
      WHERE device_id = $1
      RETURNING *;
    `;
    const result = await pool.query(query, [deviceId]);
    return result.rows[0];
  },

  // SLA Events
  async recordEvent(eventData) {
    // Support both old signature and new object format
    let slaAddress, eventType, description, actorAddress, metadata;
    
    if (typeof eventData === 'string') {
      // Old signature: recordEvent(slaAddress, eventType, description, actorAddress, metadata)
      slaAddress = arguments[0];
      eventType = arguments[1];
      description = arguments[2];
      actorAddress = arguments[3];
      metadata = arguments[4];
    } else {
      // New signature: recordEvent({ slaAddress, eventType, ... })
      slaAddress = eventData.slaAddress;
      eventType = eventData.eventType;
      description = eventData.description || eventData.details || '';
      actorAddress = eventData.provider || eventData.actor_address;
      metadata = eventData.details ? JSON.stringify(eventData.details) : null;
    }

    const query = `
      INSERT INTO sla_events (
        sla_address, event_type, event_description, actor_address, metadata
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const result = await pool.query(query, [
      slaAddress,
      eventType,
      description,
      actorAddress,
      metadata,
    ]);
    return result.rows[0];
  },

  async getSLAEvents(slaAddress, limit = 50) {
    const query = `
      SELECT * FROM sla_events 
      WHERE sla_address = $1 
      ORDER BY created_at DESC
      LIMIT $2;
    `;
    const result = await pool.query(query, [slaAddress, limit]);
    return result.rows;
  },

  async getEventsForSLA(slaAddress, limit = 50) {
    const query = `
      SELECT * FROM sla_events 
      WHERE sla_address = $1 
      ORDER BY event_timestamp DESC
      LIMIT $2;
    `;
    const result = await pool.query(query, [slaAddress, limit]);
    return result.rows;
  },

  // ML Training Data
  async recordTrainingData(slaAddress, value, errorRate, classification) {
    const query = `
      INSERT INTO ml_training_data (
        sla_address, metric_value, error_rate_percentage, classification
      ) VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const result = await pool.query(query, [
      slaAddress,
      value,
      errorRate,
      classification,
    ]);
    return result.rows[0];
  },

  async getTrainingData(limit = 1000) {
    const query = `
      SELECT * FROM ml_training_data 
      WHERE used_for_training = FALSE
      ORDER BY created_at DESC
      LIMIT $1;
    `;
    const result = await pool.query(query, [limit]);
    return result.rows;
  },

  async markTrainingDataUsed(ids) {
    if (!ids.length) return [];
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(",");
    const query = `
      UPDATE ml_training_data 
      SET used_for_training = TRUE
      WHERE id IN (${placeholders})
      RETURNING *;
    `;
    const result = await pool.query(query, ids);
    return result.rows;
  },

  // Utility
  async close() {
    return pool.end();
  },
};

export default db;
