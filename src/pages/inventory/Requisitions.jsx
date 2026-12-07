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
  shortDate,
  titleCase,
} from "./ui";

const DEPARTMENTS = ["KITCHEN", "RESTAURANT", "BAR", "HOUSEKEEPING", "LAUNDRY", "MAINTENANCE", "RECEPTION", "ADMINISTRATION", "SECURITY", "OTHER"];

export default function InventoryRequisitions() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stores, setStores] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ department: "KITCHEN", reason: "", requiredDate: "", notes: "", lines: [] });
  const [convert, setConvert] = useState(null);
  const [convertForm, setConvertForm] = useState({ supplierId: "", storeId: "", expectedDeliveryDate: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getRequisitions({ status: status || undefined });
      setRows(data?.requisitions || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load requisitions");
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
      setStores(Array.isArray(storeRows) ? storeRows : []);
    });
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (form.lines.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.createRequisition({
        department: form.department,
        reason: form.reason,
        requiredDate: form.requiredDate || undefined,
        notes: form.notes,
        status: "SUBMITTED",
        items: form.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          unit: line.unit,
          estimatedUnitCost: Number(line.unitPrice) || 0,
        })),
      });
      toast.success("Requisition submitted");
      setOpen(false);
      setForm({ department: "KITCHEN", reason: "", requiredDate: "", notes: "", lines: [] });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not submit requisition");
    } finally {
      setSaving(false);
    }
  };

  const approve = async (row) => {
    try {
      await inventoryService.approveRequisition(
        row._id,
        row.items.map((line) => ({ itemId: line.itemId?._id || line.itemId, approvedQuantity: line.quantity })),
      );
      toast.success("Requisition approved");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not approve requisition");
    }
  };

  const reject = async (row) => {
    const reason = window.prompt("Rejection reason");
    if (!reason) return;
    try {
      await inventoryService.rejectRequisition(row._id, reason);
      toast.success("Requisition rejected");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not reject requisition");
    }
  };

  const openConvert = (row) => {
    setConvert(row);
    setConvertForm({
      supplierId: suppliers[0]?._id || "",
      storeId: stores.find((store) => store.storeType === "STORE")?._id || "",
      expectedDeliveryDate: "",
    });
  };

  const createOrder = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await inventoryService.createPurchaseOrder({
        requisitionId: convert._id,
        supplierId: convertForm.supplierId,
        storeId: convertForm.storeId,
        expectedDeliveryDate: convertForm.expectedDeliveryDate || undefined,
        status: "PENDING_APPROVAL",
        items: convert.items.map((line) => ({
          itemId: line.itemId?._id || line.itemId,
          quantity: line.approvedQuantity || line.quantity,
          unit: line.unit,
          unitPrice: line.estimatedUnitCost || 0,
        })),
      });
      toast.success("Purchase order created");
      setConvert(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create purchase order");
    } finally {
      setSaving(false);
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading requisitions" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Purchase Requisitions"
        subtitle="Departments request, managers approve, and approved requests become purchase orders."
        icon="📝"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED", "CONVERTED_TO_PURCHASE_ORDER"].map((row) => (
                <option key={row} value={row}>{titleCase(row)}</option>
              ))}
            </select>
            {hasPermission("inventory.purchase.create") && <Button onClick={() => setOpen(true)}>+ New requisition</Button>}
          </>
        }
      />

      <Card>
        <DataTable
          columns={[
            { key: "number", label: "Requisition", render: (row) => <div><p className="font-semibold">{row.requisitionNumber}</p><p className="text-[11px] text-slate-400">{titleCase(row.department)}</p></div> },
            { key: "items", label: "Items", align: "right", render: (row) => row.items.length },
            { key: "requested", label: "Requested by", render: (row) => (row.requestedBy ? `${row.requestedBy.firstName} ${row.requestedBy.lastName}` : "—") },
            { key: "required", label: "Required", render: (row) => shortDate(row.requiredDate) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="flex justify-end gap-3">
                  {row.status === "SUBMITTED" && hasPermission("inventory.purchase.approve") && (
                    <>
                      <button type="button" onClick={() => approve(row)} className="text-xs text-emerald-600 hover:underline">Approve</button>
                      <button type="button" onClick={() => reject(row)} className="text-xs text-rose-600 hover:underline">Reject</button>
                    </>
                  )}
                  {row.status === "APPROVED" && hasPermission("inventory.purchase.create") && (
                    <button type="button" onClick={() => openConvert(row)} className="text-xs text-emerald-600 hover:underline">Create PO</button>
                  )}
                </div>
              ),
            },
          ]}
          rows={rows}
          empty="No requisitions yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New purchase requisition" width="max-w-3xl">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Department" required>
              <select className={inputClass} value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}>
                {DEPARTMENTS.map((row) => <option key={row} value={row}>{titleCase(row)}</option>)}
              </select>
            </Field>
            <Field label="Required date"><input type="date" className={inputClass} value={form.requiredDate} onChange={(event) => setForm({ ...form, requiredDate: event.target.value })} /></Field>
          </div>
          <Field label="Reason"><input className={inputClass} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></Field>
          <LineItemsEditor
            items={form.lines}
            availableItems={items}
            onChange={(lines) => setForm({ ...form, lines })}
            showPrice
            priceKey="unitPrice"
          />
          <Field label="Notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Submitting…" : "Submit requisition"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(convert)} onClose={() => setConvert(null)} title="Convert to purchase order" subtitle={convert?.requisitionNumber} width="max-w-2xl">
        {convert && (
          <form onSubmit={createOrder} className="space-y-4">
            <Field label="Supplier" required>
              <select required className={inputClass} value={convertForm.supplierId} onChange={(event) => setConvertForm({ ...convertForm, supplierId: event.target.value })}>
                <option value="">Select supplier</option>
                {suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
              </select>
            </Field>
            <Field label="Receiving store" required>
              <select required className={inputClass} value={convertForm.storeId} onChange={(event) => setConvertForm({ ...convertForm, storeId: event.target.value })}>
                <option value="">Select store</option>
                {stores.filter((store) => store.storeType === "STORE").map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
              </select>
            </Field>
            <Field label="Expected delivery"><input type="date" className={inputClass} value={convertForm.expectedDeliveryDate} onChange={(event) => setConvertForm({ ...convertForm, expectedDeliveryDate: event.target.value })} /></Field>
            <div className="bg-slate-50 rounded-lg p-3 text-sm">
              {convert.items.map((line) => (
                <div key={line._id} className="flex justify-between py-1">
                  <span>{line.name}</span>
                  <span>{line.approvedQuantity || line.quantity} {line.unit} × {money(line.estimatedUnitCost)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="secondary" onClick={() => setConvert(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>Create purchase order</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
