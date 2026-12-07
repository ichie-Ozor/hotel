import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionTitle,
  Spinner,
  StatCard,
  Tabs,
  dateTime,
  money,
  qty,
  shortDate,
  titleCase,
  StatusBadge,
} from "./ui";

const RANGES = [
  { id: "TODAY", label: "Today" },
  { id: "WEEK", label: "7 days" },
  { id: "MONTH", label: "This month" },
];

export default function InventoryDashboard() {
  const { hasPermission } = useAuth();
  const [range, setRange] = useState("WEEK");
  const [stores, setStores] = useState([]);
  const [storeId, setStoreId] = useState("");
  const [data, setData] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [dashboard, alertData] = await Promise.all([
        inventoryService.getDashboard({ range, storeId: storeId || undefined }),
        inventoryService.getAlerts({ storeId: storeId || undefined }).catch(() => null),
      ]);
      setData(dashboard);
      setAlerts(alertData);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load inventory dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    inventoryService
      .getStores()
      .then((rows) => setStores(Array.isArray(rows) ? rows : []))
      .catch(() => setStores([]));
  }, []);

  useEffect(() => {
    load();
  }, [range, storeId]);

  if (loading && !data) return <Spinner label="Loading inventory dashboard" />;
  if (!data) {
    return (
      <div className="p-6">
        <Card>
          <EmptyState icon="📦" title="Dashboard unavailable" message="Refresh the page to try again." />
        </Card>
      </div>
    );
  }

  const { metrics, valuationByCategory, departmentConsumption, recentMovements, recentPurchases, topConsumed } = data;
  const maxValuation = Math.max(1, ...valuationByCategory.map((row) => row.value));

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Inventory Dashboard"
        subtitle={`Valuation, stock health and departmental consumption · ${titleCase(data.range.label)}`}
        icon="📦"
        actions={
          <>
            <select
              value={storeId}
              onChange={(event) => setStoreId(event.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="">All locations</option>
              {stores.map((store) => (
                <option key={store._id} value={store._id}>
                  {store.name}
                </option>
              ))}
            </select>
            <Tabs tabs={RANGES} active={range} onChange={setRange} />
            <Button variant="secondary" onClick={load}>
              Refresh
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard label="Inventory value" value={money(metrics.totalValue)} icon="💰" tone="emerald" index={0} hint={`${metrics.totalItems} active items`} />
        <StatCard label="Quantity on hand" value={qty(metrics.totalQuantity)} icon="📦" tone="blue" index={1} hint={`${metrics.activeStores} locations`} />
        <StatCard label="Below reorder" value={metrics.belowReorder} icon="⚠️" tone="amber" index={2} hint={`${metrics.outOfStock} out of stock`} />
        <StatCard label="Expiring soon" value={metrics.expiringItems} icon="⏳" tone="orange" index={3} hint={`${metrics.expiredItems} already expired`} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard label="Purchase orders pending" value={metrics.pendingPurchaseOrders} icon="🛒" tone="violet" index={0} />
        <StatCard label="Stock requests pending" value={metrics.pendingStockRequests} icon="📋" tone="amber" index={1} />
        <StatCard label="Transfers in progress" value={metrics.pendingTransfers} icon="🔁" tone="blue" index={2} />
        <StatCard label="Active batches" value={metrics.activeBatches} icon="🏷️" tone="slate" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card className="p-4 lg:col-span-2">
          <SectionTitle>Inventory valuation by category</SectionTitle>
          {valuationByCategory.length === 0 ? (
            <EmptyState icon="📊" title="No stock yet" message="Receive goods or add opening stock to see valuation." />
          ) : (
            <div className="space-y-3">
              {valuationByCategory.map((row, index) => (
                <div key={row.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-600">{row.name}</span>
                    <span className="text-slate-500">
                      {money(row.value)} · {qty(row.quantity)}
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(2, (row.value / maxValuation) * 100)}%` }}
                      transition={{ delay: index * 0.05, duration: 0.5 }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <SectionTitle action={<Link to="/inventory/expiring" className="text-xs text-emerald-600 font-medium">View all</Link>}>
            Expiry alerts
          </SectionTitle>
          {!alerts?.expiring?.length ? (
            <EmptyState icon="✅" title="Nothing expiring" message={`No batch expires in the next ${alerts?.alertDays || 30} days.`} />
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {alerts.expiring.slice(0, 6).map((batch) => (
                <div key={batch._id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-slate-700">{batch.itemId?.name}</p>
                    <p className="text-slate-400">{batch.storeId?.name} · {batch.batchNumber}</p>
                  </div>
                  <Badge tone="amber">{shortDate(batch.expiryDate)}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card className="p-4">
          <SectionTitle>Consumption by department (period)</SectionTitle>
          {departmentConsumption.length === 0 ? (
            <EmptyState icon="🏨" title="No consumption recorded" message="Issue stock to a department to see usage here." />
          ) : (
            <div className="space-y-2">
              {departmentConsumption.map((row) => (
                <div key={row.department} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">{titleCase(row.department)}</span>
                  <span className="font-medium text-slate-800">{money(row.value)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <SectionTitle>Top consumed items</SectionTitle>
          {topConsumed.length === 0 ? (
            <EmptyState icon="📈" title="No consumption yet" message="Usage appears once stock is issued or consumed." />
          ) : (
            <div className="space-y-2">
              {topConsumed.map((row) => (
                <div key={row.itemId} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="text-slate-700">{row.name}</p>
                    <p className="text-[11px] text-slate-400">{row.itemCode}</p>
                  </div>
                  <span className="font-medium">{qty(row.quantity, row.unit)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <SectionTitle action={<Link to="/inventory/audit" className="text-xs text-emerald-600 font-medium">Audit trail</Link>}>
            Recent stock movements
          </SectionTitle>
          {recentMovements.length === 0 ? (
            <EmptyState icon="🧾" title="No movements yet" />
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {recentMovements.map((movement) => (
                <div key={movement._id} className="flex items-start justify-between text-xs border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-slate-700">{movement.itemId?.name}</p>
                    <p className="text-slate-400">
                      {titleCase(movement.type)} · {movement.storeId?.name} · {dateTime(movement.createdAt)}
                    </p>
                  </div>
                  <span className={movement.quantity < 0 ? "text-rose-600 font-semibold" : "text-emerald-600 font-semibold"}>
                    {movement.quantity > 0 ? "+" : ""}
                    {qty(movement.quantity, movement.unit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <SectionTitle action={<Link to="/inventory/purchase-orders" className="text-xs text-emerald-600 font-medium">Orders</Link>}>
            Recent purchases
          </SectionTitle>
          {recentPurchases.length === 0 ? (
            <EmptyState icon="🧾" title="No purchase orders yet" />
          ) : (
            <div className="space-y-2">
              {recentPurchases.map((order) => (
                <div key={order._id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-slate-700">{order.poNumber}</p>
                    <p className="text-slate-400">{order.supplierId?.name} · {shortDate(order.purchaseDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{money(order.totalAmount)}</p>
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {hasPermission("inventory.reports.view") && (
        <div className="mt-4 flex justify-end">
          <Link to="/inventory/reports">
            <Button variant="secondary">Open inventory reports</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
