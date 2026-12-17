import config from "../config/oracle.config.js";
import contractInteraction from "./contractInteraction.js";
import db from "./db.js";
import logger from "./logger.js";

/**
 * Generates a simulated metric reading for demo/testnet environments.
 * Real deployments can replace this with dataProvider.fetchMetric().
 */
function generateMetricValue(metric, threshold) {
  const name = (metric || "").toLowerCase();

  if (name.includes("uptime")) {
    return Math.floor(Math.random() * 11) + 90; // 90-100
  }
  if (name.includes("temperature")) {
    return Math.floor(Math.random() * 11) + 15; // 15-25
  }
  if (name.includes("latency")) {
    return Math.floor(Math.random() * 41) + 10; // 10-50
  }

  // Generic metric: fluctuate around the threshold so both outcomes occur.
  const spread = Math.max(1, Math.round(threshold * 0.1));
  const min = Math.max(0, threshold - spread);
  return min + Math.floor(Math.random() * (spread * 2 + 1));
}

/**
 * Oracle service: watches active SLAs, submits metric readings and
 * triggers deadline settlement when the SLA period has elapsed.
 */
class Oracle {
  constructor() {
    this.isRunning = false;
    this.tracked = new Map(); // slaAddress -> details
    this.timers = [];
  }

  async start() {
    if (!config.enabled) {
      logger.info("Oracle is disabled (ORACLE_ENABLED=false)");
      return;
    }

    await contractInteraction.initialize();
    logger.info(`Oracle signer balance: ${await contractInteraction.getBalance()} ETH`);

    await this.syncSLAs();

    this.timers.push(
      setInterval(() => this.tickMetrics(), config.oracleInterval),
      setInterval(() => this.tickDeadlines(), config.deadlineCheckInterval),
    );

    this.isRunning = true;
    logger.info(
      `Oracle started (metric interval ${config.oracleInterval} ms, deadline interval ${config.deadlineCheckInterval} ms)`,
    );
  }

  /**
   * Refresh the set of monitored SLAs from the factory.
   */
  async syncSLAs() {
    try {
      const addresses = await contractInteraction.getAllSLAs();

      for (const address of addresses) {
        if (this.tracked.has(address)) {
          continue;
        }

        const details = await contractInteraction.getSLADetails(address);
        if (!details) {
          continue;
        }

        if (details.statusLabel === "ACTIVE") {
          this.tracked.set(address, details);
          contractInteraction.watchSLAEvents(address, (event) => this.handleSLAEvent(address, event));
          logger.info(`Monitoring SLA ${address} (${details.metric}, threshold ${details.threshold})`);
        }
      }

      // Drop SLAs that are no longer active.
      for (const address of Array.from(this.tracked.keys())) {
        const details = await contractInteraction.getSLADetails(address);
        if (!details || details.statusLabel !== "ACTIVE") {
          this.untrack(address);
        }
      }
    } catch (error) {
      logger.error(`Failed to sync SLAs: ${error.message}`);
    }
  }

  async tickMetrics() {
    if (!this.isRunning) {
      return;
    }

    await this.syncSLAs();

    for (const [address, details] of Array.from(this.tracked.entries())) {
      try {
        const value = generateMetricValue(details.metric, details.threshold);
        await contractInteraction.submitMetric(address, value);
        await db.recordMetric(address, value, "oracle", { metric: details.metric });
      } catch (error) {
        logger.error(`Metric submission failed for ${address}: ${error.message}`);
      }
    }
  }

  async tickDeadlines() {
    if (!this.isRunning) {
      return;
    }

    const now = Math.floor(Date.now() / 1000);

    for (const [address, details] of Array.from(this.tracked.entries())) {
      try {
        if (details.startTime > 0 && now >= details.startTime + details.duration) {
          await contractInteraction.checkDeadline(address);
          this.untrack(address);
        }
      } catch (error) {
        logger.error(`Deadline check failed for ${address}: ${error.message}`);
      }
    }
  }

  handleSLAEvent(slaAddress, event) {
    logger.info(`Event from SLA ${slaAddress}: ${event.type}`);

    if (event.type === "SLABreached") {
      logger.warn(`SLA ${slaAddress} breached: ${event.reason}`);
      this.untrack(slaAddress);
    } else if (event.type === "SLASucceeded") {
      logger.info(`SLA ${slaAddress} succeeded`);
      this.untrack(slaAddress);
    }
  }

  untrack(slaAddress) {
    if (!this.tracked.has(slaAddress)) {
      return;
    }
    this.tracked.delete(slaAddress);
    contractInteraction.stopWatchingSLA(slaAddress);
    logger.info(`Stopped monitoring SLA ${slaAddress}`);
  }

  async stop() {
    for (const timer of this.timers) {
      clearInterval(timer);
    }
    this.timers = [];
    contractInteraction.stopAllWatchers();
    this.tracked.clear();
    this.isRunning = false;
    logger.info("Oracle stopped");
  }

  getStatus() {
    return {
      running: this.isRunning,
      monitoredSLAs: this.tracked.size,
    };
  }
}

export default new Oracle();
