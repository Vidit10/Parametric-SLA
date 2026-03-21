import Oracle from "./oracle.js";
import logger from "./logger.js";

/**
 * Main entry point for the Oracle service
 */
async function main() {
  try {
    logger.info("═══════════════════════════════════════");
    logger.info("  Parametric SLA DApp - Oracle Service");
    logger.info("═══════════════════════════════════════");

    // Start Oracle
    await Oracle.start();

    // Handle graceful shutdown
    process.on("SIGTERM", async () => {
      logger.info("SIGTERM received...");
      await Oracle.stop();
      process.exit(0);
    });

    process.on("SIGINT", async () => {
      logger.info("SIGINT received...");
      await Oracle.stop();
      process.exit(0);
    });

    // Log status every 60 seconds
    setInterval(() => {
      const status = Oracle.getStatus();
      logger.info(`Oracle Status: ${JSON.stringify(status)}`);
    }, 60000);

    logger.info("Oracle is running. Press Ctrl+C to stop.");
  } catch (error) {
    logger.error(`Fatal error: ${error.message}`);
    process.exit(1);
  }
}

main();
