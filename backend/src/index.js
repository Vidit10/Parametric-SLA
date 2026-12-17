import "dotenv/config";
import Oracle from "./oracle.js";
import logger from "./logger.js";

/**
 * Entry point for the standalone oracle process.
 * The REST API / WebSocket server is started separately with `npm run server`.
 */
async function main() {
  try {
    logger.info("Parametric SLA - Oracle service starting");

    await Oracle.start();

    const shutdown = async (signal) => {
      logger.info(`${signal} received, stopping oracle`);
      await Oracle.stop();
      process.exit(0);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    setInterval(() => {
      logger.info(`Oracle status: ${JSON.stringify(Oracle.getStatus())}`);
    }, 60000);

    logger.info("Oracle is running. Press Ctrl+C to stop.");
  } catch (error) {
    logger.error(`Fatal error: ${error.message}`);
    process.exit(1);
  }
}

main();
