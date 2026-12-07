import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  HiOutlineClock,
  HiOutlineExclamation,
  HiOutlinePause,
  HiOutlinePlay,
  HiOutlineCheck,
  HiOutlineX,
} from "react-icons/hi";
import {
  Badge,
  PriorityBadge,
  StatusBadge,
  elapsedLabel,
  statusTone,
} from "./ui";

const itemNextAction = {
  NEW: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "READY",
  PAUSED: "PREPARING",
};

const elapsedSeconds = (from) =>
  from ? Math.max(0, (Date.now() - new Date(from).getTime()) / 1000) : 0;

export default function KitchenOrderCard({
  order,
  stations = [],
  onAction,
  onItemAction,
  compact = false,
}) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!order) return null;

  const timerStart =
    order.status === "READY"
      ? order.readyAt || order.startedAt || order.orderTime
      : order.status === "PREPARING" || order.status === "PAUSED"
        ? order.startedAt || order.acceptedAt || order.orderTime
        : order.acceptedAt || order.orderTime;

  const budget = (Number(order.estimatedPreparationMinutes) || 15) * 60;
  const delayed = order.status !== "READY" && elapsedSeconds(timerStart) > budget + 300;
  const stationName = (id) =>
    stations.find((station) => String(station._id) === String(id))?.name || "Station";

  const items = order.items || [];
  const readyCount = items.filter((item) => ["READY", "COMPLETED"].includes(item.status)).length;
  void tick;

  const canCancel = ["NEW", "ACCEPTED", "PREPARING", "PAUSED", "READY"].includes(order.status);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: delayed ? [1, 1.004, 1] : 1,
      }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22 }}
      className={`relative bg-white rounded-xl border shadow-sm overflow-hidden ${
        delayed ? "border-rose-300 ring-2 ring-rose-100" : "border-slate-200"
      }`}
    >
      <div
        className={`absolute inset-y-0 left-0 w-1.5 ${
          delayed
            ? "bg-rose-500"
            : order.priority === "URGENT"
              ? "bg-rose-500"
              : order.priority === "HIGH"
                ? "bg-orange-400"
                : "bg-primary-400"
        }`}
      />

      <div className={`${compact ? "p-3" : "p-4"} pl-5`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-bold text-slate-800 truncate">
              {order.kitchenOrderNumber}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {(order.sourceType || "").replace(/_/g, " ")}
              {order.tableNumber || order.tableId
                ? ` • Table ${order.tableNumber || order.tableId}`
                : ""}
              {order.roomNumber || order.roomId
                ? ` • Room ${order.roomNumber || order.roomId}`
                : ""}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <PriorityBadge priority={order.priority} />
            <span
              className={`inline-flex items-center gap-1 text-xs font-mono font-bold ${
                delayed ? "text-rose-600 animate-pulse" : "text-slate-600"
              }`}
            >
              <HiOutlineClock className="w-3.5 h-3.5" />
              {elapsedLabel(timerStart)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
          <StatusBadge status={order.status} />
          {delayed && (
            <Badge tone="rose">
              <HiOutlineExclamation className="w-3 h-3" /> Delayed
            </Badge>
          )}
          {items.length > 0 && (
            <Badge tone={readyCount === items.length ? "emerald" : "slate"}>
              {readyCount}/{items.length} ready
            </Badge>
          )}
        </div>

        <div className="mt-3 space-y-1.5">
          {items.map((item) => {
            const next = itemNextAction[item.status];
            const tone = statusTone(item.status);
            return (
              <div
                key={item._id}
                className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-2 py-1.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    <span className="font-bold text-primary-700">{item.quantity}×</span>{" "}
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {item.stationId?.name || stationName(item.stationId)} · {item.status}
                    {item.modifiers?.length ? ` · ${item.modifiers.join(", ")}` : ""}
                  </p>
                  {item.notes && (
                    <p className="text-[11px] italic text-amber-700">“{item.notes}”</p>
                  )}
                  {item.allergens?.length > 0 && (
                    <p className="text-[10px] font-semibold text-rose-600">
                      ⚠ {item.allergens.join(", ")}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      tone === "emerald"
                        ? "bg-emerald-500"
                        : tone === "rose"
                          ? "bg-rose-500"
                          : tone === "violet"
                            ? "bg-violet-500"
                            : "bg-slate-400"
                    }`}
                  />
                  {onItemAction && next && (
                    <button
                      type="button"
                      title={`Mark ${next.toLowerCase()}`}
                      onClick={() => onItemAction(order, item, next)}
                      className="p-1 rounded text-slate-400 hover:text-primary-700 hover:bg-white"
                    >
                      <HiOutlinePlay className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onItemAction && ["READY", "COMPLETED", "CANCELLED"].includes(item.status) === false && (
                    <button
                      type="button"
                      title="Mark item ready"
                      onClick={() => onItemAction(order, item, "READY")}
                      className="p-1 rounded text-slate-400 hover:text-emerald-600 hover:bg-white"
                    >
                      <HiOutlineCheck className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onItemAction && !["CANCELLED", "COMPLETED"].includes(item.status) && (
                    <button
                      type="button"
                      title="Cancel item"
                      onClick={() =>
                        window.confirm(`Cancel ${item.name}?`) &&
                        onItemAction(order, item, "CANCELLED")
                      }
                      className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white"
                    >
                      <HiOutlineX className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {items.length === 0 && (
            <p className="text-xs italic text-slate-400">No items attached</p>
          )}
        </div>

        {order.specialInstructions && (
          <p className="mt-2 text-xs rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-2 py-1.5">
            📝 {order.specialInstructions}
          </p>
        )}

        {onAction && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {order.status === "NEW" && (
              <>
                <Action onClick={() => onAction(order, "accept")} tone="success">
                  Accept
                </Action>
                <Action
                  onClick={() =>
                    onAction(order, "reject", window.prompt("Rejection reason?") || "Out of stock")
                  }
                  tone="danger"
                >
                  Reject
                </Action>
              </>
            )}
            {order.status === "ACCEPTED" && (
              <Action onClick={() => onAction(order, "start")} tone="primary">
                Start
              </Action>
            )}
            {order.status === "PREPARING" && (
              <>
                <Action onClick={() => onAction(order, "ready")} tone="success">
                  Mark ready
                </Action>
                <Action onClick={() => onAction(order, "pause")} tone="secondary">
                  <HiOutlinePause className="w-3.5 h-3.5" /> Pause
                </Action>
              </>
            )}
            {order.status === "PAUSED" && (
              <Action onClick={() => onAction(order, "resume")} tone="primary">
                <HiOutlinePlay className="w-3.5 h-3.5" /> Resume
              </Action>
            )}
            {order.status === "READY" && (
              <Action onClick={() => onAction(order, "complete")} tone="success">
                Complete
              </Action>
            )}
            {canCancel && order.status !== "READY" && (
              <Action
                onClick={() =>
                  window.confirm("Cancel this kitchen order?") &&
                  onAction(order, "cancel", window.prompt("Cancellation reason?") || "Cancelled")
                }
                tone="secondary"
              >
                Cancel
              </Action>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

const Action = ({ children, onClick, tone }) => {
  const styles = {
    primary: "bg-primary-600 text-white hover:bg-primary-700",
    success: "bg-emerald-600 text-white hover:bg-emerald-700",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    secondary: "bg-slate-100 text-slate-700 hover:bg-slate-200",
  };
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${styles[tone]}`}
    >
      {children}
    </motion.button>
  );
};
