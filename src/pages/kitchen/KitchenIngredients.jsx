import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiOutlinePencil, HiOutlinePlus, HiOutlineTrash } from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Spinner,
  StatCard,
  inputClass,
} from "./ui";

const UNITS = ["kg", "g", "litre", "ml", "piece", "pack", "bottle", "carton", "crate"];
const CATEGORIES = ["Grains", "Proteins", "Vegetables", "Fruits", "Dairy", "Oils & Fats", "Spices", "Beverages", "Other"];

const emptyForm = {
  name: "",
  sku: "",
  category: "Grains",
  unit: "kg",
  currentQuantity: 0,
  minimumStock: 0,
  costPerUnit: 0,
  supplier: "",
  storageLocation: "",
  expiryDate: "",
};

export default function KitchenIngredients() {
  const [ingredients, setIngredients] = useState([]);
  const [alerts, setAlerts] = useState({ lowStock: [], expiring: [] });
  const [filters, setFilters] = useState({ search: "", category: "", lowStock: false });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [movements, setMovements] = useState(null);

  const load = async () => {
    try {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.category) params.category = filters.category;
      if (filters.lowStock) params.lowStock = "true";
      const [items, alertData] = await Promise.all([
        kitchenService.getIngredients(params),
        kitchenService.getIngredientAlerts().catch(() => ({})),
      ]);
      setIngredients(items || []);
      setAlerts(alertData || {});
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load ingredients");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.search, filters.category, filters.lowStock]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      sku: item.sku || "",
      category: item.category,
      unit: item.unit,
      currentQuantity: item.currentQuantity,
      minimumStock: item.minimumStock,
      costPerUnit: item.costPerUnit || 0,
      supplier: item.supplier || "",
      storageLocation: item.storageLocation || "",
      expiryDate: item.expiryDate ? item.expiryDate.slice(0, 10) : "",
    });
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      currentQuantity: Number(form.currentQuantity) || 0,
      minimumStock: Number(form.minimumStock) || 0,
      costPerUnit: Number(form.costPerUnit) || 0,
      expiryDate: form.expiryDate || null,
    };
    try {
      if (editing) {
        await kitchenService.updateIngredient(editing._id, payload);
        toast.success("Ingredient updated");
      } else {
        await kitchenService.createIngredient(payload);
        toast.success("Ingredient created");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save ingredient");
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Deactivate ${item.name}?`)) return;
    try {
      await kitchenService.deleteIngredient(item._id);
      toast.success("Ingredient deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not deactivate ingredient");
    }
  };

  const openMovements = async (item) => {
    try {
      const data = await kitchenService.getIngredient(item._id);
      setMovements(data);
    } catch (error) {
      toast.error("Could not load stock movements");
    }
  };

  if (loading) return <Spinner label="Loading inventory" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Ingredient Inventory"
        subtitle="Shared hotel inventory · every change is written to the stock ledger"
        icon="🥕"
        actions={<Button onClick={openCreate}><HiOutlinePlus className="w-4 h-4" /> New ingredient</Button>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard label="Ingredients" value={ingredients.length} icon="🥕" tone="blue" index={0} />
        <StatCard label="Low stock" value={alerts.lowStock?.length || 0} icon="⚠️" tone="amber" index={1} />
        <StatCard label="Out of stock" value={alerts.outOfStockCount || 0} icon="🚫" tone="rose" index={2} />
        <StatCard label="Expiring (7d)" value={alerts.expiring?.length || 0} icon="⏳" tone="orange" index={3} />
      </div>

      <Card className="p-3 mb-4 flex flex-col sm:flex-row gap-2">
        <input className={inputClass} placeholder="Search name or SKU…" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
        <select className={`${inputClass} sm:max-w-xs`} value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600 px-2">
          <input type="checkbox" checked={filters.lowStock} onChange={(event) => setFilters({ ...filters, lowStock: event.target.checked })} />
          Low stock only
        </label>
      </Card>

      {ingredients.length === 0 ? (
        <Card><EmptyState icon="🥕" title="No ingredients" message="Add ingredients to track stock and recipe consumption." /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Ingredient</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-center">Stock</th>
                  <th className="px-4 py-3 text-center">Min</th>
                  <th className="px-4 py-3 text-right">Cost / unit</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ingredients.map((item, index) => {
                  const low = Number(item.currentQuantity) <= Number(item.minimumStock);
                  return (
                    <motion.tr
                      key={item._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.015 }}
                      className={`hover:bg-slate-50 ${low ? "bg-amber-50/40" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{item.name}</p>
                        <p className="text-[11px] text-slate-400">{item.sku || "No SKU"} · {item.storageLocation || "Store"}</p>
                      </td>
                      <td className="px-4 py-3"><Badge tone="slate">{item.category}</Badge></td>
                      <td className="px-4 py-3 text-center font-bold">{item.currentQuantity} {item.unit}</td>
                      <td className="px-4 py-3 text-center text-slate-500">{item.minimumStock} {item.unit}</td>
                      <td className="px-4 py-3 text-right">₦{(item.costPerUnit || 0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={item.currentQuantity <= 0 ? "rose" : low ? "amber" : "emerald"}>
                          {item.currentQuantity <= 0 ? "Out" : low ? "Low" : "OK"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button type="button" onClick={() => openMovements(item)} className="px-2 py-1 text-[11px] font-medium text-primary-600 hover:underline">Ledger</button>
                        <button type="button" onClick={() => openEdit(item)} className="p-2 text-slate-400 hover:text-primary-600"><HiOutlinePencil className="w-4 h-4" /></button>
                        <button type="button" onClick={() => remove(item)} className="p-2 text-slate-400 hover:text-rose-600"><HiOutlineTrash className="w-4 h-4" /></button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit ingredient" : "New ingredient"}>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Name" required><input className={inputClass} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="SKU"><input className={inputClass} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} /></Field>
            <Field label="Category" required>
              <select className={inputClass} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </Field>
            <Field label="Unit" required>
              <select className={inputClass} value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })}>
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>{unit}</option>
                ))}
              </select>
            </Field>
            <Field label="Current quantity" hint={editing ? "Changes are recorded as a ledger adjustment" : undefined}>
              <input type="number" step="0.01" min="0" className={inputClass} value={form.currentQuantity} onChange={(event) => setForm({ ...form, currentQuantity: event.target.value })} />
            </Field>
            <Field label="Minimum stock">
              <input type="number" step="0.01" min="0" className={inputClass} value={form.minimumStock} onChange={(event) => setForm({ ...form, minimumStock: event.target.value })} />
            </Field>
            <Field label="Cost per unit (₦)">
              <input type="number" step="0.01" min="0" className={inputClass} value={form.costPerUnit} onChange={(event) => setForm({ ...form, costPerUnit: event.target.value })} />
            </Field>
            <Field label="Expiry date">
              <input type="date" className={inputClass} value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} />
            </Field>
            <Field label="Supplier"><input className={inputClass} value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} /></Field>
            <Field label="Storage location"><input className={inputClass} value={form.storageLocation} onChange={(event) => setForm({ ...form, storageLocation: event.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save ingredient</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(movements)} onClose={() => setMovements(null)} title={`Stock ledger · ${movements?.ingredient?.name || ""}`} subtitle={`${movements?.ingredient?.currentQuantity || 0} ${movements?.ingredient?.unit || ""} on hand`}>
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-[11px] uppercase text-slate-500">
              <tr>
                <th className="py-2">When</th>
                <th className="py-2">Type</th>
                <th className="py-2 text-right">Change</th>
                <th className="py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(movements?.movements || []).map((movement) => (
                <tr key={movement._id}>
                  <td className="py-2 text-xs text-slate-500">{new Date(movement.createdAt).toLocaleString()}</td>
                  <td className="py-2"><Badge tone={movement.baseQuantity < 0 ? "rose" : "emerald"}>{movement.type}</Badge></td>
                  <td className={`py-2 text-right font-semibold ${movement.baseQuantity < 0 ? "text-rose-600" : "text-emerald-600"}`}>
                    {movement.baseQuantity > 0 ? "+" : ""}{movement.baseQuantity} {movement.baseUnit}
                  </td>
                  <td className="py-2 text-right text-slate-600">{movement.balanceAfter}</td>
                </tr>
              ))}
              {!movements?.movements?.length && (
                <tr><td colSpan="4" className="py-6 text-center text-slate-400">No stock movements yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
