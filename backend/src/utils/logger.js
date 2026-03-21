import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir = path.join(__dirname, "../../logs");

// Create logs directory if it doesn't exist
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logLevels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const currentLevel = logLevels[process.env.LOG_LEVEL || "info"];

const getTimestamp = () => {
  return new Date().toISOString();
};

const getLogFile = (level) => {
  const date = new Date().toISOString().split("T")[0];
  return path.join(logsDir, `${date}-${level}.log`);
};

const formatMessage = (level, message) => {
  return `[${getTimestamp()}] [${level.toUpperCase()}] ${message}`;
};

const writeLog = (level, message) => {
  const formatted = formatMessage(level, message);
  console.log(formatted);

  if (logLevels[level] <= currentLevel) {
    try {
      fs.appendFileSync(getLogFile(level), formatted + "\n");
    } catch (error) {
      console.error("Failed to write to log file:", error);
    }
  }
};

const logger = {
  error: (message) => writeLog("error", message),
  warn: (message) => writeLog("warn", message),
  info: (message) => writeLog("info", message),
  debug: (message) => writeLog("debug", message),
};

export default logger;
