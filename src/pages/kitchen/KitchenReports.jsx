import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { kitchenService } from "../../services/kitchen/kitchen";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  MiniBar,
  PageHeader,
  Spinner,
  StatCard,
  Tabs,
  formatMinutes,
  inputClass,
} from "./ui";

const TABS = [
  { id: "orders", label: "Orders" },
  { id: "stations", label: "Stations" },
  { id: "staff", label: "Chefs" },
  { id: "production", label: "Production" },
  { id: "wastage", label: "Wastage" },
  { id: "ingredients", label: "Ingredients" },
];

export default function KitchenReports({ defaultTab = "orders" }) {
  const [tab, setTab] = useState(defaultTab);
  const [range, setRange] = useState("TODAY");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { range };
      const call = {
        orders: kitchenService.getOrdersReport,
        stations: kitchenService.getStationReport,
        staff: kitchenService.getStaffReport,
        production: kitchenService.getProductionReport,
        wastage: kitchenService.getWastageReport,
        ingredients: kitchenService.getIngredientReport,
      }[tab];
      const result = await call(params);
      setData(result);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load report");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [tab, range]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Kitchen Reports"
        subtitle="Production, station, chef, wastage and food cost analytics"
        icon="📈"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={range} onChange={(event) => setRange(event.target.value)}>
              {["TODAY", "YESTERDAY", "WEEK", "MONTH"].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <Button variant="secondary" onClick={load}>Refresh</Button>
          </>
        }
      />

      <div className="mb-4">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </div>

      {loading ? (
        <Spinner label="Building report" />
      ) : !data ? (
        <Card><EmptyState icon="📈" title="No report data" /></Card>
      ) : (
        <motion.div key={`${tab}-${range}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {tab === "orders" && <OrdersReport data={data} />}
          {tab === "stations" && <TableReport rows={data} columns={STATION_COLUMNS} title="Station performance" />}
          {tab === "staff" && <TableReport rows={data} columns={STAFF_COLUMNS} title="Chef performance" />}
          {tab === "production" && <ProductionReport data={data} />}
          {tab === "wastage" && <WastageReport data={data} />}
          {tab === "ingredients" && <IngredientReport data={data} />}
        </motion.div>
      )}
    </div>
  );
}

const STATION_COLUMNS = [
  { key: "name", label: "Station" },
  { key: "totalItems", label: "Items", align: "center" },
  { key: "ready", label: "Ready", align: "center" },
  { key: "preparing", label: "Preparing", align: "center" },
  { key: "cancelled", label: "Cancelled", align: "center" },
  { key: "avgPreparationMinutes", label: "Avg prep", align: "center", format: (value) => formatMinutes(value) },
];

const STAFF_COLUMNS = [
  { key: "name", label: "Chef" },
  { key: "role", label: "Role" },
  { key: "orders", label: "Assigned", align: "center" },
  { key: "completed", label: "Completed", align: "center" },
  { key: "cancelled", label: "Cancelled", align: "center" },
  { key: "avgPreparationMinutes", label: "Avg prep", align: "center", format: (value) => formatMinutes(value) },
];

function TableReport({ rows = [], columns, title }) {
  if (!rows || rows.length === 0) {
    return <Card><EmptyState icon="📊" title={`No ${title.toLowerCase()} data in this range`} /></Card>;
  }
  return (
    <Card className="overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-bold uppercase text-slate-600">{title}</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={`px-4 py-3 ${column.align === "center" ? "text-center" : ""}`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => (
              <tr key={row._id || row.stationId || row.userId || index} className="hover:bg-slate-50">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-4 py-3 ${column.align === "center" ? "text-center" : ""} ${
                      column.key === "name" ? "font-semibold text-slate-800" : "text-slate-600"
                    }`}
                  >
                    {column.format
                      ? column.format(row[column.key])
                      : row[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function OrdersReport({ data }) {
  const summary = data.summary || {};
  const maxDay = Math.max(...(data.byDay || []).map((day) => day.total), 1);
  const maxSource = Math.max(...(data.bySource || []).map((source) => source.count), 1);

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total orders" value={summary.total} icon="📋" tone="blue" index={0} />
        <StatCard label="Completed" value={summary.completed} icon="✅" tone="emerald" index={1} hint={`${summary.completionRate || 0}% completion`} />
        <StatCard label="Avg prep" value={formatMinutes(summary.avgPreparationMinutes)} icon="⚡" tone="violet" index={2} />
        <StatCard label="Avg wait" value={formatMinutes(summary.avgWaitingMinutes)} icon="🕒" tone="slate" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Orders by day</h2>
          <div className="space-y-3">
            {(data.byDay || []).map((day) => (
              <div key={day.date}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{day.date}</span>
                  <span className="text-slate-500">{day.total} orders · {day.completed} done</span>
                </div>
                <MiniBar value={day.total} max={maxDay} />
              </div>
            ))}
            {!data.byDay?.length && <EmptyState icon="📅" title="No orders in this range" />}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Orders by source</h2>
          <div className="space-y-3">
            {(data.bySource || []).map((source) => (
              <div key={source.source}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{(source.source || "OTHER").replace(/_/g, " ")}</span>
                  <span className="text-slate-500">{source.count}</span>
                </div>
                <MiniBar value={source.count} max={maxSource} tone="bg-violet-500" />
              </div>
            ))}
            {!data.bySource?.length && <EmptyState icon="📦" title="No source data" />}
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        {(data.byStatus || []).map((row) => (
          <Badge key={row.status} tone="slate">{row.status}: {row.count}</Badge>
        ))}
      </div>
    </>
  );
}

function ProductionReport({ data }) {
  const summary = data.summary || {};
  const maxDay = Math.max(...(data.byDay || []).map((day) => Math.max(day.planned, day.actual)), 1);
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Batches" value={summary.batches} icon="📦" tone="blue" index={0} />
        <StatCard label="Planned" value={summary.planned} icon="📝" tone="violet" index={1} />
        <StatCard label="Produced" value={summary.actual} icon="✅" tone="emerald" index={2} />
        <StatCard label="Wasted" value={summary.wasted} icon="🗑️" tone="rose" index={3} />
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Planned vs actual by day</h2>
        <div className="space-y-3">
          {(data.byDay || []).map((day) => (
            <div key={day.date}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700">{day.date}</span>
                <span className="text-slate-500">planned {day.planned} · actual {day.actual}</span>
              </div>
              <div className="space-y-1">
                <MiniBar value={day.planned} max={maxDay} tone="bg-slate-300" />
                <MiniBar value={day.actual} max={maxDay} tone="bg-emerald-500" />
              </div>
            </div>
          ))}
          {!data.byDay?.length && <EmptyState icon="🍳" title="No production in this range" />}
        </div>
      </Card>

      <TableReport
        rows={data.byItem || []}
        title="Production by menu item"
        columns={[
          { key: "name", label: "Menu item" },
          { key: "planned", label: "Planned", align: "center" },
          { key: "actual", label: "Actual", align: "center" },
          { key: "wasted", label: "Wasted", align: "center" },
        ]}
      />
    </>
  );
}

function WastageReport({ data }) {
  const summary = data.summary || {};
  const maxCost = Math.max(...(data.byReason || []).map((reason) => reason.cost), 1);
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Records" value={summary.count} icon="📋" tone="blue" index={0} />
        <StatCard label="Quantity" value={summary.quantity} icon="⚖️" tone="amber" index={1} />
        <StatCard label="Cost" value={`₦${(summary.cost || 0).toLocaleString()}`} icon="💸" tone="rose" index={2} />
      </div>
      <Card className="p-4">
        <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Wastage by reason</h2>
        <div className="space-y-3">
          {(data.byReason || []).map((reason) => (
            <div key={reason.reason}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700">{reason.reason.replace(/_/g, " ")}</span>
                <span className="text-slate-500">₦{(reason.cost || 0).toLocaleString()} · {reason.count}</span>
              </div>
              <MiniBar value={reason.cost} max={maxCost} tone="bg-rose-500" />
            </div>
          ))}
          {!data.byReason?.length && <EmptyState icon="🗑️" title="No approved wastage in this range" />}
        </div>
      </Card>
    </>
  );
}

function IngredientReport({ data }) {
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Food cost" value={`₦${(data.totalFoodCost || 0).toLocaleString()}`} icon="💸" tone="rose" index={0} />
        <StatCard label="Ingredients used" value={(data.consumption || []).length} icon="🥕" tone="blue" index={1} />
        <StatCard label="Low stock" value={(data.lowStock || []).length} icon="⚠️" tone="amber" index={2} />
        <StatCard label="Expiring" value={(data.expiring || []).length} icon="⏳" tone="orange" index={3} />
      </div>

      <TableReport
        rows={data.consumption || []}
        title="Ingredient consumption"
        columns={[
          { key: "name", label: "Ingredient" },
          { key: "quantity", label: "Consumed", align: "center" },
          { key: "unit", label: "Unit", align: "center" },
          { key: "cost", label: "Cost", align: "center", format: (value) => `₦${(value || 0).toLocaleString()}` },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Low stock</h2>
          <div className="space-y-2">
            {(data.lowStock || []).map((item) => (
              <div key={item._id} className="flex justify-between text-xs">
                <span className="text-slate-700">{item.name}</span>
                <Badge tone="amber">{item.currentQuantity} / {item.minimumStock} {item.unit}</Badge>
              </div>
            ))}
            {!data.lowStock?.length && <EmptyState icon="✅" title="All ingredients above minimum" />}
          </div>
        </Card>
        <Card className="p-4">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Expiring soon</h2>
          <div className="space-y-2">
            {(data.expiring || []).map((item) => (
              <div key={item._id} className="flex justify-between text-xs">
                <span className="text-slate-700">{item.name}</span>
                <Badge tone="rose">{new Date(item.expiryDate).toLocaleDateString()}</Badge>
              </div>
            ))}
            {!data.expiring?.length && <EmptyState icon="✅" title="Nothing expiring in 7 days" />}
          </div>
        </Card>
      </div>
    </>
  );
}
