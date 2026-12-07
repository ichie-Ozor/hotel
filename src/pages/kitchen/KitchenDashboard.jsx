import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  HiOutlineClock,
  HiOutlineExclamationCircle,
  HiOutlineFire,
  HiOutlineRefresh,
  HiOutlineSparkles,
  HiOutlineTrendingUp,
} from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import { useKitchenSocket } from "../../utils/useKitchenSocket";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  MiniBar,
  PageHeader,
  SectionTitle,
  Spinner,
  StatCard,
  StatusBadge,
  formatMinutes,
  inputClass,
} from "./ui";

const RANGES = [
  { id: "TODAY", label: "Today" },
  { id: "YESTERDAY", label: "Yesterday" },
  { id: "WEEK", label: "This week" },
  { id: "MONTH", label: "This month" },
];

export default function KitchenDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState({ range: "TODAY", startDate: "", endDate: "" });
  const refreshTimer = useRef(null);

  const load = useCallback(async () => {
    try {
      const params = { range: query.range };
      if (query.range === "CUSTOM") {
        params.startDate = query.startDate;
        params.endDate = query.endDate;
      }
      const result = await kitchenService.getDashboard(params);
      setData(result);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const poll = setInterval(load, 30000);
    return () => clearInterval(poll);
  }, [load]);

  const { connected } = useKitchenSocket(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(load, 500);
  });

  if (loading) return <Spinner label="Loading kitchen dashboard" />;
  if (!data) return <EmptyState title="No dashboard data" />;

  const counts = data.counts || {};
  const totalStations = Math.max(...(data.workload || []).map((s) => s.activeOrders), 1);
  const maxSource = Math.max(...(data.bySource || []).map((s) => s.count), 1);

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Kitchen Dashboard"
        subtitle="Live production overview across every station"
        icon="📊"
        actions={
          <>
            <Badge tone={connected ? "emerald" : "amber"}>
              <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
              {connected ? "Live" : "Polling"}
            </Badge>
            <select
              className={`${inputClass} w-auto`}
              value={query.range}
              onChange={(event) => setQuery({ ...query, range: event.target.value })}
            >
              {RANGES.map((range) => (
                <option key={range.id} value={range.id}>
                  {range.label}
                </option>
              ))}
              <option value="CUSTOM">Custom range</option>
            </select>
            {query.range === "CUSTOM" && (
              <>
                <input
                  type="date"
                  className={`${inputClass} w-auto`}
                  value={query.startDate}
                  onChange={(event) => setQuery({ ...query, startDate: event.target.value })}
                />
                <input
                  type="date"
                  className={`${inputClass} w-auto`}
                  value={query.endDate}
                  onChange={(event) => setQuery({ ...query, endDate: event.target.value })}
                />
              </>
            )}
            <Button variant="secondary" onClick={load}>
              <HiOutlineRefresh className="w-4 h-4" /> Refresh
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-4 gap-3 mb-4">
        <StatCard label="Active orders" value={data.activeOrders} icon="🔥" tone="blue" index={0} />
        <StatCard label="New" value={counts.NEW} icon="🆕" tone="amber" index={1} hint={`${counts.ACCEPTED || 0} accepted`} />
        <StatCard label="Preparing" value={counts.PREPARING} icon="👨‍🍳" tone="violet" index={2} hint={`${counts.PAUSED || 0} paused`} />
        <StatCard label="Ready" value={counts.READY} icon="✅" tone="emerald" index={3} hint={`${counts.COMPLETED || 0} completed`} />
        <StatCard label="Delayed" value={data.delayedOrders} icon="⏰" tone="rose" index={4} hint="Past prep budget" />
        <StatCard label="Avg prep time" value={formatMinutes(data.avgPreparationMinutes)} icon="⚡" tone="blue" index={5} />
        <StatCard label="Avg wait time" value={formatMinutes(data.avgWaitingMinutes)} icon="🕒" tone="slate" index={6} />
        <StatCard label="Low stock" value={data.lowStockCount} icon="⚠️" tone="orange" index={7} hint={`${data.expiringCount} expiring soon`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card className="p-4 xl:col-span-2">
          <SectionTitle
            action={
              <Link to="/kitchen/kds" className="text-xs font-semibold text-primary-600 hover:underline">
                Open KDS →
              </Link>
            }
          >
            Station workload
          </SectionTitle>
          <div className="space-y-3">
            {(data.workload || []).slice(0, 8).map((station, index) => (
              <motion.div
                key={station.stationId}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{station.name}</span>
                  <span className="text-slate-500">
                    {station.activeOrders} active · {station.preparing} preparing
                  </span>
                </div>
                <MiniBar
                  value={station.activeOrders}
                  max={totalStations}
                  tone={station.activeOrders > 4 ? "bg-rose-500" : "bg-primary-500"}
                />
              </motion.div>
            ))}
            {(data.workload || []).length === 0 && (
              <EmptyState icon="🔥" title="No stations configured" />
            )}
          </div>
        </Card>

        <Card className="p-4">
          <SectionTitle>Orders by source</SectionTitle>
          <div className="space-y-3">
            {(data.bySource || []).map((source) => (
              <div key={source.source}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">
                    {(source.source || "OTHER").replace(/_/g, " ")}
                  </span>
                  <span className="text-slate-500">{source.count}</span>
                </div>
                <MiniBar value={source.count} max={maxSource} tone="bg-violet-500" />
              </div>
            ))}
            {(data.bySource || []).length === 0 && (
              <EmptyState icon="📦" title="No orders in this range" />
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card className="p-4">
          <SectionTitle>
            <span className="flex items-center gap-1">
              <HiOutlineExclamationCircle className="w-4 h-4 text-amber-500" /> Low stock
            </span>
          </SectionTitle>
          <div className="space-y-2">
            {(data.lowStock || []).map((item) => (
              <div key={item._id} className="flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-slate-700">{item.name}</p>
                  <p className="text-slate-400">Min {item.minimumStock} {item.unit}</p>
                </div>
                <Badge tone={item.currentQuantity <= 0 ? "rose" : "amber"}>
                  {item.currentQuantity} {item.unit}
                </Badge>
              </div>
            ))}
            {!data.lowStock?.length && <EmptyState icon="🥕" title="All stocked up" />}
          </div>
          <Link to="/kitchen/ingredients" className="block text-xs font-semibold text-primary-600 mt-3 hover:underline">
            Manage inventory →
          </Link>
        </Card>

        <Card className="p-4">
          <SectionTitle>
            <span className="flex items-center gap-1">
              <HiOutlineSparkles className="w-4 h-4 text-emerald-500" /> Production today
            </span>
          </SectionTitle>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-[11px] uppercase text-slate-500">Planned</p>
              <p className="text-xl font-bold text-slate-800">{data.productionToday?.planned || 0}</p>
            </div>
            <div className="bg-emerald-50 rounded-lg p-3">
              <p className="text-[11px] uppercase text-emerald-600">Produced</p>
              <p className="text-xl font-bold text-emerald-700">{data.productionToday?.actual || 0}</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">{data.productionToday?.batches || 0} batches</span>
            <Badge tone="rose">{data.productionToday?.wasted || 0} wasted</Badge>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="text-[11px] uppercase text-slate-500 mb-1">Wastage today</p>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                {data.wastageToday?.count || 0} records
              </span>
              <Badge tone="rose">₦{(data.wastageToday?.cost || 0).toLocaleString()}</Badge>
            </div>
          </div>
          <Link to="/kitchen/production" className="block text-xs font-semibold text-primary-600 mt-3 hover:underline">
            Plan production →
          </Link>
        </Card>

        <Card className="p-4">
          <SectionTitle>
            <span className="flex items-center gap-1">
              <HiOutlineTrendingUp className="w-4 h-4 text-primary-500" /> Chef performance
            </span>
          </SectionTitle>
          <div className="space-y-2">
            {(data.staffPerformance || []).map((chef) => (
              <div key={chef.userId} className="flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-slate-700">{chef.name}</p>
                  <p className="text-slate-400">{chef.orders} assigned</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-600">{chef.completed} done</p>
                  <p className="text-slate-400">
                    <HiOutlineClock className="inline w-3 h-3" /> {formatMinutes(chef.avgPreparationMinutes)}
                  </p>
                </div>
              </div>
            ))}
            {!data.staffPerformance?.length && <EmptyState icon="👨‍🍳" title="No chef activity yet" />}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <SectionTitle>
            <span className="flex items-center gap-1">
              <HiOutlineFire className="w-4 h-4 text-rose-500" /> Recent orders
            </span>
          </SectionTitle>
          <div className="divide-y divide-slate-100">
            {(data.recentOrders || []).map((order) => (
              <div key={order._id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    {order.kitchenOrderNumber}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {(order.sourceType || "").replace(/_/g, " ")} · {(order.items || []).length} items ·{" "}
                    {new Date(order.orderTime).toLocaleTimeString()}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>
            ))}
            {!data.recentOrders?.length && <EmptyState icon="📋" title="No orders yet" />}
          </div>
        </Card>

        <Card className="p-4">
          <SectionTitle>Live activity</SectionTitle>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {(data.activity || []).map((event) => (
              <div key={event._id} className="flex gap-2">
                <span className="mt-1 w-1.5 h-1.5 rounded-full bg-primary-500 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-700">
                    {event.eventType.replace(/_/g, " ")}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {event.orderId?.kitchenOrderNumber || "Order"} ·{" "}
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            {!data.activity?.length && <EmptyState icon="🛎️" title="No activity yet" />}
          </div>
        </Card>
      </div>
    </div>
  );
}
