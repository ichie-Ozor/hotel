import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Button,
  Card,
  DataTable,
  Field,
  Modal,
  PageHeader,
  Spinner,
  StatCard,
  StatusBadge,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

const REASONS = ["FOOD_WASTAGE", "BEVERAGE_WASTAGE", "SPOILED_INGREDIENT", "BROKEN_BOTTLE", "DAMAGED_SUPPLY", "EXPIRED_GOODS", "OTHER_LOSS"];

export default function InventoryWastage() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [status, setStatus] = useState("");
  const [stores, setStores] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ storeId: "", itemId: "", quantity: 1, reason: "FOOD_WASTAGE", notes: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [data, summaryData] = await Promise.all([
        inventoryService.getWastage({ status: status || undefined }),
        inventoryService.getWastageSummary({ range: "MONTH" }).catch(() => null),
      ]);
      setRows(data?.wastage || []);
      setSummary(summaryData);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load wastage");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    Promise.all([
      inventoryService.getStores().catch(() => []),
      inventoryService.getItems({ withStock: "false" }).catch(() => []),
    ]).then(([storeRows, itemRows]) => {
      const storeList = Array.isArray(storeRows) ? storeRows : [];
      setStores(storeList);
      setItems(Array.isArray(itemRows) ? itemRows : []);
      setForm((current) => ({ ...current, storeId: current.storeId || storeList[0]?._id || "" }));
    });
  }, []);

  const create = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await inventoryService.createWastage({
        storeId: form.storeId,
        itemId: form.itemId,
        quantity: Number(form.quantity),
        reason: form.reason,
        notes: form.notes,
      });
      toast.success("Wastage recorded");
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not record wastage");
    } finally {
      setSaving(false);
    }
  };

  const act = async (row, action) => {
    try {
      if (action === "approve") await inventoryService.approveWastage(row._id);
      if (action === "reject") {
        const reason = window.prompt("Rejection reason");
        if (!reason) return;
        await inventoryService.rejectWastage(row._id, reason);
      }
      toast.success(`Wastage ${action}d`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${action} wastage`);
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading wastage" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Wastage"
        subtitle="Approved wastage deducts stock once. Small losses auto-approve below the configured threshold."
        icon="🗑️"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["PENDING", "APPROVED", "REJECTED"].map((row) => <option key={row} value={row}>{titleCase(row)}</option>)}
            </select>
            {hasPermission("inventory.wastage.create") && <Button onClick={() => setOpen(true)}>+ Record wastage</Button>}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard label="Wastage cost (month)" value={money(summary?.totalCost || 0)} icon="💸" tone="rose" index={0} />
        <StatCard label="Records (month)" value={summary?.totalRecords || 0} icon="🗑️" tone="amber" index={1} />
        <StatCard label="Pending approval" value={rows.filter((row) => row.status === "PENDING").length} icon="⏳" tone="orange" index={2} />
        <StatCard label="Approved" value={rows.filter((row) => row.status === "APPROVED").length} icon="✅" tone="emerald" index={3} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <DataTable
            columns={[
              { key: "number", label: "Wastage", render: (row) => <div><p className="font-semibold">{row.wastageNumber}</p><p className="text-[11px] text-slate-400">{titleCase(row.reason)} · {row.storeId?.name}</p></div> },
              { key: "item", label: "Item", render: (row) => row.itemId?.name },
              { key: "quantity", label: "Quantity", align: "right", render: (row) => qty(row.quantity, row.unit) },
              { key: "cost", label: "Cost impact", align: "right", render: (row) => money(row.costImpact) },
              { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) =>
                  row.status === "PENDING" &&
                  hasPermission("inventory.wastage.approve") && (
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => act(row, "approve")} className="text-xs text-emerald-600 hover:underline">Approve</button>
                      <button type="button" onClick={() => act(row, "reject")} className="text-xs text-rose-600 hover:underline">Reject</button>
                    </div>
                  ),
              },
            ]}
            rows={rows}
            empty="No wastage recorded."
            rowKey={(row) => row._id}
          />
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600 mb-3">Cost by reason (month)</h3>
          {!summary?.byReason?.length ? (
            <p className="text-sm text-slate-400">No approved wastage this month.</p>
          ) : (
            <div className="space-y-3">
              {summary.byReason.map((row) => (
                <div key={row._id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">{titleCase(row._id)}</span>
                    <span className="font-medium">{money(row.cost)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-500" style={{ width: `${Math.min(100, (row.cost / Math.max(1, summary.totalCost)) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record wastage" width="max-w-xl">
        <form onSubmit={create} className="space-y-4">
          <Field label="Store / department" required>
            <select required className={inputClass} value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}>
              <option value="">Select location</option>
              {stores.map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
            </select>
          </Field>
          <Field label="Item" required>
            <select required className={inputClass} value={form.itemId} onChange={(event) => setForm({ ...form, itemId: event.target.value })}>
              <option value="">Select item</option>
              {items.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.itemCode}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity" required><input required type="number" min="0.0001" step="0.0001" className={inputClass} value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></Field>
            <Field label="Reason" required>
              <select className={inputClass} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })}>
                {REASONS.map((reason) => <option key={reason} value={reason}>{titleCase(reason)}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Record wastage"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
