import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export default {
  // Blockchain
  rpcUrl: process.env.RPC_URL || "http://127.0.0.1:7545",
  chainId: toInt(process.env.CHAIN_ID, 1337),
  privateKey: process.env.ORACLE_PRIVATE_KEY,
  slaFactoryAddress: process.env.SLA_FACTORY_ADDRESS,

  // Oracle loop
  oracleInterval: toInt(process.env.ORACLE_INTERVAL, 30000),
  deadlineCheckInterval: toInt(process.env.DEADLINE_CHECK_INTERVAL, 60000),
  enabled: process.env.ORACLE_ENABLED !== "false",

  // API server
  port: toInt(process.env.API_PORT, 3001),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-in-production",
  adminAddresses: process.env.ADMIN_ADDRESSES || "",

  // External data sources
  sensorApiUrl: process.env.SENSOR_API_URL || "http://localhost:3001",

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",
  debug: process.env.DEBUG === "true",
};
