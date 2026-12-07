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
  shortDate,
  titleCase,
} from "./ui";

export default function InventoryGoodsReceived() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [purchaseOrderId, setPurchaseOrderId] = useState("");
  const [order, setOrder] = useState(null);
  const [lines, setLines] = useState([]);
  const [notes, setNotes] = useState("");
  const [deliveryNoteNumber, setDeliveryNoteNumber] = useState("");
  const [detail, setDetail] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getGrns({ status: status || undefined });
      setRows(data?.grns || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load goods received notes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  const openCreate = async () => {
    try {
      setOpen(true);
      const data = await inventoryService.getPurchaseOrders();
      setOrders((data?.purchaseOrders || []).filter((row) => ["APPROVED", "PARTIALLY_RECEIVED"].includes(row.status)));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load open purchase orders");
    }
  };

  const selectOrder = async (id) => {
    setPurchaseOrderId(id);
    setOrder(null);
    setLines([]);
    if (!id) return;
    try {
      const data = await inventoryService.getPurchaseOrder(id);
      setOrder(data.order);
      setLines(
        data.order.items
          .map((line) => ({
            lineId: line._id,
            itemId: line.itemId?._id || line.itemId,
            name: line.name,
            unit: line.unit,
            ordered: Number(line.quantity),
            receivedQuantity: Math.max(0, Number(line.quantity) - Number(line.receivedQuantity || 0)),
            damagedQuantity: 0,
            unitCost: Number(line.unitPrice) || 0,
            batchNumber: "",
            expiryDate: "",
          }))
          .filter((line) => line.receivedQuantity > 0),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load purchase order");
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!order) {
      toast.error("Select a purchase order");
      return;
    }
    const payloadLines = lines.filter((line) => Number(line.receivedQuantity) > 0);
    if (payloadLines.length === 0) {
      toast.error("Enter at least one received quantity");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.createGrn({
        purchaseOrderId: order._id,
        storeId: order.storeId?._id || order.storeId,
        deliveryNoteNumber,
        notes,
        confirm: true,
        items: payloadLines.map((line) => ({
          lineId: line.lineId,
          itemId: line.itemId,
          receivedQuantity: Number(line.receivedQuantity),
          damagedQuantity: Number(line.damagedQuantity) || 0,
          rejectedQuantity: 0,
          unit: line.unit,
          unitCost: Number(line.unitCost) || 0,
          batchNumber: line.batchNumber || undefined,
          expiryDate: line.expiryDate || undefined,
        })),
      });
      toast.success("Goods received and stock updated");
      setOpen(false);
      setOrder(null);
      setPurchaseOrderId("");
      setLines([]);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not receive goods");
    } finally {
      setSaving(false);
    }
  };

  const confirm = async (row) => {
    if (!window.confirm(`Confirm ${row.grnNumber}? This adds the received quantities to stock exactly once.`)) return;
    try {
      await inventoryService.confirmGrn(row._id);
      toast.success("Goods received note confirmed");
      setDetail(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not confirm GRN");
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading goods received notes" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Goods Received Notes"
        subtitle="Stock increases only when a receipt is confirmed — never from a purchase order."
        icon="🚚"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All</option>
              {["DRAFT", "CONFIRMED", "CANCELLED"].map((row) => <option key={row} value={row}>{titleCase(row)}</option>)}
            </select>
            {hasPermission("inventory.grn.create") && <Button onClick={openCreate}>+ Receive goods</Button>}
          </>
        }
      />

      <Card>
        <DataTable
          columns={[
            { key: "grn", label: "GRN", render: (row) => <div><p className="font-semibold">{row.grnNumber}</p><p className="text-[11px] text-slate-400">{row.purchaseOrderId?.poNumber || "No PO"} · {row.supplierId?.name}</p></div> },
            { key: "store", label: "Store", render: (row) => row.storeId?.name },
            { key: "date", label: "Received", render: (row) => shortDate(row.receivedDate) },
            { key: "lines", label: "Lines", align: "right", render: (row) => row.items.length },
            { key: "value", label: "Value", align: "right", render: (row) => money(row.items.reduce((sum, line) => sum + Number(line.receivedQuantity) * Number(line.unitCost || 0), 0)) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={async () => setDetail(await inventoryService.getGrn(row._id))} className="text-xs text-slate-500 hover:underline">View</button>
                  {row.status === "DRAFT" && hasPermission("inventory.grn.approve") && (
                    <button type="button" onClick={() => confirm(row)} className="text-xs text-emerald-600 hover:underline">Confirm</button>
                  )}
                </div>
              ),
            },
          ]}
          rows={rows}
          empty="No goods received yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Receive goods" subtitle="Select an approved purchase order and record what physically arrived." width="max-w-4xl">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Purchase order" required>
            <select required className={inputClass} value={purchaseOrderId} onChange={(event) => selectOrder(event.target.value)}>
              <option value="">Select an approved order</option>
              {orders.map((row) => <option key={row._id} value={row._id}>{row.poNumber} · {row.supplierId?.name}</option>)}
            </select>
          </Field>

          {order && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Delivery note number"><input className={inputClass} value={deliveryNoteNumber} onChange={(event) => setDeliveryNoteNumber(event.target.value)} /></Field>
                <Field label="Notes"><input className={inputClass} value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
              </div>
              <div className="space-y-3">
                {lines.map((line, index) => (
                  <div key={line.lineId} className="bg-slate-50 rounded-lg p-3">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-semibold text-slate-700">{line.name}</span>
                      <span className="text-slate-500">Ordered {qty(line.ordered, line.unit)}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <Field label="Received">
                        <input type="number" min="0" step="0.0001" className={inputClass} value={line.receivedQuantity} onChange={(event) => setLines(lines.map((row, i) => i === index ? { ...row, receivedQuantity: event.target.value } : row))} />
                      </Field>
                      <Field label="Damaged">
                        <input type="number" min="0" step="0.0001" className={inputClass} value={line.damagedQuantity} onChange={(event) => setLines(lines.map((row, i) => i === index ? { ...row, damagedQuantity: event.target.value } : row))} />
                      </Field>
                      <Field label="Unit cost">
                        <input type="number" min="0" step="0.01" className={inputClass} value={line.unitCost} onChange={(event) => setLines(lines.map((row, i) => i === index ? { ...row, unitCost: event.target.value } : row))} />
                      </Field>
                      <Field label="Batch">
                        <input className={inputClass} value={line.batchNumber} onChange={(event) => setLines(lines.map((row, i) => i === index ? { ...row, batchNumber: event.target.value } : row))} />
                      </Field>
                      <Field label="Expiry">
                        <input type="date" className={inputClass} value={line.expiryDate} onChange={(event) => setLines(lines.map((row, i) => i === index ? { ...row, expiryDate: event.target.value } : row))} />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="success" disabled={saving || !order}>{saving ? "Receiving…" : "Confirm receipt"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.grnNumber || "Goods received note"} subtitle={detail?.supplierId?.name} width="max-w-3xl">
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <StatusBadge status={detail.status} />
              <span>{shortDate(detail.receivedDate)}</span>
              <span>· {detail.storeId?.name}</span>
              {detail.status === "DRAFT" && hasPermission("inventory.grn.approve") && (
                <Button variant="success" onClick={() => confirm(detail)}>Confirm receipt</Button>
              )}
            </div>
            <DataTable
              columns={[
                { key: "item", label: "Item", render: (row) => row.name },
                { key: "ordered", label: "Ordered", align: "right", render: (row) => qty(row.orderedQuantity, row.unit) },
                { key: "received", label: "Received", align: "right", render: (row) => qty(row.receivedQuantity, row.unit) },
                { key: "damaged", label: "Damaged", align: "right", render: (row) => qty(row.damagedQuantity, row.unit) },
                { key: "cost", label: "Unit cost", align: "right", render: (row) => money(row.unitCost) },
                { key: "batch", label: "Batch / expiry", render: (row) => `${row.batchNumber || "—"}${row.expiryDate ? ` · ${shortDate(row.expiryDate)}` : ""}` },
              ]}
              rows={detail.items}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
