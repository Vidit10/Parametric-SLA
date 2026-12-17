import { useEffect, useRef, useCallback, useMemo, useState } from "react";

const DEFAULT_WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:3001";

/**
 * WebSocket hook with a stable API. The returned object is memoized so it can
 * safely be used in effect dependency arrays.
 */
export const useWebSocket = (url = DEFAULT_WS_URL) => {
  const wsRef = useRef(null);
  const listenersRef = useRef(new Map());
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let socket;
    try {
      socket = new WebSocket(url);
    } catch {
      return undefined;
    }

    wsRef.current = socket;

    socket.onopen = () => setConnected(true);
    socket.onclose = () => setConnected(false);
    socket.onerror = () => setConnected(false);
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const listeners = listenersRef.current.get(message.type);
        if (listeners) {
          listeners.forEach((callback) => callback(message));
        }
      } catch {
        // Ignore malformed messages.
      }
    };

    return () => {
      socket.close();
      wsRef.current = null;
      setConnected(false);
    };
  }, [url]);

  const send = useCallback((message) => {
    const socket = wsRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }, []);

  const subscribe = useCallback((messageType, callback) => {
    if (!listenersRef.current.has(messageType)) {
      listenersRef.current.set(messageType, new Set());
    }
    listenersRef.current.get(messageType).add(callback);

    return () => {
      listenersRef.current.get(messageType)?.delete(callback);
    };
  }, []);

  const subscribeToSLA = useCallback(
    (slaAddress, userId) => send({ type: "SUBSCRIBE_SLA", slaAddress, userId }),
    [send],
  );

  const unsubscribeFromSLA = useCallback(
    (slaAddress) => send({ type: "UNSUBSCRIBE_SLA", slaAddress }),
    [send],
  );

  return useMemo(
    () => ({ connected, send, subscribe, subscribeToSLA, unsubscribeFromSLA }),
    [connected, send, subscribe, subscribeToSLA, unsubscribeFromSLA],
  );
};
