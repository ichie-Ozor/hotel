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
  StatusBadge,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

const REASONS = [
  "PHYSICAL_COUNT_DISCREPANCY",
  "DAMAGED_GOODS",
  "SPOILAGE",
  "EXPIRED_GOODS",
  "MISSING_GOODS",
  "DATA_CORRECTION",
  "OPENING_STOCK",
  "OTHER",
];

export default function InventoryAdjustments() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState([]);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ storeId: "", itemId: "", actualQuantity: 0, reason: "PHYSICAL_COUNT_DISCREPANCY", notes: "" });
  const [systemQuantity, setSystemQuantity] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getAdjustments({ status: status || undefined });
      setRows(data?.adjustments || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load adjustments");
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

  useEffect(() => {
    if (!form.itemId || !form.storeId) {
      setSystemQuantity(null);
      return;
    }
    inventoryService
      .getItemStock(form.itemId)
      .then((data) => {
        const row = (data.stock || []).find(
          (entry) => String(entry.storeId?._id || entry.storeId) === String(form.storeId),
        );
        setSystemQuantity(Number(row?.quantity || 0));
      })
      .catch(() => setSystemQuantity(null));
  }, [form.itemId, form.storeId]);

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await inventoryService.createAdjustment({
        storeId: form.storeId,
        itemId: form.itemId,
        actualQuantity: Number(form.actualQuantity),
        reason: form.reason,
        notes: form.notes,
      });
      toast.success("Adjustment submitted — high-value differences need approval");
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not record adjustment");
    } finally {
      setSaving(false);
    }
  };

  const act = async (row, action) => {
    try {
      if (action === "approve") await inventoryService.approveAdjustment(row._id);
      if (action === "reject") {
        const reason = window.prompt("Rejection reason");
        if (!reason) return;
        await inventoryService.rejectAdjustment(row._id, reason);
      }
      toast.success(`Adjustment ${action}d`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${action} adjustment`);
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading adjustments" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Stock Adjustments"
        subtitle="Every adjustment is auditable. Differences above the configured value threshold need approval."
        icon="⚖️"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["PENDING", "APPLIED", "REJECTED"].map((row) => <option key={row} value={row}>{titleCase(row)}</option>)}
            </select>
            {hasPermission("inventory.stock.adjust") && <Button onClick={() => setOpen(true)}>+ New adjustment</Button>}
          </>
        }
      />

      <Card>
        <DataTable
          columns={[
            { key: "number", label: "Adjustment", render: (row) => <div><p className="font-semibold">{row.adjustmentNumber}</p><p className="text-[11px] text-slate-400">{titleCase(row.reason)}</p></div> },
            { key: "item", label: "Item", render: (row) => row.itemId?.name },
            { key: "store", label: "Store", render: (row) => row.storeId?.name },
            { key: "system", label: "System", align: "right", render: (row) => qty(row.systemQuantity, row.unit) },
            { key: "actual", label: "Actual", align: "right", render: (row) => qty(row.actualQuantity, row.unit) },
            { key: "difference", label: "Difference", align: "right", render: (row) => <span className={row.difference < 0 ? "text-rose-600 font-semibold" : "text-emerald-600 font-semibold"}>{row.difference > 0 ? "+" : ""}{qty(row.difference, row.unit)}</span> },
            { key: "impact", label: "Value impact", align: "right", render: (row) => money(row.valueImpact) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) =>
                row.status === "PENDING" &&
                hasPermission("inventory.stock.adjust.approve") && (
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => act(row, "approve")} className="text-xs text-emerald-600 hover:underline">Approve</button>
                    <button type="button" onClick={() => act(row, "reject")} className="text-xs text-rose-600 hover:underline">Reject</button>
                  </div>
                ),
            },
          ]}
          rows={rows}
          empty="No adjustments recorded."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New stock adjustment" width="max-w-xl">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Store" required>
            <select required className={inputClass} value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}>
              <option value="">Select store</option>
              {stores.map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
            </select>
          </Field>
          <Field label="Item" required>
            <select required className={inputClass} value={form.itemId} onChange={(event) => setForm({ ...form, itemId: event.target.value })}>
              <option value="">Select item</option>
              {items.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.itemCode}</option>)}
            </select>
          </Field>
          {systemQuantity !== null && (
            <p className="text-sm text-slate-500">
              System quantity in this store: <span className="font-semibold text-slate-700">{qty(systemQuantity)}</span>
            </p>
          )}
          <Field label="Actual counted quantity" required>
            <input required type="number" min="0" step="0.0001" className={inputClass} value={form.actualQuantity} onChange={(event) => setForm({ ...form, actualQuantity: event.target.value })} />
          </Field>
          <Field label="Reason" required>
            <select className={inputClass} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })}>
              {REASONS.map((reason) => <option key={reason} value={reason}>{titleCase(reason)}</option>)}
            </select>
          </Field>
          <Field label="Supporting notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Submit adjustment"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
