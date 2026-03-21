import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

export default {
  // Blockchain Configuration
  rpcUrl: process.env.RPC_URL || "http://localhost:8545",
  privateKey: process.env.ORACLE_PRIVATE_KEY,
  oracleAddress: process.env.ORACLE_ADDRESS,

  // Contract Configuration
  slaFactoryAddress: process.env.SLA_FACTORY_ADDRESS,

  // Oracle Configuration
  oracleInterval: parseInt(process.env.ORACLE_INTERVAL) || 30000, // 30 seconds
  pollInterval: 60000, // 1 minute for checking SLA deadlines

  // API Configuration
  weatherApiKey: process.env.WEATHER_API_KEY,
  sensorApiUrl: process.env.SENSOR_API_URL || "http://localhost:3001",

  // Feature Flags
  enabled: process.env.ORACLE_ENABLED === "true",
  debug: process.env.DEBUG === "true",

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",
};
