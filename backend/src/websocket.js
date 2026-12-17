import { WebSocketServer, WebSocket } from "ws";
import logger from "./logger.js";

/**
 * Real-time update server. Clients can subscribe to a specific SLA
 * (`SUBSCRIBE_SLA`) or to user-level updates (`SUBSCRIBE_UPDATES`).
 */
class WebSocketManager {
  constructor(server) {
    this.wss = new WebSocketServer({ server });
    this.clients = new Map(); // userId -> Set<WebSocket>
    this.slaSubscriptions = new Map(); // slaAddress -> Set<WebSocket>

    this.wss.on("connection", (ws) => {
      logger.debug("New WebSocket connection");

      ws.on("message", (data) => {
        try {
          this.handleMessage(ws, JSON.parse(data.toString()));
        } catch (error) {
          logger.error(`WebSocket message error: ${error.message}`);
          ws.send(JSON.stringify({ error: "Invalid message" }));
        }
      });

      ws.on("close", () => this.handleDisconnect(ws));
      ws.on("error", (error) => logger.error(`WebSocket error: ${error.message}`));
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
        logger.warn(`Unknown WebSocket message type: ${type}`);
    }
  }

  subscribeSLA(ws, slaAddress, userId) {
    if (!slaAddress) {
      return;
    }

    if (!this.slaSubscriptions.has(slaAddress)) {
      this.slaSubscriptions.set(slaAddress, new Set());
    }
    this.slaSubscriptions.get(slaAddress).add(ws);

    if (userId) {
      if (!this.clients.has(userId)) {
        this.clients.set(userId, new Set());
      }
      this.clients.get(userId).add(ws);
    }

    ws.send(
      JSON.stringify({
        type: "SUBSCRIBED",
        slaAddress,
        message: "Successfully subscribed to SLA updates",
      }),
    );
  }

  unsubscribeSLA(ws, slaAddress) {
    this.slaSubscriptions.get(slaAddress)?.delete(ws);
    ws.send(JSON.stringify({ type: "UNSUBSCRIBED", slaAddress }));
  }

  subscribeUserUpdates(ws, userId) {
    if (!userId) {
      return;
    }
    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }
    this.clients.get(userId).add(ws);
    ws.send(
      JSON.stringify({
        type: "SUBSCRIBED_USER",
        userId,
        message: "Subscribed to user updates",
      }),
    );
  }

  handleDisconnect(ws) {
    for (const subscribers of this.slaSubscriptions.values()) {
      subscribers.delete(ws);
    }
    for (const userClients of this.clients.values()) {
      userClients.delete(ws);
    }
  }

  sendToSLA(slaAddress, payload) {
    const subscribers = this.slaSubscriptions.get(slaAddress);
    if (!subscribers) {
      return;
    }
    const message = JSON.stringify({ ...payload, slaAddress, timestamp: new Date().toISOString() });
    for (const client of subscribers) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }

  broadcastMetricUpdate(slaAddress, metric) {
    this.sendToSLA(slaAddress, { type: "METRIC_UPDATE", metric });
  }

  broadcastSLAStatusChange(slaAddress, newStatus, details) {
    this.sendToSLA(slaAddress, { type: "SLA_STATUS_CHANGED", newStatus, details });
  }

  broadcastBreachAlert(slaAddress, breachData) {
    this.sendToSLA(slaAddress, { type: "SLA_BREACH", breachData, severity: "HIGH" });
  }

  broadcastToUser(userId, event) {
    const clients = this.clients.get(userId);
    if (!clients) {
      return;
    }
    const message = JSON.stringify({ type: "USER_EVENT", event, timestamp: new Date().toISOString() });
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }

  getStats() {
    return {
      totalConnections: this.wss.clients.size,
      totalUsers: this.clients.size,
      totalSLASubscriptions: this.slaSubscriptions.size,
    };
  }
}

export default WebSocketManager;
