-- Parametric SLA Database Schema

-- SLA Records Table (immutable log of all SLAs)
CREATE TABLE IF NOT EXISTS sla_records (
  id SERIAL PRIMARY KEY,
  sla_address VARCHAR(42) NOT NULL UNIQUE,
  client_address VARCHAR(42) NOT NULL,
  provider_address VARCHAR(42) NOT NULL,
  metric_name VARCHAR(255) NOT NULL,
  metric_unit VARCHAR(50),
  threshold NUMERIC(20, 8) NOT NULL,
  payment_amount NUMERIC(20, 8) NOT NULL,
  provider_stake NUMERIC(20, 8) NOT NULL,
  status VARCHAR(50) DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  accepted_at TIMESTAMP,
  settled_at TIMESTAMP,
  settlement_status VARCHAR(50), -- SUCCESS, BREACHED, CANCELLED
  transaction_hash VARCHAR(66),
  created_block_number BIGINT,
  settled_block_number BIGINT,
  INDEX idx_sla_address (sla_address),
  INDEX idx_client_address (client_address),
  INDEX idx_provider_address (provider_address),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- Metrics History Table (all sensor/data readings)
CREATE TABLE IF NOT EXISTS metrics_data (
  id SERIAL PRIMARY KEY,
  sla_address VARCHAR(42) NOT NULL,
  metric_value NUMERIC(20, 8) NOT NULL,
  metric_timestamp TIMESTAMP NOT NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  data_source VARCHAR(100), -- 'esp32', 'api', 'manual', 'oracle'
  is_valid BOOLEAN DEFAULT TRUE,
  passes_threshold BOOLEAN,
  raw_data JSON,
  INDEX idx_sla_address (sla_address),
  INDEX idx_metric_timestamp (metric_timestamp),
  INDEX idx_data_source (data_source),
  FOREIGN KEY (sla_address) REFERENCES sla_records(sla_address) ON DELETE CASCADE
);

-- Compliance Summary Table (hourly aggregates)
CREATE TABLE IF NOT EXISTS compliance_summary (
  id SERIAL PRIMARY KEY,
  sla_address VARCHAR(42) NOT NULL,
  hour_start TIMESTAMP NOT NULL,
  total_readings INT,
  passing_readings INT,
  failing_readings INT,
  avg_metric_value NUMERIC(20, 8),
  min_metric_value NUMERIC(20, 8),
  max_metric_value NUMERIC(20, 8),
  compliance_percentage NUMERIC(5, 2),
  INDEX idx_sla_address (sla_address),
  INDEX idx_hour_start (hour_start),
  FOREIGN KEY (sla_address) REFERENCES sla_records(sla_address) ON DELETE CASCADE
);

-- ESP32 Device Registry
CREATE TABLE IF NOT EXISTS esp32_devices (
  id SERIAL PRIMARY KEY,
  device_id VARCHAR(100) NOT NULL UNIQUE,
  device_name VARCHAR(255),
  sla_address VARCHAR(42),
  api_key VARCHAR(255) NOT NULL UNIQUE,
  location VARCHAR(255),
  last_heartbeat TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_device_id (device_id),
  INDEX idx_sla_address (sla_address),
  INDEX idx_api_key (api_key)
);

-- SLA Events Log (for audit trail)
CREATE TABLE IF NOT EXISTS sla_events (
  id SERIAL PRIMARY KEY,
  sla_address VARCHAR(42) NOT NULL,
  event_type VARCHAR(100), -- 'CREATED', 'ACCEPTED', 'REJECTED', 'SETTLED', 'BREACHED'
  event_description TEXT,
  actor_address VARCHAR(42),
  transaction_hash VARCHAR(66),
  event_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata JSON,
  INDEX idx_sla_address (sla_address),
  INDEX idx_event_type (event_type),
  INDEX idx_event_timestamp (event_timestamp),
  FOREIGN KEY (sla_address) REFERENCES sla_records(sla_address) ON DELETE CASCADE
);

-- ML Training Data (for error rate classification)
CREATE TABLE IF NOT EXISTS ml_training_data (
  id SERIAL PRIMARY KEY,
  sla_address VARCHAR(42) NOT NULL,
  metric_value NUMERIC(20, 8),
  error_rate_percentage NUMERIC(5, 2),
  classification VARCHAR(50), -- 'GREEN', 'YELLOW', 'RED'
  classified_at TIMESTAMP,
  used_for_training BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sla_address (sla_address),
  INDEX idx_classification (classification),
  INDEX idx_used_for_training (used_for_training)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_metrics_sla_timestamp ON metrics_data(sla_address, metric_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_compliance_sla_hour ON compliance_summary(sla_address, hour_start DESC);
CREATE INDEX IF NOT EXISTS idx_events_sla_type ON sla_events(sla_address, event_type);
