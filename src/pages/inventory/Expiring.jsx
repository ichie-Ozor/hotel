import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  PageHeader,
  Spinner,
  StatCard,
  StatusBadge,
  Tabs,
  inputClass,
  money,
  qty,
  shortDate,
} from "./ui";

export default function InventoryExpiring() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState("expiring");
  const [days, setDays] = useState(30);
  const [alerts, setAlerts] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [alertData, batchRows] = await Promise.all([
        inventoryService.getBatchAlerts({ days }),
        inventoryService.getBatches({ status: "ACTIVE" }),
      ]);
      setAlerts(alertData);
      setBatches(Array.isArray(batchRows) ? batchRows : []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load expiry data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [days]);

  const quarantine = async (batch, status) => {
    if (!window.confirm(`${status === "QUARANTINED" ? "Quarantine" : "Release"} batch ${batch.batchNumber}?`)) return;
    try {
      await inventoryService.quarantineBatch(batch._id, status);
      toast.success("Batch status updated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update batch");
    }
  };

  if (loading && !alerts) return <Spinner label="Loading batches" />;

  const rows = tab === "expiring" ? alerts?.expiring || [] : tab === "expired" ? alerts?.expired || [] : batches;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Expiring & Expired Stock"
        subtitle="Quarantined or expired batches are never issued as usable stock."
        icon="⏳"
        actions={
          <>
            <input type="number" min="1" className={`${inputClass} w-24`} value={days} onChange={(event) => setDays(event.target.value)} />
            <span className="text-xs text-slate-500">days alert window</span>
            <Tabs
              tabs={[
                { id: "expiring", label: "Expiring" },
                { id: "expired", label: "Expired" },
                { id: "active", label: "All active batches" },
              ]}
              active={tab}
              onChange={setTab}
            />
            <Button variant="secondary" onClick={load}>Refresh</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard label={`Expiring in ${alerts?.alertDays || days} days`} value={alerts?.expiring?.length || 0} icon="⏳" tone="amber" index={0} />
        <StatCard label="Expired batches" value={alerts?.expired?.length || 0} icon="🚫" tone="rose" index={1} />
        <StatCard label="Active batches" value={batches.length} icon="🏷️" tone="blue" index={2} />
        <StatCard
          label="At-risk value"
          value={money((alerts?.expiring || []).reduce((sum, batch) => sum + Number(batch.quantityRemaining) * Number(batch.unitCost || 0), 0))}
          icon="💰"
          tone="orange"
          index={3}
        />
      </div>

      <Card>
        {rows.length === 0 ? (
          <EmptyState icon="✅" title="Nothing here" message="No batches match this view." />
        ) : (
          <DataTable
            columns={[
              { key: "batch", label: "Batch", render: (row) => <div><p className="font-semibold">{row.batchNumber}</p><p className="text-[11px] text-slate-400">{row.itemId?.name} · {row.itemId?.itemCode}</p></div> },
              { key: "store", label: "Store", render: (row) => row.storeId?.name },
              { key: "received", label: "Received", align: "right", render: (row) => qty(row.quantityReceived, row.unit) },
              { key: "remaining", label: "Remaining", align: "right", render: (row) => qty(row.quantityRemaining, row.unit) },
              { key: "expiry", label: "Expiry", render: (row) => (row.expiryDate ? <span className={new Date(row.expiryDate) < new Date() ? "text-rose-600 font-semibold" : ""}>{shortDate(row.expiryDate)}</span> : "—") },
              { key: "value", label: "Value", align: "right", render: (row) => money(Number(row.quantityRemaining) * Number(row.unitCost || 0)) },
              { key: "status", label: "Status", align: "center", render: (row) => <StatusBadge status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) =>
                  hasPermission("inventory.stock.adjust") && (
                    <div className="flex justify-end gap-2">
                      {row.status === "ACTIVE" ? (
                        <button type="button" onClick={() => quarantine(row, "QUARANTINED")} className="text-xs text-amber-600 hover:underline">Quarantine</button>
                      ) : (
                        <button type="button" onClick={() => quarantine(row, "ACTIVE")} className="text-xs text-emerald-600 hover:underline">Release</button>
                      )}
                    </div>
                  ),
              },
            ]}
            rows={rows}
            rowKey={(row) => row._id}
          />
        )}
      </Card>

      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Badge tone="blue">FEFO</Badge>
        Issues consume the earliest-expiring usable batch first. Expired batches stay visible but are excluded from issue.
      </div>
    </div>
  );
}
