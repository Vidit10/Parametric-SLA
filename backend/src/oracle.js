import cron from "node-cron";
import contractInteraction from "./contractInteraction.js";
import dataProvider from "./dataProvider.js";
import config from "../config/oracle.config.js";
import logger from "./logger.js";

class Oracle {
  constructor() {
    this.isRunning = false;
    this.tasks = new Map();
    this.slaConfigs = new Map();
  }

  /**
   * Initialize and start the Oracle
   */
  async start() {
    try {
      if (!config.enabled) {
        logger.info("Oracle is disabled in configuration");
        return;
      }

      logger.info("🚀 Starting Parametric SLA Oracle...");

      // Initialize blockchain connection
      await contractInteraction.initialize();

      // Check balance
      const balance = await contractInteraction.getBalance();
      logger.info(`Oracle account balance: ${balance} ETH`);

      // Get active SLAs
      await this.monitorAllSLAs();

      // Set up periodic checks
      this.setupPeriodicChecks();

      this.isRunning = true;
      logger.info("✅ Oracle started successfully");
    } catch (error) {
      logger.error(`Failed to start Oracle: ${error.message}`);
      throw error;
    }
  }

  /**
   * Monitor all active SLAs
   */
  async monitorAllSLAs() {
    try {
      const slaAddresses = await contractInteraction.getActiveSLAs();

      if (slaAddresses.length === 0) {
        logger.info("No active SLAs found");
        return;
      }

      logger.info(`📊 Monitoring ${slaAddresses.length} SLA(s)`);

      for (const slaAddress of slaAddresses) {
        await this.monitorSLA(slaAddress);
      }
    } catch (error) {
      logger.error(`Failed to monitor SLAs: ${error.message}`);
    }
  }

  /**
   * Monitor individual SLA
   */
  async monitorSLA(slaAddress) {
    try {
      logger.info(`Setting up monitoring for SLA: ${slaAddress}`);

      const details = await contractInteraction.getSLADetails(slaAddress);
      if (!details) {
        logger.warn(`Could not get details for SLA ${slaAddress}`);
        return;
      }

      // Store configuration
      this.slaConfigs.set(slaAddress, details);

      // Set up metric update task
      await this.setupMetricUpdate(slaAddress, details);

      // Watch events
      contractInteraction.watchSLAEvents(slaAddress, (event) => {
        this.handleSLAEvent(slaAddress, event);
      });

      logger.info(`✓ Monitoring configured for SLA ${slaAddress}`);
    } catch (error) {
      logger.error(`Failed to monitor SLA ${slaAddress}: ${error.message}`);
    }
  }

  /**
   * Setup periodic metric updates
   */
  async setupMetricUpdate(slaAddress, details) {
    try {
      // Create a periodic task to fetch and submit metrics
      const task = cron.schedule(
        `*/${Math.floor(config.oracleInterval / 1000)} * * * * *`,
        async () => {
          await this.fetchAndSubmitMetric(slaAddress, details);
        },
      );

      this.tasks.set(`${slaAddress}-metric`, task);
      logger.debug(`Metric update task created for ${slaAddress}`);
    } catch (error) {
      logger.error(`Failed to setup metric update: ${error.message}`);
    }
  }

  /**
   * Fetch metric data and submit to contract
   */
  async fetchAndSubmitMetric(slaAddress, details) {
    try {
      logger.debug(`Fetching metric ${details.metric} for SLA ${slaAddress}`);

      // Fetch metric based on type
      let metricValue = 0;

      switch (details.metric.toLowerCase()) {
        case "uptime":
          // Simulate uptime fetch (90-100%)
          metricValue = Math.floor(Math.random() * 10) + 90;
          break;
        case "temperature":
          // Simulate temperature fetch (15-25°C)
          metricValue = Math.floor(Math.random() * 10) + 15;
          break;
        case "latency":
          // Simulate latency fetch (10-50ms)
          metricValue = Math.floor(Math.random() * 40) + 10;
          break;
        default:
          metricValue = 50;
      }

      logger.info(`📈 Metric ${details.metric}: ${metricValue}`);

      // Submit to contract
      await contractInteraction.submitMetric(slaAddress, metricValue);
    } catch (error) {
      logger.error(`Failed to fetch/submit metric: ${error.message}`);
    }
  }

  /**
   * Setup periodic deadline checks
   */
  setupPeriodicChecks() {
    // Check SLA deadlines every minute
    const task = cron.schedule("0 * * * * *", async () => {
      logger.debug("Checking SLA deadlines...");
      await this.monitorAllSLAs();
    });

    this.tasks.set("deadline-check", task);
    logger.info("Deadline check task scheduled");
  }

  /**
   * Handle contract events
   */
  handleSLAEvent(slaAddress, event) {
    logger.info(`📡 Event from SLA ${slaAddress}: ${event.type}`);

    switch (event.type) {
      case "MetricUpdated":
        logger.debug(`Metric updated: ${event.value}`);
        break;
      case "SLABreached":
        logger.warn(`⚠️  SLA BREACHED: ${event.reason}`);
        // Stop monitoring this SLA
        this.stopSLAMonitoring(slaAddress);
        break;
      case "SLASucceeded":
        logger.info(`✅ SLA SUCCEEDED`);
        // Stop monitoring this SLA
        this.stopSLAMonitoring(slaAddress);
        break;
      default:
        logger.debug(`Unknown event: ${event.type}`);
    }
  }

  /**
   * Stop monitoring specific SLA
   */
  stopSLAMonitoring(slaAddress) {
    try {
      // Stop metric update task
      const taskKey = `${slaAddress}-metric`;
      const task = this.tasks.get(taskKey);
      if (task) {
        task.stop();
        task.destroy();
        this.tasks.delete(taskKey);
      }

      // Stop watching events
      contractInteraction.stopWatchingSLA(slaAddress);

      // Remove config
      this.slaConfigs.delete(slaAddress);

      logger.info(`✓ Stopped monitoring SLA ${slaAddress}`);
    } catch (error) {
      logger.error(`Failed to stop monitoring: ${error.message}`);
    }
  }

  /**
   * Stop the Oracle
   */
  async stop() {
    try {
      logger.info("🛑 Stopping Oracle...");

      // Stop all tasks
      for (const task of this.tasks.values()) {
        task.stop();
        task.destroy();
      }
      this.tasks.clear();

      // Stop watching all SLAs
      for (const slaAddress of this.slaConfigs.keys()) {
        contractInteraction.stopWatchingSLA(slaAddress);
      }
      this.slaConfigs.clear();

      this.isRunning = false;
      logger.info("✅ Oracle stopped");
    } catch (error) {
      logger.error(`Failed to stop Oracle: ${error.message}`);
    }
  }

  /**
   * Get Oracle status
   */
  getStatus() {
    return {
      running: this.isRunning,
      slas: this.slaConfigs.size,
      tasks: this.tasks.size,
    };
  }
}

export default new Oracle();
