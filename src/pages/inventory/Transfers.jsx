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

export default function InventoryTransfers() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");
  const [stores, setStores] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ fromStoreId: "", toStoreId: "", notes: "", lines: [] });
  const [receive, setReceive] = useState(null);
  const [receiveLines, setReceiveLines] = useState([]);
  const [discrepancies, setDiscrepancies] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getTransfers({ status: status || undefined });
      setRows(data?.transfers || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load transfers");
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
      setForm((current) => ({
        ...current,
        fromStoreId: current.fromStoreId || storeList.find((store) => store.storeType === "STORE")?._id || "",
      }));
    });
  }, []);

  const create = async (event) => {
    event.preventDefault();
    if (!form.fromStoreId || !form.toStoreId) {
      toast.error("Choose source and destination locations");
      return;
    }
    if (form.lines.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.createTransfer({
        fromStoreId: form.fromStoreId,
        toStoreId: form.toStoreId,
        notes: form.notes,
        items: form.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          unit: line.unit,
        })),
      });
      toast.success("Transfer created and submitted for approval");
      setOpen(false);
      setForm({ ...form, lines: [], notes: "" });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create transfer");
    } finally {
      setSaving(false);
    }
  };

  const act = async (row, action) => {
    try {
      if (action === "approve") await inventoryService.approveTransfer(row._id);
      if (action === "dispatch") await inventoryService.dispatchTransfer(row._id);
      if (action === "cancel") await inventoryService.cancelTransfer(row._id);
      toast.success(`Transfer ${action === "dispatch" ? "dispatched" : action + "d"}`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${action} transfer`);
    }
  };

  const openReceive = async (row) => {
    try {
      const transfer = await inventoryService.getTransfer(row._id);
      setReceive(transfer);
      setDiscrepancies(transfer.discrepancies || "");
      setReceiveLines(
        transfer.items
          .map((line) => ({
            lineId: line._id,
            itemId: line.itemId?._id || line.itemId,
            name: line.name,
            unit: line.unit,
            dispatched: Number(line.dispatchedQuantity),
            alreadyReceived: Number(line.receivedQuantity),
            receivedQuantity: Math.max(0, Number(line.dispatchedQuantity) - Number(line.receivedQuantity)),
            damagedQuantity: 0,
          }))
          .filter((line) => line.receivedQuantity > 0),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not open transfer");
    }
  };

  const submitReceive = async (event) => {
    event.preventDefault();
    const lines = receiveLines.filter((line) => Number(line.receivedQuantity) > 0 || Number(line.damagedQuantity) > 0);
    if (lines.length === 0) {
      toast.error("Enter the received quantities");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.receiveTransfer(receive._id, {
        discrepancies,
        items: lines.map((line) => ({
          lineId: line.lineId,
          itemId: line.itemId,
          receivedQuantity: Number(line.receivedQuantity),
          damagedQuantity: Number(line.damagedQuantity) || 0,
        })),
      });
      toast.success("Transfer received");
      setReceive(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not receive transfer");
    } finally {
      setSaving(false);
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading transfers" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Stock Transfers"
        subtitle="Source stock leaves on dispatch. Destination stock only arrives when receipt is confirmed."
        icon="🔁"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["DRAFT", "PENDING_APPROVAL", "APPROVED", "IN_TRANSIT", "PARTIALLY_RECEIVED", "RECEIVED", "REJECTED", "CANCELLED"].map((row) => (
                <option key={row} value={row}>{titleCase(row)}</option>
              ))}
            </select>
            {hasPermission("inventory.stock.transfer") && <Button onClick={() => setOpen(true)}>+ New transfer</Button>}
          </>
        }
      />

      <Card>
        <DataTable
          columns={[
            { key: "number", label: "Transfer", render: (row) => <div><p className="font-semibold">{row.transferNumber}</p><p className="text-[11px] text-slate-400">{row.fromStoreId?.name} → {row.toStoreId?.name}</p></div> },
            { key: "items", label: "Items", align: "right", render: (row) => row.items.length },
            { key: "quantity", label: "Quantity", align: "right", render: (row) => qty(row.items.reduce((sum, line) => sum + Number(line.dispatchedQuantity || line.quantity), 0)) },
            { key: "value", label: "Value", align: "right", render: (row) => money(row.items.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unitCost || 0), 0)) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="flex justify-end gap-2 flex-wrap">
                  {row.status === "PENDING_APPROVAL" && hasPermission("inventory.stock.transfer") && (
                    <button type="button" onClick={() => act(row, "approve")} className="text-xs text-emerald-600 hover:underline">Approve</button>
                  )}
                  {row.status === "APPROVED" && hasPermission("inventory.stock.transfer") && (
                    <button type="button" onClick={() => act(row, "dispatch")} className="text-xs text-blue-600 hover:underline">Dispatch</button>
                  )}
                  {["IN_TRANSIT", "PARTIALLY_RECEIVED"].includes(row.status) && hasPermission("inventory.stock.receive") && (
                    <button type="button" onClick={() => openReceive(row)} className="text-xs text-emerald-600 hover:underline">Receive</button>
                  )}
                  {["DRAFT", "PENDING_APPROVAL", "APPROVED"].includes(row.status) && hasPermission("inventory.stock.transfer") && (
                    <button type="button" onClick={() => act(row, "cancel")} className="text-xs text-rose-600 hover:underline">Cancel</button>
                  )}
                </div>
              ),
            },
          ]}
          rows={rows}
          empty="No transfers yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New stock transfer" width="max-w-3xl">
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="From location" required>
              <select required className={inputClass} value={form.fromStoreId} onChange={(event) => setForm({ ...form, fromStoreId: event.target.value })}>
                <option value="">Select source</option>
                {stores.map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
              </select>
            </Field>
            <Field label="To location" required>
              <select required className={inputClass} value={form.toStoreId} onChange={(event) => setForm({ ...form, toStoreId: event.target.value })}>
                <option value="">Select destination</option>
                {stores.filter((store) => String(store._id) !== String(form.fromStoreId)).map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
              </select>
            </Field>
          </div>
          <LineItemsEditor items={form.lines} availableItems={items} onChange={(lines) => setForm({ ...form, lines })} />
          <Field label="Notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Create transfer"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(receive)} onClose={() => setReceive(null)} title="Receive transfer" subtitle={receive ? `${receive.transferNumber} · ${receive.fromStoreId?.name} → ${receive.toStoreId?.name}` : ""} width="max-w-3xl">
        {receive && (
          <form onSubmit={submitReceive} className="space-y-4">
            <div className="space-y-3">
              {receiveLines.map((line, index) => (
                <div key={line.lineId} className="bg-slate-50 rounded-lg p-3">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-semibold text-slate-700">{line.name}</span>
                    <span className="text-slate-500">In transit {qty(line.receivedQuantity, line.unit)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Received">
                      <input type="number" min="0" step="0.0001" className={inputClass} value={line.receivedQuantity} onChange={(event) => setReceiveLines(receiveLines.map((row, i) => i === index ? { ...row, receivedQuantity: event.target.value } : row))} />
                    </Field>
                    <Field label="Damaged / short">
                      <input type="number" min="0" step="0.0001" className={inputClass} value={line.damagedQuantity} onChange={(event) => setReceiveLines(receiveLines.map((row, i) => i === index ? { ...row, damagedQuantity: event.target.value } : row))} />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
            <Field label="Discrepancy notes"><textarea rows="2" className={inputClass} value={discrepancies} onChange={(event) => setDiscrepancies(event.target.value)} /></Field>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="secondary" onClick={() => setReceive(null)}>Cancel</Button>
              <Button type="submit" variant="success" disabled={saving}>{saving ? "Receiving…" : "Confirm receipt"}</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
