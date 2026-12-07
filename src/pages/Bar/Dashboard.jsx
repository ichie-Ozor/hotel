import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Banknote,
  ClipboardList,
  Martini,
  GlassWater,
  Wine,
  AlertTriangle,
  CalendarClock,
  Trash2,
  Sparkles,
  Gift,
  Ban,
  RefreshCw,
  Plus,
} from "lucide-react";
import { barDashboardService } from "../../services/barService";
import { useBarSocket } from "../../utils/useBarSocket";
import {
  PageHeader,
  StatCard,
  StatusPill,
  EmptyState,
  money,
  primaryButton,
  secondaryButton,
} from "./utilities/ui";
import { jsxs } from "react/jsx-runtime";

const FILTERS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "custom", label: "Custom" },
];

const todayInput = () => new Date().toISOString().slice(0, 10);

const Bar = ({ value, max, tone = "bg-amber-500" }) => (
  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${max > 0 ? Math.max(4, (value / max) * 100) : 0}%` }}
      transition={{ duration: 0.5 }}
      className={`h-full rounded-full ${tone}`}
    />
  </div>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const userDetail = JSON.parse(localStorage.getItem("hotel_user"));
  console.log(userDetail.role, "role");
  const isAdmin = userDetail.role.toLowerCase() === "admin";
  const [filter, setFilter] = useState("today");
  const [startDate, setStartDate] = useState(todayInput());
  const [endDate, setEndDate] = useState(todayInput());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setRefreshing(true);
      try {
        const params =
          filter === "custom" ? { filter, startDate, endDate } : { filter };
        setData(await barDashboardService.getDashboard(params));
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to load dashboard",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filter, startDate, endDate],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Socket events trigger a refresh; polling keeps the screen current offline.
  useBarSocket((event) => {
    if (event === "socket:connected" || event.startsWith("bar:")) load(true);
  });

  useEffect(() => {
    const interval = setInterval(() => load(true), 30000);
    return () => clearInterval(interval);
  }, [load]);

  const maxCategory = useMemo(
    () =>
      Math.max(0, ...(data?.salesByCategory || []).map((row) => row.revenue)),
    [data],
  );

  if (loading && !data)
    return <div className="p-8 text-slate-500">Loading bar dashboard...</div>;
  if (!data)
    return (
      <div className="p-8 text-rose-600">
        Dashboard data could not be loaded.
      </div>
    );

  const { salesSummary, preparation, menu } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bar Dashboard"
        subtitle="Live beverage sales, preparation queue and stock health"
        actions={
          <>
            {isAdmin && (
              <span
                onClick={() => navigate("/admin/users")}
                className="cursor-pointer border border-slate-300 rounded-xl px-3 py-2 font-bold text-sm bg-white"
              >
                Back to Admin
              </span>
            )}
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
            >
              {FILTERS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
            {filter === "custom" && (
              <>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                />
              </>
            )}
            <button
              onClick={() => load(true)}
              className={secondaryButton}
              disabled={refreshing}
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
            <Link to="/bar/pos" className={primaryButton}>
              <Plus size={16} /> New order
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        <StatCard
          label="Bar sales"
          value={money(salesSummary.totalSales)}
          hint={`${salesSummary.totalOrders} paid orders`}
          icon={<Banknote size={18} />}
          tone="amber"
        />
        <StatCard
          label="Open orders"
          value={data.openOrders}
          hint={`${preparation.awaiting} drinks waiting`}
          icon={<ClipboardList size={18} />}
          tone="sky"
        />
        <StatCard
          label="Preparing"
          value={preparation.preparing}
          hint={`${preparation.ready} ready to serve`}
          icon={<Martini size={18} />}
          tone="violet"
        />
        <StatCard
          label="Served drinks"
          value={preparation.served}
          hint="This period"
          icon={<GlassWater size={18} />}
          tone="emerald"
        />
        <StatCard
          label="Available drinks"
          value={`${menu.available}/${menu.total}`}
          hint="On the bar menu"
          icon={<Wine size={18} />}
          tone="slate"
        />
        <StatCard
          label="Low stock"
          value={data.lowStock.length}
          hint="Below minimum"
          icon={<AlertTriangle size={18} />}
          tone="rose"
        />
        <StatCard
          label="Out of stock"
          value={data.outOfStock.length}
          hint="Cannot be served"
          icon={<Ban size={18} />}
          tone="rose"
        />
        <StatCard
          label="Expiring soon"
          value={data.expiring.length}
          hint="Within 30 days"
          icon={<CalendarClock size={18} />}
          tone="amber"
        />
        <StatCard
          label="Wastage"
          value={money(data.wastage.cost)}
          hint={`${data.wastage.records} approved records`}
          icon={<Trash2 size={18} />}
          tone="rose"
        />
        <StatCard
          label="Happy hour"
          value={money(data.happyHour.discount)}
          hint={`${data.happyHour.drinks} discounted drinks`}
          icon={<Sparkles size={18} />}
          tone="violet"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Preparation queue</h3>
            <Link
              to="/bar/orders"
              className="text-xs font-medium text-amber-600"
            >
              Open orders
            </Link>
          </div>
          <div className="space-y-3">
            {[
              ["Awaiting acceptance", preparation.awaiting, "bg-sky-500"],
              ["Being prepared", preparation.preparing, "bg-amber-500"],
              ["Ready to serve", preparation.ready, "bg-emerald-500"],
              ["Served", preparation.served, "bg-teal-500"],
            ].map(([label, value, tone]) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-600">{label}</span>
                  <span className="font-semibold text-slate-800">{value}</span>
                </div>
                <Bar
                  value={value}
                  max={Math.max(1, ...Object.values(preparation))}
                  tone={tone}
                />
              </div>
            ))}
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xs text-slate-500">Complimentary</p>
              <p className="font-bold text-slate-800">
                {data.complimentary.drinks}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Cancelled</p>
              <p className="font-bold text-slate-800">{data.cancelledOrders}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Counters</p>
              <p className="font-bold text-slate-800">{data.counters}</p>
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
        >
          <h3 className="font-semibold text-slate-800 mb-4">
            Top-selling drinks
          </h3>
          {data.topItems.length === 0 ? (
            <EmptyState
              title="No drink sales yet"
              description="Sales appear here as soon as orders are paid or served."
              icon={<Martini size={24} />}
            />
          ) : (
            <div className="space-y-3">
              {data.topItems.map((item, index) => (
                <div key={item._id} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {item.name}
                    </p>
                    <Bar
                      value={item.quantitySold}
                      max={data.topItems[0].quantitySold}
                    />
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{item.quantitySold}</p>
                    <p className="text-[11px] text-slate-500">
                      {money(item.revenue)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
        >
          <h3 className="font-semibold text-slate-800 mb-4">
            Sales by category
          </h3>
          {data.salesByCategory.length === 0 ? (
            <EmptyState
              title="No category sales"
              description="Categorised drink sales will appear here."
              icon={<Wine size={24} />}
            />
          ) : (
            <div className="space-y-3">
              {data.salesByCategory.map((row) => (
                <div key={row._id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">{row._id}</span>
                    <span className="font-semibold">{money(row.revenue)}</span>
                  </div>
                  <Bar value={row.revenue} max={maxCategory} />
                </div>
              ))}
            </div>
          )}
        </motion.section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">
            Sales by bartender
          </h3>
          {data.salesByBartender.length === 0 ? (
            <p className="text-sm text-slate-500">
              No bartender sales in this period.
            </p>
          ) : (
            <div className="space-y-2">
              {data.salesByBartender.map((row) => (
                <div
                  key={row.bartenderId || row.name}
                  className="flex items-center justify-between text-sm py-2 border-b border-slate-50 last:border-0"
                >
                  <div className="flex items-center gap-2">
                    <Gift size={15} className="text-amber-500" />
                    <span className="text-slate-700">{row.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{money(row.sales)}</p>
                    <p className="text-[11px] text-slate-500">
                      {row.orders} orders
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">
            Payment breakdown
          </h3>
          {data.paymentBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500">No payments collected yet.</p>
          ) : (
            <div className="space-y-2">
              {data.paymentBreakdown.map((row) => (
                <div
                  key={row._id}
                  className="flex items-center justify-between text-sm py-2 border-b border-slate-50 last:border-0"
                >
                  <StatusPill status={row._id} />
                  <div className="text-right">
                    <p className="font-semibold">{money(row.amount)}</p>
                    <p className="text-[11px] text-slate-500">
                      {row.count} payments
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Stock alerts</h3>
            <Link
              to="/bar/stock"
              className="text-xs font-medium text-amber-600"
            >
              Manage stock
            </Link>
          </div>
          {data.lowStock.length + data.outOfStock.length === 0 ? (
            <p className="text-sm text-slate-500">
              Every tracked beverage is above its minimum level.
            </p>
          ) : (
            <div className="space-y-2">
              {[...data.outOfStock, ...data.lowStock].slice(0, 7).map((row) => (
                <div
                  key={row.ingredientId}
                  className="flex items-center justify-between text-sm py-2 border-b border-slate-50 last:border-0"
                >
                  <div>
                    <p className="text-slate-800 font-medium">{row.name}</p>
                    <p className="text-[11px] text-slate-500">
                      Minimum {row.minimumStock} {row.unit}
                    </p>
                  </div>
                  <span
                    className={`font-semibold ${
                      row.isOutOfStock ? "text-rose-600" : "text-amber-600"
                    }`}
                  >
                    {row.currentQuantity} {row.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
