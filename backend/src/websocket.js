import { WebSocketServer } from "ws";
import logger from "./utils/logger.js";
import db from "./db.js";

class WebSocketManager {
  constructor(server) {
    this.wss = new WebSocketServer({ server });
    this.clients = new Map(); // Map of userId -> Set of WebSockets
    this.slaSubscriptions = new Map(); // Map of slaAddress -> Set of client connections
    
    this.setupServer();
  }

  setupServer() {
    this.wss.on("connection", (ws) => {
      logger.info("New WebSocket connection");

      ws.on("message", (data) => {
        try {
          const message = JSON.parse(data);
          this.handleMessage(ws, message);
        } catch (error) {
          logger.error(`WebSocket message error: ${error.message}`);
          ws.send(JSON.stringify({ error: "Invalid message" }));
        }
      });

      ws.on("close", () => {
        this.handleDisconnect(ws);
      });

      ws.on("error", (error) => {
        logger.error(`WebSocket error: ${error.message}`);
      });
    });
  }

  handleMessage(ws, message) {
    const { type, slaAddress, userId } = message;

    switch (type) {
      case "SUBSCRIBE_SLA":
        this.subscribeSLA(ws, slaAddress, userId);
        break;
      case "UNSUBSCRIBE_SLA":
        this.unsubscribeSLA(ws, slaAddress);
        break;
      case "SUBSCRIBE_UPDATES":
        this.subscribeUserUpdates(ws, userId);
        break;
      case "PING":
        ws.send(JSON.stringify({ type: "PONG" }));
        break;
      default:
        logger.warn(`Unknown message type: ${type}`);
    }
  }

  subscribeSLA(ws, slaAddress, userId) {
    logger.info(`User ${userId} subscribed to SLA ${slaAddress}`);

    // Initialize slaAddress subscriptions if needed
    if (!this.slaSubscriptions.has(slaAddress)) {
      this.slaSubscriptions.set(slaAddress, new Set());
    }

    // Add this connection to the SLA subscribers
    this.slaSubscriptions.get(slaAddress).add(ws);

    // Add to user clients
    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }
    this.clients.get(userId).add(ws);

    // Send confirmation
    ws.send(JSON.stringify({
      type: "SUBSCRIBED",
      slaAddress,
      message: "Successfully subscribed to SLA updates",
    }));
  }

  unsubscribeSLA(ws, slaAddress) {
    logger.info(`Unsubscribing from SLA ${slaAddress}`);

    if (this.slaSubscriptions.has(slaAddress)) {
      this.slaSubscriptions.get(slaAddress).delete(ws);
    }

    ws.send(JSON.stringify({
      type: "UNSUBSCRIBED",
      slaAddress,
    }));
  }

  subscribeUserUpdates(ws, userId) {
    logger.info(`User ${userId} subscribed to updates`);

    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }

    this.clients.get(userId).add(ws);

    ws.send(JSON.stringify({
      type: "SUBSCRIBED_USER",
      userId,
      message: "Subscribed to user updates",
    }));
  }

  handleDisconnect(ws) {
    logger.info("Client disconnected");

    // Remove from all SLA subscriptions
    for (const subscribers of this.slaSubscriptions.values()) {
      subscribers.delete(ws);
    }

    // Remove from all user subscriptions
    for (const userClients of this.clients.values()) {
      userClients.delete(ws);
    }
  }

  // Broadcast metric update to SLA subscribers
  broadcastMetricUpdate(slaAddress, metric) {
    if (!this.slaSubscriptions.has(slaAddress)) {
      return;
    }

    const message = JSON.stringify({
      type: "METRIC_UPDATE",
      slaAddress,
      metric,
      timestamp: new Date().toISOString(),
    });

    this.slaSubscriptions.get(slaAddress).forEach((client) => {
      if (client.readyState === 1) { // OPEN
        client.send(message);
      }
    });
  }

  // Broadcast SLA status change
  broadcastSLAStatusChange(slaAddress, newStatus, details) {
    if (!this.slaSubscriptions.has(slaAddress)) {
      return;
    }

    const message = JSON.stringify({
      type: "SLA_STATUS_CHANGED",
      slaAddress,
      newStatus,
      details,
      timestamp: new Date().toISOString(),
    });

    this.slaSubscriptions.get(slaAddress).forEach((client) => {
      if (client.readyState === 1) {
        client.send(message);
      }
    });
  }

  // Broadcast event to specific user
  broadcastToUser(userId, event) {
    if (!this.clients.has(userId)) {
      return;
    }

    const message = JSON.stringify({
      type: "USER_EVENT",
      event,
      timestamp: new Date().toISOString(),
    });

    this.clients.get(userId).forEach((client) => {
      if (client.readyState === 1) {
        client.send(message);
      }
    });
  }

  // Broadcast breach alert
  broadcastBreachAlert(slaAddress, breachData) {
    if (!this.slaSubscriptions.has(slaAddress)) {
      return;
    }

    const message = JSON.stringify({
      type: "SLA_BREACH",
      slaAddress,
      breachData,
      severity: "HIGH",
      timestamp: new Date().toISOString(),
    });

    this.slaSubscriptions.get(slaAddress).forEach((client) => {
      if (client.readyState === 1) {
        client.send(message);
      }
    });
  }

  // Get subscription stats
  getStats() {
    return {
      totalConnections: this.wss.clients.size,
      totalUsers: this.clients.size,
      totalSLASubscriptions: this.slaSubscriptions.size,
      subscriptionDetails: Array.from(this.slaSubscriptions.entries()).map(([sla, clients]) => ({
        slaAddress: sla,
        subscribers: clients.size,
      })),
    };
  }
}

export default WebSocketManager;
