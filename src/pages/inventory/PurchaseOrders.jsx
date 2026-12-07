import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  Button,
  Card,
  DataTable,
  Field,
  LineItemsEditor,
  Modal,
  PageHeader,
  SectionTitle,
  Spinner,
  StatusBadge,
  inputClass,
  money,
  qty,
  shortDate,
  titleCase,
} from "./ui";

export default function InventoryPurchaseOrders() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stores, setStores] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ supplierId: "", storeId: "", expectedDeliveryDate: "", notes: "", lines: [] });
  const [detail, setDetail] = useState(null);
  const [receive, setReceive] = useState(null);
  const [receiveLines, setReceiveLines] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getPurchaseOrders({ status: status || undefined });
      setRows(data?.purchaseOrders || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load purchase orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    Promise.all([
      inventoryService.getItems({ withStock: "false" }).catch(() => []),
      inventoryService.getSuppliers().catch(() => ({ suppliers: [] })),
      inventoryService.getStores().catch(() => []),
    ]).then(([itemRows, supplierData, storeRows]) => {
      setItems(Array.isArray(itemRows) ? itemRows : []);
      setSuppliers(supplierData?.suppliers || []);
      const storeList = Array.isArray(storeRows) ? storeRows : [];
      setStores(storeList);
      setForm((current) => ({
        ...current,
        storeId: current.storeId || storeList.find((store) => store.storeType === "STORE")?._id || "",
      }));
    });
  }, []);

  const openDetail = async (row) => {
    try {
      setDetail(await inventoryService.getPurchaseOrder(row._id));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load purchase order");
    }
  };

  const create = async (event) => {
    event.preventDefault();
    if (form.lines.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.createPurchaseOrder({
        supplierId: form.supplierId,
        storeId: form.storeId,
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
        notes: form.notes,
        status: "PENDING_APPROVAL",
        items: form.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          unit: line.unit,
          unitPrice: Number(line.unitPrice) || 0,
        })),
      });
      toast.success("Purchase order created");
      setOpen(false);
      setForm({ supplierId: "", storeId: form.storeId, expectedDeliveryDate: "", notes: "", lines: [] });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create purchase order");
    } finally {
      setSaving(false);
    }
  };

  const approve = async (order) => {
    try {
      await inventoryService.approvePurchaseOrder(order._id);
      toast.success("Purchase order approved — stock is unchanged until goods are received");
      setDetail(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not approve purchase order");
    }
  };

  const openReceive = async (orderId) => {
    try {
      const data = await inventoryService.getPurchaseOrder(orderId);
      const order = data.order;
      const outstanding = order.items
        .map((line) => ({
          lineId: line._id,
          itemId: line.itemId?._id || line.itemId,
          name: line.name,
          unit: line.unit,
          ordered: Number(line.quantity),
          alreadyReceived: Number(line.receivedQuantity || 0),
          unitCost: Number(line.unitPrice) || 0,
          receivedQuantity: Math.max(0, Number(line.quantity) - Number(line.receivedQuantity || 0)),
          damagedQuantity: 0,
          batchNumber: "",
          expiryDate: "",
        }))
        .filter((line) => line.receivedQuantity > 0);
      setReceive({ order, outstanding });
      setReceiveLines(outstanding);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not prepare goods receipt");
    }
  };

  const confirmReceive = async (event) => {
    event.preventDefault();
    const lines = receiveLines.filter((line) => Number(line.receivedQuantity) > 0);
    if (lines.length === 0) {
      toast.error("Enter at least one received quantity");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.createGrn({
        purchaseOrderId: receive.order._id,
        storeId: receive.order.storeId?._id || receive.order.storeId,
        confirm: true,
        items: lines.map((line) => ({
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
      toast.success("Goods received — stock updated");
      setReceive(null);
      setDetail(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not receive goods");
    } finally {
      setSaving(false);
    }
  };

  const cancel = async (order) => {
    const reason = window.prompt("Cancellation reason", "Cancelled by purchaser");
    if (reason === null) return;
    try {
      await inventoryService.cancelPurchaseOrder(order._id, reason);
      toast.success("Purchase order cancelled");
      setDetail(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not cancel purchase order");
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading purchase orders" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Purchase Orders"
        subtitle="Creating or approving an order never changes stock. Only a confirmed GRN receives goods."
        icon="🛒"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["DRAFT", "PENDING_APPROVAL", "APPROVED", "PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"].map((row) => (
                <option key={row} value={row}>{titleCase(row)}</option>
              ))}
            </select>
            {hasPermission("inventory.purchase.create") && <Button onClick={() => setOpen(true)}>+ New purchase order</Button>}
          </>
        }
      />

      <Card>
        <DataTable
          columns={[
            { key: "number", label: "Order", render: (row) => <div><p className="font-semibold">{row.poNumber}</p><p className="text-[11px] text-slate-400">{row.supplierId?.name} · {row.storeId?.name}</p></div> },
            { key: "date", label: "Ordered", render: (row) => shortDate(row.purchaseDate) },
            { key: "expected", label: "Expected", render: (row) => shortDate(row.expectedDeliveryDate) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            { key: "total", label: "Total", align: "right", render: (row) => money(row.totalAmount) },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <button type="button" onClick={() => openDetail(row)} className="text-xs text-emerald-600 hover:underline">Open</button>
              ),
            },
          ]}
          rows={rows}
          empty="No purchase orders yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New purchase order" width="max-w-3xl">
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Supplier" required>
              <select required className={inputClass} value={form.supplierId} onChange={(event) => setForm({ ...form, supplierId: event.target.value })}>
                <option value="">Select supplier</option>
                {suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
              </select>
            </Field>
            <Field label="Receiving store" required>
              <select required className={inputClass} value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}>
                <option value="">Select store</option>
                {stores.filter((store) => store.storeType === "STORE").map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
              </select>
            </Field>
            <Field label="Expected delivery"><input type="date" className={inputClass} value={form.expectedDeliveryDate} onChange={(event) => setForm({ ...form, expectedDeliveryDate: event.target.value })} /></Field>
            <Field label="Notes"><input className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          </div>
          <LineItemsEditor items={form.lines} availableItems={items} onChange={(lines) => setForm({ ...form, lines })} showPrice priceKey="unitPrice" />
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Create & submit"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.order?.poNumber || "Purchase order"} subtitle={detail ? `${detail.order.supplierId?.name} · ${detail.order.storeId?.name}` : ""} width="max-w-4xl">
        {!detail ? null : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 justify-between">
              <div className="flex items-center gap-2">
                <StatusBadge status={detail.order.status} />
                <span className="text-sm text-slate-500">{shortDate(detail.order.purchaseDate)}</span>
              </div>
              <div className="flex gap-2">
                {["DRAFT", "PENDING_APPROVAL"].includes(detail.order.status) && hasPermission("inventory.purchase.approve") && (
                  <Button onClick={() => approve(detail.order)}>Approve</Button>
                )}
                {["APPROVED", "PARTIALLY_RECEIVED"].includes(detail.order.status) && hasPermission("inventory.grn.create") && (
                  <Button variant="success" onClick={() => openReceive(detail.order._id)}>Receive goods</Button>
                )}
                {!["RECEIVED", "CANCELLED"].includes(detail.order.status) && hasPermission("inventory.purchase.create") && (
                  <Button variant="danger" onClick={() => cancel(detail.order)}>Cancel</Button>
                )}
              </div>
            </div>

            <DataTable
              columns={[
                { key: "item", label: "Item", render: (row) => row.name },
                { key: "ordered", label: "Ordered", align: "right", render: (row) => qty(row.quantity, row.unit) },
                { key: "received", label: "Received", align: "right", render: (row) => qty(row.receivedQuantity, row.unit) },
                { key: "price", label: "Unit price", align: "right", render: (row) => money(row.unitPrice) },
                { key: "total", label: "Line total", align: "right", render: (row) => money(Number(row.quantity) * Number(row.unitPrice)) },
              ]}
              rows={detail.order.items}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-slate-50 rounded-lg p-3"><p className="text-[11px] uppercase text-slate-400">Subtotal</p><p className="font-semibold">{money(detail.order.subtotal)}</p></div>
              <div className="bg-slate-50 rounded-lg p-3"><p className="text-[11px] uppercase text-slate-400">Discount</p><p className="font-semibold">{money(detail.order.discountTotal)}</p></div>
              <div className="bg-slate-50 rounded-lg p-3"><p className="text-[11px] uppercase text-slate-400">Tax</p><p className="font-semibold">{money(detail.order.taxTotal)}</p></div>
              <div className="bg-emerald-50 rounded-lg p-3"><p className="text-[11px] uppercase text-emerald-600">Total</p><p className="font-bold text-emerald-700">{money(detail.order.totalAmount)}</p></div>
            </div>

            <div>
              <SectionTitle>Goods received notes</SectionTitle>
              <DataTable
                columns={[
                  { key: "grnNumber", label: "GRN" },
                  { key: "date", label: "Received", render: (row) => shortDate(row.receivedDate) },
                  { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
                  { key: "lines", label: "Lines", align: "right", render: (row) => row.items.length },
                ]}
                rows={detail.grns}
                empty="No goods received against this order yet."
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(receive)} onClose={() => setReceive(null)} title="Receive goods" subtitle={receive ? `Against ${receive.order.poNumber} · ${receive.order.supplierId?.name}` : ""} width="max-w-4xl">
        {receive && (
          <form onSubmit={confirmReceive} className="space-y-4">
            <p className="text-xs text-slate-500">
              Enter the quantity physically received. Damaged or rejected quantities are recorded but never increase usable stock.
            </p>
            <div className="space-y-3">
              {receiveLines.map((line, index) => (
                <div key={line.lineId} className="bg-slate-50 rounded-lg p-3">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-semibold text-slate-700">{line.name}</span>
                    <span className="text-slate-500">Outstanding {qty(line.receivedQuantity, line.unit)}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <Field label="Received">
                      <input type="number" min="0" step="0.0001" className={inputClass} value={line.receivedQuantity} onChange={(event) => setReceiveLines(receiveLines.map((row, i) => i === index ? { ...row, receivedQuantity: event.target.value } : row))} />
                    </Field>
                    <Field label="Damaged">
                      <input type="number" min="0" step="0.0001" className={inputClass} value={line.damagedQuantity} onChange={(event) => setReceiveLines(receiveLines.map((row, i) => i === index ? { ...row, damagedQuantity: event.target.value } : row))} />
                    </Field>
                    <Field label="Unit cost">
                      <input type="number" min="0" step="0.01" className={inputClass} value={line.unitCost} onChange={(event) => setReceiveLines(receiveLines.map((row, i) => i === index ? { ...row, unitCost: event.target.value } : row))} />
                    </Field>
                    <Field label="Batch number">
                      <input className={inputClass} value={line.batchNumber} onChange={(event) => setReceiveLines(receiveLines.map((row, i) => i === index ? { ...row, batchNumber: event.target.value } : row))} />
                    </Field>
                    <Field label="Expiry">
                      <input type="date" className={inputClass} value={line.expiryDate} onChange={(event) => setReceiveLines(receiveLines.map((row, i) => i === index ? { ...row, expiryDate: event.target.value } : row))} />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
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
