import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Search, RefreshCw, ClipboardList, Eye } from "lucide-react";
import { barOrderService, barCounterService } from "../../services/barService";
import { useBarSocket } from "../../utils/useBarSocket";
import OrderPanel from "./utilities/OrderPanel";
import {
  PageHeader,
  StatusPill,
  EmptyState,
  money,
  secondaryButton,
  inputClass,
} from "./utilities/ui";

const STATUS_FILTERS = [
  { key: "", label: "All" },
  { key: "active", label: "Active" },
  { key: "NEW", label: "New" },
  { key: "PREPARING", label: "Preparing" },
  { key: "READY", label: "Ready" },
  { key: "SERVED", label: "Served" },
  { key: "PAID", label: "Paid" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default function Orders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [counters, setCounters] = useState([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [counterId, setCounterId] = useState(searchParams.get("counterId") || "");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setRefreshing(true);
      try {
        const params = { limit: 50, search, counterId };
        if (status === "active") params.active = "true";
        else if (status) params.status = status;
        const data = await barOrderService.list(params);
        setOrders(data.orders || []);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load orders");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [status, search, counterId],
  );

  useEffect(() => {
    barCounterService
      .list()
      .then((data) => setCounters(data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  useBarSocket((event, payload) => {
    if (event === "socket:connected" || event.startsWith("bar:order")) {
      load(true);
      if (
        selectedOrder &&
        payload?.orderId &&
        payload.orderId === selectedOrder
      ) {
        // panel refreshes itself on open; this just keeps the list fresh
      }
    }
  });

  useEffect(() => {
    const interval = setInterval(() => load(true), 20000);
    return () => clearInterval(interval);
  }, [load]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bar Orders"
        subtitle="Every ticket from the POS, restaurant and room service"
        actions={
          <button
            onClick={() => load(true)}
            className={secondaryButton}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-56">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Search order number or customer..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <select
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
          value={counterId}
          onChange={(event) => {
            setCounterId(event.target.value);
            if (event.target.value) {
              setSearchParams({ counterId: event.target.value });
            } else {
              setSearchParams({});
            }
          }}
        >
          <option value="">All counters</option>
          {counters.map((counter) => (
            <option key={counter._id} value={counter._id}>
              {counter.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.key || "all"}
            onClick={() => setStatus(filter.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              status === filter.key
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-8 text-slate-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<ClipboardList size={26} />}
            title="No orders match this view"
            description="Create a drink order from the Bar POS or clear the filters."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {orders.map((order, index) => {
            const drinks = order.items.reduce(
              (sum, item) =>
                item.preparationStatus === "CANCELLED" ? sum : sum + item.quantity,
              0,
            );
            return (
              <motion.button
                key={order._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                whileHover={{ y: -2 }}
                onClick={() => setSelectedOrder(order._id)}
                className="text-left bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-amber-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {order.barOrderNumber}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(order.createdAt).toLocaleString()} ·{" "}
                      {order.counterId?.name || "Counter"}
                    </p>
                  </div>
                  <StatusPill status={order.orderStatus} />
                </div>

                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-slate-600">
                    {drinks} drink{drinks === 1 ? "" : "s"}
                  </span>
                  <span className="font-semibold">{money(order.totalAmount)}</span>
                </div>

                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    {order.customerName || "Walk-in"} ·{" "}
                    {order.orderType.replaceAll("_", " ")}
                  </span>
                  <StatusPill status={order.paymentStatus} />
                </div>

                {order.sourceType === "RESTAURANT" && (
                  <p className="mt-2 text-[11px] text-violet-600">
                    Restaurant order {order.sourceOrderNumber || "linked"}
                  </p>
                )}

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex gap-1">
                    {order.items.slice(0, 4).map((item) => (
                      <StatusPill key={item._id} status={item.preparationStatus} />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-amber-600 inline-flex items-center gap-1">
                    <Eye size={12} /> Open
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {selectedOrder && (
        <OrderPanel
          orderId={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onChanged={() => load(true)}
        />
      )}
    </div>
  );
}
