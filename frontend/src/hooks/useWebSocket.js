import { useEffect, useRef, useCallback } from "react";

export const useWebSocket = (url = "ws://localhost:3001") => {
  const wsRef = useRef(null);
  const listenerRef = useRef(new Map());

  useEffect(() => {
    try {
      wsRef.current = new WebSocket(url);

      wsRef.current.onopen = () => {
        console.log("WebSocket connected");
      };

      wsRef.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          // Call all listeners for this message type
          if (listenerRef.current.has(message.type)) {
            listenerRef.current.get(message.type).forEach(callback => {
              callback(message);
            });
          }
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error("WebSocket error:", error);
      };

      wsRef.current.onclose = () => {
        console.log("WebSocket disconnected");
      };

      return () => {
        if (wsRef.current) {
          wsRef.current.close();
        }
      };
    } catch (error) {
      console.error("Failed to connect WebSocket:", error);
    }
  }, [url]);

  const send = useCallback((message) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const subscribe = useCallback((messageType, callback) => {
    if (!listenerRef.current.has(messageType)) {
      listenerRef.current.set(messageType, new Set());
    }
    listenerRef.current.get(messageType).add(callback);

    // Return unsubscribe function
    return () => {
      listenerRef.current.get(messageType).delete(callback);
    };
  }, []);

  const subscribeToSLA = useCallback((slaAddress, userId) => {
    send({
      type: "SUBSCRIBE_SLA",
      slaAddress,
      userId,
    });
  }, [send]);

  const unsubscribeFromSLA = useCallback((slaAddress) => {
    send({
      type: "UNSUBSCRIBE_SLA",
      slaAddress,
    });
  }, [send]);

  const isConnected = useCallback(() => {
    return wsRef.current && wsRef.current.readyState === WebSocket.OPEN;
  }, []);

  return {
    send,
    subscribe,
    subscribeToSLA,
    unsubscribeFromSLA,
    isConnected,
  };
};
