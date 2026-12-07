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
  Spinner,
  inputClass,
} from "./ui";

export default function InventoryCategories() {
  const { hasPermission } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", code: "", parentId: "", description: "" });

  const load = async () => {
    try {
      setLoading(true);
      const rows = await inventoryService.getCategories({ activeOnly: "false" });
      setCategories(Array.isArray(rows) ? rows : []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const roots = categories.filter((row) => !row.parentId);

  const openCreate = (parentId = "") => {
    setEditing(null);
    setForm({ name: "", code: "", parentId, description: "" });
    setOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setForm({
      name: category.name || "",
      code: category.code || "",
      parentId: category.parentId?._id || "",
      description: category.description || "",
    });
    setOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      if (editing) {
        await inventoryService.updateCategory(editing._id, form);
        toast.success("Category updated");
      } else {
        await inventoryService.createCategory(form);
        toast.success("Category created");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save category");
    }
  };

  const deactivate = async (category) => {
    if (!window.confirm(`Deactivate ${category.name}?`)) return;
    try {
      await inventoryService.updateCategory(category._id, { isActive: false });
      toast.success("Category deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not deactivate category");
    }
  };

  if (loading) return <Spinner label="Loading categories" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Categories & Subcategories"
        subtitle="Organise every inventory item so reports, valuation and reorder rules stay meaningful."
        icon="🗂️"
        actions={
          hasPermission("inventory.categories.manage") && (
            <Button onClick={() => openCreate()}>+ New category</Button>
          )
        }
      />

      <Card>
        <DataTable
          columns={[
            {
              key: "name",
              label: "Category",
              render: (row) => (
                <div>
                  <p className="font-semibold text-slate-800">{row.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {row.code || "No code"} {row.parentId ? `· under ${row.parentId.name}` : "· top level"}
                  </p>
                </div>
              ),
            },
            { key: "items", label: "Items", align: "right", render: (row) => row.itemCount || 0 },
            { key: "status", label: "Status", align: "center", render: (row) => <Badge tone={row.isActive ? "emerald" : "slate"}>{row.isActive ? "Active" : "Inactive"}</Badge> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) =>
                hasPermission("inventory.categories.manage") && (
                  <div className="flex justify-end gap-3">
                    {!row.parentId?.name && (
                      <button type="button" onClick={() => openCreate(row._id)} className="text-xs text-emerald-600 hover:underline">Add subcategory</button>
                    )}
                    <button type="button" onClick={() => openEdit(row)} className="text-xs text-slate-500 hover:underline">Edit</button>
                    {row.isActive && (
                      <button type="button" onClick={() => deactivate(row)} className="text-xs text-rose-600 hover:underline">Deactivate</button>
                    )}
                  </div>
                ),
            },
          ]}
          rows={categories}
          empty="No categories yet. Create categories such as Food, Beverage, Housekeeping or Maintenance."
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.name}` : "New category"} width="max-w-xl">
        <form onSubmit={save} className="space-y-4">
          <Field label="Name" required><input required className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
          <Field label="Code"><input className={inputClass} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="e.g. FOOD" /></Field>
          {!editing && (
            <Field label="Parent category" hint="Leave empty for a top-level category">
              <select className={inputClass} value={form.parentId} onChange={(event) => setForm({ ...form, parentId: event.target.value })}>
                <option value="">Top level</option>
                {roots.map((root) => <option key={root._id} value={root._id}>{root.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Description"><textarea rows="2" className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save category</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
