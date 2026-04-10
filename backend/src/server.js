// Express API Server for Backend

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import db from "./db.js";
import logger from "./logger.js";
import WebSocketManager from "./websocket.js";

// Route imports
import authRoutes from "./routes/authRoutes.js";
import esp32Routes from "./routes/esp32Routes.js";
import metricsRoutes from "./routes/metricsRoutes.js";
import oracleRoutes from "./routes/oracleRoutes.js";
import slaRoutes from "./routes/slaRoutes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.API_PORT || 3001;

// Initialize WebSocket
const wsManager = new WebSocketManager(server);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Expose WebSocket manager on app
app.locals.wsManager = wsManager;

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    websocket: wsManager.getStats(),
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/esp32", esp32Routes);
app.use("/api/metrics", metricsRoutes);
app.use("/api/oracle", oracleRoutes);
app.use("/api/sla", slaRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(`Error: ${err.message}`);
  res.status(err.status || 500).json({
    error: err.message,
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Start server
server.listen(PORT, () => {
  logger.info(`API Server running on http://localhost:${PORT}`);
  logger.info(`WebSocket running on ws://localhost:${PORT}`);
  logger.info("Available endpoints:");
  logger.info("  POST   /api/esp32/register     - Register ESP32 device");
  logger.info("  POST   /api/esp32/data          - Submit ESP32 data");
  logger.info("  POST   /api/esp32/batch         - Submit batch of metrics");
  logger.info("  GET    /api/esp32/status/:id    - Get device status");
  logger.info("  POST   /api/metrics/submit      - Submit metric to SLA");
  logger.info("  POST   /api/metrics/batch       - Batch submit metrics");
  logger.info("  GET    /api/metrics/:address    - Get SLA metrics");
  logger.info("  POST   /api/sla/check-deadline  - Check SLA deadline");
  logger.info("  GET    /api/sla/:id/settlement  - Get settlement details");
  logger.info("  GET    /health                  - Health check");
});

export default app;
