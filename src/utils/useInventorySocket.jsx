import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const INVENTORY_EVENTS = [
  "inventory:stock-updated",
  "inventory:low-stock",
  "inventory:out-of-stock",
  "inventory:expiring",
  "inventory:movement",
  "inventory:request-updated",
  "inventory:purchase-updated",
  "inventory:grn-updated",
  "inventory:transfer-updated",
  "inventory:return-updated",
  "inventory:adjustment-updated",
  "inventory:wastage-updated",
  "inventory:stocktake-updated",
];

export const useInventorySocket = (onEvent) => {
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
      handlerRef.current?.("socket:connected", {});
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));

    INVENTORY_EVENTS.forEach((event) => {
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

export { INVENTORY_EVENTS, SOCKET_URL };
