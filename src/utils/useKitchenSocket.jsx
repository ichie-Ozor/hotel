import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const KITCHEN_EVENTS = [
  "kitchen:connected",
  "kitchen:order-created",
  "kitchen:order-accepted",
  "kitchen:order-started",
  "kitchen:order-paused",
  "kitchen:order-ready",
  "kitchen:order-completed",
  "kitchen:order-cancelled",
  "kitchen:order-rejected",
  "kitchen:order-updated",
  "kitchen:station-updated",
  "kitchen:stock-low",
  "kitchen:stock-updated",
  "kitchen:stock-request-updated",
  "kitchen:wastage-updated",
  "kitchen:production-updated",
  "kitchen:menu-updated",
  "restaurant:kitchen-status-updated",
  "roomservice:kitchen-status-updated",
];

/**
 * Screens still poll as a slow fallback, so losing the socket degrades to
 * slower updates instead of a frozen board.
 */
export const useKitchenSocket = (onEvent) => {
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
      reconnectionDelay: 800,
      reconnectionDelayMax: 6000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      // Events emitted while offline are lost, so resync on every reconnect.
      handlerRef.current?.("socket:connected", {});
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));

    KITCHEN_EVENTS.forEach((event) => {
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

export { SOCKET_URL };
