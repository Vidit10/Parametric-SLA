import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import http from "http";
import config from "../config/oracle.config.js";
import logger from "./logger.js";
import WebSocketManager from "./websocket.js";
import errorHandler from "./middleware/errorHandler.js";

import authRoutes from "./routes/authRoutes.js";
import esp32Routes from "./routes/esp32Routes.js";
import metricsRoutes from "./routes/metricsRoutes.js";
import oracleRoutes from "./routes/oracleRoutes.js";
import slaRoutes from "./routes/slaRoutes.js";

const app = express();
const server = http.createServer(app);

// WebSocket server shares the HTTP server with the REST API.
const wsManager = new WebSocketManager(server);
app.locals.wsManager = wsManager;

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cors({ origin: config.corsOrigin === "*" ? true : config.corsOrigin.split(",") }));

// Basic abuse protection for the API surface.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please retry shortly." },
});
app.use("/api", apiLimiter);

app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.path}`);
  next();
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    websocket: wsManager.getStats(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/esp32", esp32Routes);
app.use("/api/metrics", metricsRoutes);
app.use("/api/oracle", oracleRoutes);
app.use("/api/sla", slaRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

app.use(errorHandler);

server.listen(config.port, () => {
  logger.info(`API server listening on http://localhost:${config.port}`);
  logger.info(`WebSocket server listening on ws://localhost:${config.port}`);
});

export default app;

