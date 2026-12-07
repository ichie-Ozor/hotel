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
  Modal,
  PageHeader,
  SectionTitle,
  Spinner,
  StatusBadge,
  inputClass,
  money,
  shortDate,
} from "./ui";

const emptyForm = {
  name: "",
  code: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  taxIdentificationNumber: "",
  paymentTerms: "",
  notes: "",
  suppliedCategories: "",
};

export default function InventorySuppliers() {
  const { hasPermission } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [detail, setDetail] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getSuppliers({ search: search || undefined });
      setSuppliers(data?.suppliers || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load suppliers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search]);

  const openDetail = async (supplier) => {
    try {
      setDetail(await inventoryService.getSupplier(supplier._id));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load supplier profile");
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (supplier) => {
    setEditing(supplier);
    setForm({
      name: supplier.name || "",
      code: supplier.code || "",
      contactPerson: supplier.contactPerson || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      taxIdentificationNumber: supplier.taxIdentificationNumber || "",
      paymentTerms: supplier.paymentTerms || "",
      notes: supplier.notes || "",
      suppliedCategories: (supplier.suppliedCategories || []).join(", "),
    });
    setOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        suppliedCategories: form.suppliedCategories
          ? form.suppliedCategories.split(",").map((row) => row.trim()).filter(Boolean)
          : [],
      };
      if (editing) {
        await inventoryService.updateSupplier(editing._id, payload);
        toast.success("Supplier updated");
      } else {
        await inventoryService.createSupplier(payload);
        toast.success("Supplier created");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save supplier");
    }
  };

  if (loading && suppliers.length === 0) return <Spinner label="Loading suppliers" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Suppliers"
        subtitle="Purchase history, outstanding purchase orders and payment terms in one profile."
        icon="🤝"
        actions={
          hasPermission("inventory.suppliers.manage") && (
            <Button onClick={openCreate}>+ New supplier</Button>
          )
        }
      />

      <Card className="p-3 mb-4">
        <input className={inputClass} placeholder="Search name, code, contact or phone…" value={search} onChange={(event) => setSearch(event.target.value)} />
      </Card>

      <Card>
        <DataTable
          columns={[
            {
              key: "name",
              label: "Supplier",
              render: (row) => (
                <button type="button" onClick={() => openDetail(row)} className="text-left">
                  <p className="font-semibold text-slate-800 hover:text-emerald-600">{row.name}</p>
                  <p className="text-[11px] text-slate-400">{row.code} · {row.contactPerson || "No contact"}</p>
                </button>
              ),
            },
            { key: "phone", label: "Phone", render: (row) => row.phone || "—" },
            { key: "email", label: "Email", render: (row) => row.email || "—" },
            { key: "terms", label: "Payment terms", render: (row) => row.paymentTerms || "—" },
            { key: "status", label: "Status", align: "center", render: (row) => <Badge tone={row.isActive ? "emerald" : "slate"}>{row.isActive ? "Active" : "Inactive"}</Badge> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => openDetail(row)} className="text-xs text-emerald-600 hover:underline">Profile</button>
                  {hasPermission("inventory.suppliers.manage") && (
                    <button type="button" onClick={() => openEdit(row)} className="text-xs text-slate-500 hover:underline">Edit</button>
                  )}
                </div>
              ),
            },
          ]}
          rows={suppliers}
          empty="No suppliers yet. Add suppliers before raising purchase orders."
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.name}` : "New supplier"} width="max-w-2xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Supplier name" required><input required className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Supplier code" hint="Leave blank to generate"><input className={inputClass} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} disabled={Boolean(editing)} /></Field>
            <Field label="Contact person"><input className={inputClass} value={form.contactPerson} onChange={(event) => setForm({ ...form, contactPerson: event.target.value })} /></Field>
            <Field label="Phone"><input className={inputClass} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field>
            <Field label="Email"><input type="email" className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
            <Field label="Tax identification number"><input className={inputClass} value={form.taxIdentificationNumber} onChange={(event) => setForm({ ...form, taxIdentificationNumber: event.target.value })} /></Field>
            <Field label="Payment terms"><input className={inputClass} value={form.paymentTerms} onChange={(event) => setForm({ ...form, paymentTerms: event.target.value })} placeholder="e.g. 30 days" /></Field>
            <Field label="Supplied categories" hint="Comma separated"><input className={inputClass} value={form.suppliedCategories} onChange={(event) => setForm({ ...form, suppliedCategories: event.target.value })} /></Field>
          </div>
          <Field label="Address"><textarea rows="2" className={inputClass} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></Field>
          <Field label="Notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save supplier</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.supplier?.name || "Supplier"} subtitle={detail?.supplier?.code} width="max-w-4xl">
        {!detail ? null : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-slate-50 rounded-lg p-3"><p className="text-[11px] uppercase text-slate-400">Purchase orders</p><p className="font-bold text-lg">{detail.stats.purchaseOrders}</p></div>
              <div className="bg-slate-50 rounded-lg p-3"><p className="text-[11px] uppercase text-slate-400">Purchase value</p><p className="font-bold text-lg">{money(detail.stats.purchaseValue)}</p></div>
              <div className="bg-slate-50 rounded-lg p-3"><p className="text-[11px] uppercase text-slate-400">Received value</p><p className="font-bold text-lg">{money(detail.stats.receivedValue)}</p></div>
              <div className="bg-slate-50 rounded-lg p-3"><p className="text-[11px] uppercase text-slate-400">Outstanding orders</p><p className="font-bold text-lg">{detail.stats.outstandingOrders}</p></div>
            </div>

            <div>
              <SectionTitle>Contact</SectionTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-600">
                <p>Contact: {detail.supplier.contactPerson || "—"}</p>
                <p>Phone: {detail.supplier.phone || "—"}</p>
                <p>Email: {detail.supplier.email || "—"}</p>
                <p>Address: {detail.supplier.address || "—"}</p>
                <p>Terms: {detail.supplier.paymentTerms || "—"}</p>
                <p>Tax ID: {detail.supplier.taxIdentificationNumber || "—"}</p>
              </div>
            </div>

            <div>
              <SectionTitle>Purchase orders</SectionTitle>
              <DataTable
                columns={[
                  { key: "poNumber", label: "PO" },
                  { key: "date", label: "Date", render: (row) => shortDate(row.purchaseDate) },
                  { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
                  { key: "total", label: "Total", align: "right", render: (row) => money(row.totalAmount) },
                ]}
                rows={detail.orders}
                empty="No purchase orders for this supplier yet."
              />
            </div>

            <div>
              <SectionTitle>Goods received</SectionTitle>
              <DataTable
                columns={[
                  { key: "grnNumber", label: "GRN" },
                  { key: "date", label: "Received", render: (row) => shortDate(row.receivedDate) },
                  { key: "lines", label: "Lines", align: "right", render: (row) => row.items.length },
                ]}
                rows={detail.grns}
                empty="No goods received from this supplier yet."
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
