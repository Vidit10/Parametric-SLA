import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE_PATH = path.join(__dirname, "..", "data", "db.json");

const createDefaultDb = () => ({
  counters: {
    metrics: 0,
    events: 0,
    esp32: 0,
    training: 0,
    compliance: 0,
  },
  users: [],
  sla_records: [],
  metrics_data: [],
  compliance_summary: [],
  esp32_devices: [],
  sla_events: [],
  ml_training_data: [],
});

const normalizeAddress = (address) => (address || "").toLowerCase();

class JsonDb {
  constructor() {
    this.writeQueue = Promise.resolve();
  }

  async ensureDbFile() {
    await fs.mkdir(path.dirname(DB_FILE_PATH), { recursive: true });
    try {
      await fs.access(DB_FILE_PATH);
    } catch {
      await fs.writeFile(
        DB_FILE_PATH,
        JSON.stringify(createDefaultDb(), null, 2),
        "utf-8",
      );
    }
  }

  async readDb() {
    await this.ensureDbFile();
    const content = await fs.readFile(DB_FILE_PATH, "utf-8");
    const parsed = JSON.parse(content || "{}");
    return {
      ...createDefaultDb(),
      ...parsed,
      counters: {
        ...createDefaultDb().counters,
        ...(parsed.counters || {}),
      },
    };
  }

  async writeDb(dbData) {
    this.writeQueue = this.writeQueue.then(() =>
      fs.writeFile(DB_FILE_PATH, JSON.stringify(dbData, null, 2), "utf-8"),
    );
    await this.writeQueue;
  }

  async mutate(mutator) {
    const dbData = await this.readDb();
    const result = await mutator(dbData);
    await this.writeDb(dbData);
    return result;
  }

  nextId(dbData, key) {
    dbData.counters[key] = (dbData.counters[key] || 0) + 1;
    return dbData.counters[key];
  }

  async query(text, params = []) {
    if (text.includes("FROM esp32_devices") && params.length === 1) {
      const dbData = await this.readDb();
      const deviceId = params[0];
      const rows = dbData.esp32_devices.filter((d) => d.device_id === deviceId);
      return { rows };
    }
    return { rows: [] };
  }

  async createSLARecord(slaData) {
    return this.mutate(async (dbData) => {
      const now = new Date().toISOString();
      const record = {
        id: `sla-${crypto.randomUUID()}`,
        sla_address:
          slaData.slaAddress ||
          slaData.address ||
          `pending-${crypto.randomUUID().slice(0, 8)}`,
        client_address: slaData.client || slaData.clientAddress,
        provider_address: slaData.provider || slaData.providerAddress,
        metric_name: slaData.metric || slaData.metricName,
        metric_unit: slaData.metric_unit || "percentage",
        threshold: Number(slaData.threshold || 0),
        duration: Number(slaData.duration || 0),
        payment_amount: Number(slaData.clientPayment || slaData.paymentAmount || 0),
        provider_stake: Number(slaData.providerStake || 0),
        status: slaData.status || "CREATED",
        transaction_hash: slaData.transactionHash || null,
        created_block_number: Number(slaData.createdBlockNumber || 0),
        settlement_status: slaData.settlementStatus || null,
        settled_at: slaData.settledAt || null,
        created_at: now,
        updated_at: now,
      };
      dbData.sla_records.push(record);
      return record;
    });
  }

  async getSLARecord(slaAddress) {
    const dbData = await this.readDb();
    return dbData.sla_records.find((s) => s.sla_address === slaAddress) || null;
  }

  async getSLARecordById(recordId) {
    const dbData = await this.readDb();
    return dbData.sla_records.find((s) => s.id === recordId) || null;
  }

  async getSLAsByUser(userAddress) {
    const normalized = normalizeAddress(userAddress);
    const dbData = await this.readDb();
    return dbData.sla_records
      .filter(
        (s) =>
          normalizeAddress(s.client_address) === normalized ||
          normalizeAddress(s.provider_address) === normalized,
      )
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  async getAllSLAs() {
    const dbData = await this.readDb();
    return dbData.sla_records
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  async updateSLAStatus(slaAddress, status, settledAt = null, settlementStatus = null) {
    return this.mutate(async (dbData) => {
      const index = dbData.sla_records.findIndex((s) => s.sla_address === slaAddress);
      if (index === -1) {
        return null;
      }

      const updated = {
        ...dbData.sla_records[index],
        status,
        settled_at: settledAt ? new Date(settledAt).toISOString() : dbData.sla_records[index].settled_at,
        settlement_status: settlementStatus || dbData.sla_records[index].settlement_status,
        updated_at: new Date().toISOString(),
      };
      dbData.sla_records[index] = updated;
      return updated;
    });
  }

  async updateSLAAddressById(recordId, slaAddress) {
    return this.mutate(async (dbData) => {
      const index = dbData.sla_records.findIndex((s) => s.id === recordId);
      if (index === -1) {
        return null;
      }

      const existingAddressOwner = dbData.sla_records.find(
        (s, idx) => idx !== index && normalizeAddress(s.sla_address) === normalizeAddress(slaAddress),
      );
      if (existingAddressOwner) {
        throw new Error("SLA address already exists in database");
      }

      const updated = {
        ...dbData.sla_records[index],
        sla_address: slaAddress,
        updated_at: new Date().toISOString(),
      };
      dbData.sla_records[index] = updated;
      return updated;
    });
  }

  async recordMetric(slaAddress, value, source = "oracle", rawData = null) {
    return this.mutate(async (dbData) => {
      const metric = {
        id: this.nextId(dbData, "metrics"),
        sla_address: slaAddress,
        metric_value: Number(value),
        metric_timestamp: new Date().toISOString(),
        data_source: source,
        raw_data: rawData,
        passes_threshold: null,
      };

      const sla = dbData.sla_records.find((s) => s.sla_address === slaAddress);
      if (sla) {
        metric.passes_threshold = Number(value) >= Number(sla.threshold);
      }

      dbData.metrics_data.push(metric);
      return metric;
    });
  }

  async getMetricsForSLA(slaAddress, limit = 100, offset = 0) {
    const dbData = await this.readDb();
    const safeLimit = Number(limit || 100);
    const safeOffset = Number(offset || 0);
    return dbData.metrics_data
      .filter((m) => m.sla_address === slaAddress)
      .sort((a, b) => new Date(b.metric_timestamp) - new Date(a.metric_timestamp))
      .slice(safeOffset, safeOffset + safeLimit);
  }

  async getMetricsInTimeRange(slaAddress, startTime, endTime) {
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    const dbData = await this.readDb();
    return dbData.metrics_data
      .filter((m) => {
        if (m.sla_address !== slaAddress) {
          return false;
        }
        const timestamp = new Date(m.metric_timestamp).getTime();
        return timestamp >= start && timestamp <= end;
      })
      .sort((a, b) => new Date(a.metric_timestamp) - new Date(b.metric_timestamp));
  }

  async recordCompliance(slaAddress, hour, stats) {
    return this.mutate(async (dbData) => {
      const hourStart = new Date(hour).toISOString();
      const index = dbData.compliance_summary.findIndex(
        (c) => c.sla_address === slaAddress && c.hour_start === hourStart,
      );

      const row = {
        id:
          index === -1
            ? this.nextId(dbData, "compliance")
            : dbData.compliance_summary[index].id,
        sla_address: slaAddress,
        hour_start: hourStart,
        total_readings: Number(stats.total || 0),
        passing_readings: Number(stats.passing || 0),
        failing_readings: Number(stats.failing || 0),
        avg_metric_value: Number(stats.avg || 0),
        min_metric_value: Number(stats.min || 0),
        max_metric_value: Number(stats.max || 0),
        compliance_percentage: Number(stats.percentage || 0),
      };

      if (index === -1) {
        dbData.compliance_summary.push(row);
      } else {
        dbData.compliance_summary[index] = row;
      }

      return row;
    });
  }

  async getComplianceSummary(slaAddress, limit = 24) {
    const dbData = await this.readDb();
    return dbData.compliance_summary
      .filter((c) => c.sla_address === slaAddress)
      .sort((a, b) => new Date(b.hour_start) - new Date(a.hour_start))
      .slice(0, Number(limit || 24));
  }

  async registerESP32Device(deviceData) {
    return this.mutate(async (dbData) => {
      const now = new Date().toISOString();
      const row = {
        id: this.nextId(dbData, "esp32"),
        device_id: deviceData.deviceId,
        device_name: deviceData.deviceName,
        sla_address: deviceData.slaAddress,
        api_key: deviceData.apiKey,
        location: deviceData.location || null,
        last_heartbeat: now,
        is_active: true,
        created_at: now,
      };
      dbData.esp32_devices.push(row);
      return row;
    });
  }

  async getESP32Device(apiKey) {
    const dbData = await this.readDb();
    return dbData.esp32_devices.find((d) => d.api_key === apiKey) || null;
  }

  async updateESP32Heartbeat(deviceId) {
    return this.mutate(async (dbData) => {
      const index = dbData.esp32_devices.findIndex((d) => d.device_id === deviceId);
      if (index === -1) {
        return null;
      }
      const updated = {
        ...dbData.esp32_devices[index],
        last_heartbeat: new Date().toISOString(),
        is_active: true,
      };
      dbData.esp32_devices[index] = updated;
      return updated;
    });
  }

  async recordEvent(eventData) {
    return this.mutate(async (dbData) => {
      let normalized = eventData;
      if (typeof eventData === "string") {
        normalized = {
          slaAddress: arguments[0],
          eventType: arguments[1],
          description: arguments[2],
          provider: arguments[3],
          details: arguments[4],
        };
      }

      const event = {
        id: this.nextId(dbData, "events"),
        sla_address: normalized.slaAddress,
        event_type: normalized.eventType,
        event_description:
          normalized.description ||
          (typeof normalized.details === "string"
            ? normalized.details
            : JSON.stringify(normalized.details || {})),
        actor_address: normalized.provider || normalized.actor_address || null,
        metadata: normalized.details || null,
        event_timestamp: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      dbData.sla_events.push(event);
      return event;
    });
  }

  async getSLAEvents(slaAddress, limit = 50) {
    const dbData = await this.readDb();
    return dbData.sla_events
      .filter((e) => e.sla_address === slaAddress)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, Number(limit || 50));
  }

  async getEventsForSLA(slaAddress, limit = 50) {
    const dbData = await this.readDb();
    return dbData.sla_events
      .filter((e) => e.sla_address === slaAddress)
      .sort((a, b) => new Date(b.event_timestamp) - new Date(a.event_timestamp))
      .slice(0, Number(limit || 50));
  }

  async recordTrainingData(slaAddress, value, errorRate, classification) {
    return this.mutate(async (dbData) => {
      const row = {
        id: this.nextId(dbData, "training"),
        sla_address: slaAddress,
        metric_value: Number(value),
        error_rate_percentage: Number(errorRate),
        classification,
        used_for_training: false,
        created_at: new Date().toISOString(),
      };
      dbData.ml_training_data.push(row);
      return row;
    });
  }

  async getTrainingData(limit = 1000) {
    const dbData = await this.readDb();
    return dbData.ml_training_data
      .filter((row) => !row.used_for_training)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, Number(limit || 1000));
  }

  async markTrainingDataUsed(ids) {
    return this.mutate(async (dbData) => {
      const idSet = new Set(ids);
      const changed = [];
      dbData.ml_training_data = dbData.ml_training_data.map((row) => {
        if (!idSet.has(row.id)) {
          return row;
        }
        const updated = { ...row, used_for_training: true };
        changed.push(updated);
        return updated;
      });
      return changed;
    });
  }

  async getRoleForAddress(address) {
    const normalized = normalizeAddress(address);
    if (!normalized) {
      return { appRole: "client", identity: "customer", hasClient: false, hasProvider: false };
    }
    const dbData = await this.readDb();
    const hasClient = dbData.sla_records.some(
      (s) => normalizeAddress(s.client_address) === normalized,
    );
    const hasProvider = dbData.sla_records.some(
      (s) => normalizeAddress(s.provider_address) === normalized,
    );

    if (hasProvider && hasClient) {
      return { appRole: "provider", identity: "company-customer", hasClient, hasProvider };
    }
    if (hasProvider) {
      return { appRole: "provider", identity: "company", hasClient, hasProvider };
    }
    return { appRole: "client", identity: "customer", hasClient, hasProvider };
  }

  async deleteSLA(slaAddress, userAddress) {
    return this.mutate(async (dbData) => {
      const index = dbData.sla_records.findIndex((s) => s.sla_address === slaAddress);
      if (index === -1) {
        return null;
      }

      const sla = dbData.sla_records[index];
      
      // Only client (creator) can delete, and only if not yet accepted
      if (normalizeAddress(sla.client_address) !== normalizeAddress(userAddress)) {
        throw new Error("Only SLA creator can delete this SLA");
      }

      if (sla.status && sla.status !== "CREATED" && sla.status !== "DECLINED") {
        throw new Error(`Cannot delete SLA with status: ${sla.status}`);
      }

      // Remove SLA record
      const deleted = dbData.sla_records.splice(index, 1)[0];

      // Remove related metrics - use metrics_data key
      if (dbData.metrics_data) {
        dbData.metrics_data = dbData.metrics_data.filter((m) => m.sla_address !== slaAddress);
      }

      // Remove related events - use sla_events key
      if (dbData.sla_events) {
        dbData.sla_events = dbData.sla_events.filter((e) => e.sla_address !== slaAddress);
      }

      return deleted;
    });
  }

  async close() {
    return Promise.resolve();
  }
}

const db = new JsonDb();
await db.ensureDbFile();

export default db;
