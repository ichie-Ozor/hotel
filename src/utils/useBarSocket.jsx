import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const BAR_EVENTS = [
  "bar:order-created",
  "bar:order-updated",
  "bar:order-accepted",
  "bar:order-preparing",
  "bar:order-ready",
  "bar:order-served",
  "bar:order-cancelled",
  "bar:order-paid",
  "bar:payment-reversed",
  "bar:stock-low",
  "bar:stock-updated",
  "restaurant:beverage-ready",
  "restaurant:beverage-served",
];

/**
 * Authenticated, hotel-scoped Socket.IO connection. Screens still poll as a
 * fallback, so a dropped socket degrades to slower updates rather than a
 * broken page.
 */
export const useBarSocket = (onEvent) => {
  const socketRef = useRef(null);
  const handlerRef = useRef(onEvent);
  const [connected, setConnected] = useState(false);

  handlerRef.current = onEvent;

  useEffect(() => {
    const stored = localStorage.getItem("hotel_user");
    if (!stored) return undefined;

    let user;
    try {
      user = JSON.parse(stored);
    } catch (error) {
      return undefined;
    }
    if (!user?.token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token: user.token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      // Resync after any reconnect, because events emitted while offline are lost.
      handlerRef.current?.("socket:connected", {});
    });

    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));

    BAR_EVENTS.forEach((event) => {
      socket.on(event, (payload) => handlerRef.current?.(event, payload));
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return { socket: socketRef.current, connected };
};

export { SOCKET_URL, BAR_EVENTS };
