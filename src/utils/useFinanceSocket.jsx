import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const FINANCE_EVENTS = [
  "finance:payment-recorded",
  "finance:payment-failed",
  "finance:refund-recorded",
  "finance:refund-requested",
  "finance:expense-created",
  "finance:expense-approved",
  "finance:expense-paid",
  "finance:journal-posted",
  "finance:journal-reversed",
  "finance:invoice-created",
  "finance:invoice-overdue",
  "finance:cashier-shift-opened",
  "finance:cashier-shift-closed",
  "finance:cashier-discrepancy",
  "finance:low-cash",
  "finance:bank-reconciled",
  "finance:payroll-approved",
  "finance:payroll-paid",
  "finance:budget-overrun",
  "finance:large-transaction",
  "finance:period-closed",
  "finance:revenue-posted",
];

export const useFinanceSocket = (onEvent) => {
  const socketRef = useRef(null);
  const handlerRef = useRef(onEvent);
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);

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

    FINANCE_EVENTS.forEach((event) => {
      socket.on(event, (payload) => {
        setLastEvent({ event, payload, at: new Date().toISOString() });
        handlerRef.current?.(event, payload);
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return { socket: socketRef.current, connected, lastEvent };
};

export { FINANCE_EVENTS, SOCKET_URL };
