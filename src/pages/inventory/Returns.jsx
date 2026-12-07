import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Button,
  Card,
  DataTable,
  Field,
  LineItemsEditor,
  Modal,
  PageHeader,
  Spinner,
  StatusBadge,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

export default function InventoryReturns() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");
  const [stores, setStores] = useState([]);
  const [items, setItems] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ issueId: "", fromStoreId: "", toStoreId: "", reason: "", notes: "", lines: [] });

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getReturns({ status: status || undefined });
      setRows(data?.returns || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load returns");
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
      inventoryService.getRequests({ status: "ISSUED" }).catch(() => ({ requests: [] })),
    ]).then(([storeRows, itemRows, issueData]) => {
      setStores(Array.isArray(storeRows) ? storeRows : []);
      setItems(Array.isArray(itemRows) ? itemRows : []);
      setIssues(issueData?.requests || []);
    });
  }, []);

  const create = async (event) => {
    event.preventDefault();
    if (form.lines.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    try {
      await inventoryService.createReturn({
        issueId: form.issueId || undefined,
        fromStoreId: form.fromStoreId || undefined,
        toStoreId: form.toStoreId || undefined,
        reason: form.reason,
        notes: form.notes,
        items: form.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          unit: line.unit,
          condition: line.condition || "GOOD",
          damagedQuantity: Number(line.damagedQuantity) || 0,
        })),
      });
      toast.success("Return recorded");
      setOpen(false);
      setForm({ ...form, lines: [], reason: "", notes: "", issueId: "" });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not record return");
    }
  };

  const act = async (row, action) => {
    try {
      if (action === "approve") await inventoryService.approveReturn(row._id);
      if (action === "receive") await inventoryService.receiveReturn(row._id);
      if (action === "reject") {
        const reason = window.prompt("Rejection reason");
        if (!reason) return;
        await inventoryService.rejectReturn(row._id, reason);
      }
      toast.success(`Return ${action}d`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${action} return`);
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading returns" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Stock Returns"
        subtitle="Only acceptable quantities go back to usable stock. Damaged goods are recorded separately."
        icon="↩️"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["PENDING", "APPROVED", "RECEIVED", "REJECTED", "CANCELLED"].map((row) => (
                <option key={row} value={row}>{titleCase(row)}</option>
              ))}
            </select>
            {hasPermission("inventory.stock.return") && <Button onClick={() => setOpen(true)}>+ New return</Button>}
          </>
        }
      />

      <Card>
        <DataTable
          columns={[
            { key: "number", label: "Return", render: (row) => <div><p className="font-semibold">{row.returnNumber}</p><p className="text-[11px] text-slate-400">{row.issueReference || "No issue reference"} · {row.fromStoreId?.name} → {row.toStoreId?.name}</p></div> },
            { key: "items", label: "Items", align: "right", render: (row) => row.items.length },
            { key: "quantity", label: "Returned", align: "right", render: (row) => qty(row.items.reduce((sum, line) => sum + Number(line.quantity), 0)) },
            { key: "damaged", label: "Damaged", align: "right", render: (row) => qty(row.items.reduce((sum, line) => sum + Number(line.damagedQuantity || 0), 0)) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="flex justify-end gap-2">
                  {row.status === "PENDING" && hasPermission("inventory.stock.return") && (
                    <>
                      <button type="button" onClick={() => act(row, "approve")} className="text-xs text-emerald-600 hover:underline">Approve</button>
                      <button type="button" onClick={() => act(row, "reject")} className="text-xs text-rose-600 hover:underline">Reject</button>
                    </>
                  )}
                  {row.status === "APPROVED" && hasPermission("inventory.stock.receive") && (
                    <button type="button" onClick={() => act(row, "receive")} className="text-xs text-emerald-600 hover:underline">Receive</button>
                  )}
                </div>
              ),
            },
          ]}
          rows={rows}
          empty="No returns yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Record stock return" width="max-w-3xl">
        <form onSubmit={create} className="space-y-4">
          <Field label="Original issue (optional)" hint="Caps each line at the quantity originally issued and not yet returned">
            <select className={inputClass} value={form.issueId} onChange={(event) => setForm({ ...form, issueId: event.target.value })}>
              <option value="">No issue reference</option>
              {issues.map((issue) => (
                <option key={issue._id} value={issue._id}>{issue.requestNumber} · {titleCase(issue.department)}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Returning department location">
              <select className={inputClass} value={form.fromStoreId} onChange={(event) => setForm({ ...form, fromStoreId: event.target.value })}>
                <option value="">Derive from issue / choose below</option>
                {stores.filter((store) => store.storeType === "DEPARTMENT").map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
              </select>
            </Field>
            <Field label="Receiving store">
              <select className={inputClass} value={form.toStoreId} onChange={(event) => setForm({ ...form, toStoreId: event.target.value })}>
                <option value="">Default store</option>
                {stores.filter((store) => store.storeType === "STORE").map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Reason"><input className={inputClass} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></Field>
          <LineItemsEditor items={form.lines} availableItems={items} onChange={(lines) => setForm({ ...form, lines })} />
          {form.lines.length > 0 && (
            <div className="space-y-2">
              {form.lines.map((line, index) => (
                <div key={`${line.itemId}-cond-${index}`} className="grid grid-cols-2 gap-2 bg-slate-50 rounded-lg p-2 items-end">
                  <Field label={`Damaged quantity · ${line.name}`}>
                    <input type="number" min="0" step="0.0001" className={inputClass} value={line.damagedQuantity || 0} onChange={(event) => setForm({ ...form, lines: form.lines.map((row, i) => i === index ? { ...row, damagedQuantity: event.target.value } : row) })} />
                  </Field>
                  <Field label="Condition">
                    <select className={inputClass} value={line.condition || "GOOD"} onChange={(event) => setForm({ ...form, lines: form.lines.map((row, i) => i === index ? { ...row, condition: event.target.value } : row) })}>
                      {["GOOD", "DAMAGED", "EXPIRED", "UNUSABLE"].map((condition) => <option key={condition} value={condition}>{titleCase(condition)}</option>)}
                    </select>
                  </Field>
                </div>
              ))}
            </div>
          )}
          <Field label="Notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Record return</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
