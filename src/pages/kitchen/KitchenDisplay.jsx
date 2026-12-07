import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import {
  HiOutlineArrowsExpand,
  HiOutlineBell,
  HiOutlineRefresh,
} from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import { useKitchenSocket } from "../../utils/useKitchenSocket";
import KitchenOrderCard from "./KitchenOrderCard";
import { Badge, Button, Spinner, inputClass } from "./ui";

const COLUMNS = [
  { id: "NEW", label: "New", accent: "border-t-amber-400" },
  { id: "ACCEPTED", label: "Accepted", accent: "border-t-blue-400" },
  { id: "PREPARING", label: "Preparing", accent: "border-t-violet-500" },
  { id: "PAUSED", label: "Paused", accent: "border-t-orange-400" },
  { id: "READY", label: "Ready", accent: "border-t-emerald-500" },
];

const beep = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1320, context.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.36);
  } catch (error) {
    // Sound is best-effort only.
  }
};

export default function KitchenDisplay() {
  const [orders, setOrders] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ stationId: "", priority: "", sourceType: "" });
  const [soundOn, setSoundOn] = useState(true);
  const [clock, setClock] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const knownIds = useRef(new Set());
  const refreshTimer = useRef(null);

  const load = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setRefreshing(true);
      try {
        const params = {};
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params[key] = value;
        });
        const data = await kitchenService.getKdsOrders(params);
        const list = Array.isArray(data) ? data : data?.orders || [];
        const ids = new Set(list.map((order) => String(order._id)));
        const hasNew = list.some(
          (order) => order.status === "NEW" && !knownIds.current.has(String(order._id)),
        );
        if (hasNew && soundOn && knownIds.current.size > 0) beep();
        knownIds.current = ids;
        setOrders(list);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load KDS orders");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, soundOn],
  );

  useEffect(() => {
    load(true);
  }, [load]);

  useEffect(() => {
    kitchenService
      .getStations()
      .then((data) => setStations(data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const poll = setInterval(() => load(), 20000);
    const clockTimer = setInterval(() => setClock(new Date()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(clockTimer);
    };
  }, [load]);

  const { connected } = useKitchenSocket(() => {
    // Batch bursts of events into a single refresh.
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => load(), 350);
  });

  const handleAction = async (order, verb, reason) => {
    try {
      const call = {
        accept: () => kitchenService.acceptOrder(order._id),
        reject: () => kitchenService.rejectOrder(order._id, reason),
        start: () => kitchenService.startOrder(order._id),
        pause: () => kitchenService.pauseOrder(order._id),
        resume: () => kitchenService.resumeOrder(order._id),
        ready: () => kitchenService.readyOrder(order._id),
        complete: () => kitchenService.completeOrder(order._id),
        cancel: () => kitchenService.cancelOrder(order._id, reason),
      }[verb];
      if (!call) return;
      await call();
      toast.success(`${order.kitchenOrderNumber} · ${verb}`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${verb} order`);
    }
  };

  const handleItemAction = async (order, item, status) => {
    try {
      await kitchenService.updateItemStatus(order._id, item._id, status);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update item");
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const filtered = orders.filter(
    (order) =>
      (!filters.priority || order.priority === filters.priority) &&
      (!filters.sourceType || order.sourceType === filters.sourceType),
  );

  if (loading) return <Spinner label="Loading kitchen display" />;

  return (
    <div className="h-full flex flex-col p-4 bg-slate-100">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-slate-800">Kitchen Display</h1>
          <Badge tone={connected ? "emerald" : "amber"}>
            <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
            {connected ? "Live" : "Polling"}
          </Badge>
          <span className="hidden sm:inline text-2xl font-mono font-bold text-slate-600">
            {clock.toLocaleTimeString()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className={`${inputClass} w-auto`}
            value={filters.stationId}
            onChange={(event) => setFilters({ ...filters, stationId: event.target.value })}
          >
            <option value="">All stations</option>
            {stations.map((station) => (
              <option key={station._id} value={station._id}>
                {station.name}
              </option>
            ))}
          </select>
          <select
            className={`${inputClass} w-auto`}
            value={filters.priority}
            onChange={(event) => setFilters({ ...filters, priority: event.target.value })}
          >
            <option value="">All priorities</option>
            {["URGENT", "HIGH", "NORMAL", "LOW"].map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <select
            className={`${inputClass} w-auto`}
            value={filters.sourceType}
            onChange={(event) => setFilters({ ...filters, sourceType: event.target.value })}
          >
            <option value="">All sources</option>
            {["RESTAURANT", "ROOM_SERVICE", "BANQUET", "TAKEAWAY", "STAFF_MEAL", "OTHER"].map(
              (source) => (
                <option key={source} value={source}>
                  {source.replace(/_/g, " ")}
                </option>
              ),
            )}
          </select>
          <button
            type="button"
            onClick={() => setSoundOn((value) => !value)}
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            title={soundOn ? "Mute new-order sound" : "Enable new-order sound"}
          >
            <HiOutlineBell className={`w-4 h-4 ${soundOn ? "text-primary-600" : "opacity-40"}`} />
          </button>
          <Button variant="secondary" onClick={() => load(true)}>
            <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="secondary" onClick={toggleFullscreen}>
            <HiOutlineArrowsExpand className="w-4 h-4" />
            Full screen
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3 flex-1 min-h-0">
        {COLUMNS.map((column) => {
          const columnOrders = filtered.filter((order) => order.status === column.id);
          return (
            <div
              key={column.id}
              className={`bg-white/70 backdrop-blur rounded-xl border-t-4 ${column.accent} border border-slate-200 flex flex-col min-h-0`}
            >
              <div className="px-3 py-2 flex items-center justify-between border-b border-slate-100">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  {column.label}
                </h2>
                <span className="text-[11px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                  {columnOrders.length}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[120px]">
                <AnimatePresence initial={false}>
                  {columnOrders.map((order) => (
                    <KitchenOrderCard
                      key={order._id}
                      order={order}
                      stations={stations}
                      onAction={handleAction}
                      onItemAction={handleItemAction}
                      compact
                    />
                  ))}
                </AnimatePresence>
                {columnOrders.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center text-slate-400 italic text-xs py-8"
                  >
                    No {column.label.toLowerCase()} orders
                  </motion.div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
