import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import {
  Badge,
  Button,
  Card,
  DataTable,
  PageHeader,
  Spinner,
  Tabs,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

export default function InventoryAuditTrail() {
  const [tab, setTab] = useState("movements");
  const [movements, setMovements] = useState([]);
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ search: "", type: "", startDate: "", endDate: "" });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const params = {};
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });
      if (tab === "movements") {
        const data = await inventoryService.getMovements({ ...params, limit: 200 });
        setMovements(data?.movements || []);
      } else {
        const data = await inventoryService.getAuditLogs({ limit: 200, entityType: filters.type || undefined });
        setLogs(data?.logs || []);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load audit trail");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [tab]);

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Inventory Audit Trail"
        subtitle="Confirmed movements are never deleted or overwritten — corrections are posted as new ledger entries."
        icon="🛡️"
        actions={<Tabs tabs={[{ id: "movements", label: "Stock ledger" }, { id: "admin", label: "Administrative audit" }]} active={tab} onChange={setTab} />}
      />

      <Card className="p-3 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <input className={inputClass} placeholder="Search reference or notes…" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
        {tab === "movements" ? (
          <select className={inputClass} value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
            <option value="">All movement types</option>
            {["PURCHASE_RECEIPT", "ISSUE_OUT", "ISSUE_IN", "TRANSFER_OUT", "TRANSFER_IN", "RETURN_OUT", "RETURN_IN", "CONSUMPTION", "WASTAGE", "ADJUSTMENT", "STOCKTAKE", "OPENING_STOCK"].map((row) => (
              <option key={row} value={row}>{titleCase(row)}</option>
            ))}
          </select>
        ) : (
          <select className={inputClass} value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
            <option value="">All entities</option>
            {["ITEM", "STORE", "SUPPLIER", "REQUISITION", "PURCHASE_ORDER", "GRN", "STOCK_REQUEST", "STOCK_TRANSFER", "STOCK_RETURN", "ADJUSTMENT", "WASTAGE", "STOCKTAKE", "BATCH", "CATEGORY"].map((row) => (
              <option key={row} value={row}>{titleCase(row)}</option>
            ))}
          </select>
        )}
        <input type="date" className={inputClass} value={filters.startDate} onChange={(event) => setFilters({ ...filters, startDate: event.target.value })} />
        <div className="flex gap-2">
          <input type="date" className={inputClass} value={filters.endDate} onChange={(event) => setFilters({ ...filters, endDate: event.target.value })} />
          <Button onClick={load} disabled={loading}>{loading ? "…" : "Filter"}</Button>
        </div>
      </Card>

      <Card>
        {loading ? (
          <Spinner label="Loading audit trail" />
        ) : tab === "movements" ? (
          <DataTable
            columns={[
              { key: "date", label: "When", render: (row) => new Date(row.createdAt).toLocaleString() },
              { key: "movement", label: "Movement", render: (row) => <div><p className="font-semibold">{row.movementNumber}</p><p className="text-[11px] text-slate-400">{row.referenceType} · {row.referenceNumber || "—"}</p></div> },
              { key: "type", label: "Type", render: (row) => <Badge tone={row.quantity < 0 ? "rose" : "emerald"}>{titleCase(row.type)}</Badge> },
              { key: "item", label: "Item", render: (row) => row.itemId?.name },
              { key: "store", label: "Location", render: (row) => row.storeId?.name },
              { key: "quantity", label: "Change", align: "right", render: (row) => `${row.quantity > 0 ? "+" : ""}${qty(row.quantity, row.unit)}` },
              { key: "balance", label: "Balance", align: "right", render: (row) => qty(row.newQuantity, row.baseUnit) },
              { key: "value", label: "Value", align: "right", render: (row) => money(row.totalValue) },
              { key: "user", label: "User", render: (row) => (row.performedBy ? `${row.performedBy.firstName} ${row.performedBy.lastName}` : "—") },
            ]}
            rows={movements}
            empty="No stock movements match these filters."
            rowKey={(row) => row._id}
          />
        ) : (
          <DataTable
            columns={[
              { key: "date", label: "When", render: (row) => new Date(row.createdAt).toLocaleString() },
              { key: "action", label: "Action", render: (row) => <Badge tone="blue">{titleCase(row.action)}</Badge> },
              { key: "entity", label: "Entity", render: (row) => <div><p className="font-medium">{titleCase(row.entityType)}</p><p className="text-[11px] text-slate-400">{row.entityId || "—"}</p></div> },
              { key: "user", label: "User", render: (row) => (row.userId ? `${row.userId.firstName} ${row.userId.lastName}` : "—") },
              { key: "metadata", label: "Details", render: (row) => <span className="text-[11px] text-slate-500 break-all">{row.metadata ? JSON.stringify(row.metadata) : "—"}</span> },
            ]}
            rows={logs}
            empty="No administrative audit entries match these filters."
            rowKey={(row) => row._id}
          />
        )}
      </Card>
    </div>
  );
}
