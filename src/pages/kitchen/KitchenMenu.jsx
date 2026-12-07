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
  inputClass,
} from "./ui";

const CATEGORIES = ["Breakfast", "Main Course", "Appetizer", "Dessert", "Snack", "Beverage", "Side"];

const emptyForm = {
  name: "",
  description: "",
  category: "Main Course",
  sellingPrice: 0,
  estimatedPreparationMinutes: 15,
  stationId: "",
  recipeId: "",
  allergens: "",
  dietaryTags: "",
  isAvailable: true,
};

export default function KitchenMenu() {
  const [items, setItems] = useState([]);
  const [stations, setStations] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "" });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.category) params.category = filters.category;
      const [menu, stationList, recipeList, categoryList] = await Promise.all([
        kitchenService.getMenu(params),
        kitchenService.getStations().catch(() => []),
        kitchenService.getRecipes().catch(() => []),
        kitchenService.getMenuCategories().catch(() => []),
      ]);
      setItems(menu || []);
      setStations(stationList || []);
      setRecipes(recipeList || []);
      setCategories(categoryList || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load menu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.search, filters.category]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, stationId: stations[0]?._id || "" });
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description || "",
      category: item.category || "Main Course",
      sellingPrice: item.sellingPrice || 0,
      estimatedPreparationMinutes: item.estimatedPreparationMinutes || 15,
      stationId: item.stationId?._id || item.stationId || "",
      recipeId: item.recipeId?._id || item.recipeId || "",
      allergens: (item.allergens || []).join(", "),
      dietaryTags: (item.dietaryTags || []).join(", "),
      isAvailable: item.isAvailable !== false,
    });
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      sellingPrice: Number(form.sellingPrice) || 0,
      estimatedPreparationMinutes: Number(form.estimatedPreparationMinutes) || 15,
      recipeId: form.recipeId || "",
      allergens: form.allergens.split(",").map((value) => value.trim()).filter(Boolean),
      dietaryTags: form.dietaryTags.split(",").map((value) => value.trim()).filter(Boolean),
    };
    try {
      if (editing) {
        await kitchenService.updateMenuItem(editing._id, payload);
        toast.success("Menu item updated");
      } else {
        await kitchenService.createMenuItem(payload);
        toast.success("Menu item created");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save menu item");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item) => {
    try {
      await kitchenService.setMenuAvailability(item._id, !item.isAvailable);
      setItems((current) =>
        current.map((row) =>
          row._id === item._id ? { ...row, isAvailable: !item.isAvailable } : row,
        ),
      );
      toast.success(`Marked ${!item.isAvailable ? "available" : "unavailable"}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update availability");
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Deactivate ${item.name}?`)) return;
    try {
      await kitchenService.deleteMenuItem(item._id);
      toast.success("Menu item deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not deactivate item");
    }
  };

  if (loading) return <Spinner label="Loading menu" />;

  const categoryOptions = [...new Set([...CATEGORIES, ...categories])];

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Kitchen Menu"
        subtitle="Operational availability, station routing and allergen information"
        icon="🍽️"
        actions={<Button onClick={openCreate}><HiOutlinePlus className="w-4 h-4" /> New menu item</Button>}
      />

      <Card className="p-3 mb-4 flex flex-col sm:flex-row gap-2">
        <input
          className={inputClass}
          placeholder="Search menu…"
          value={filters.search}
          onChange={(event) => setFilters({ ...filters, search: event.target.value })}
        />
        <select
          className={`${inputClass} sm:max-w-xs`}
          value={filters.category}
          onChange={(event) => setFilters({ ...filters, category: event.target.value })}
        >
          <option value="">All categories</option>
          {categoryOptions.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </Card>

      {items.length === 0 ? (
        <Card><EmptyState icon="🍽️" title="No menu items" message="Add dishes so the kitchen can receive and prepare orders." /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Station</th>
                  <th className="px-4 py-3 text-center">Prep</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-center">Availability</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, index) => (
                  <motion.tr
                    key={item._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.02 }}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{item.name}</p>
                      {item.allergens?.length > 0 && (
                        <p className="text-[11px] text-rose-600">⚠ {item.allergens.join(", ")}</p>
                      )}
                      {item.recipeId && (
                        <p className="text-[11px] text-emerald-600">Recipe linked · v{item.recipeId.version}</p>
                      )}
                    </td>
                    <td className="px-4 py-3"><Badge tone="slate">{item.category}</Badge></td>
                    <td className="px-4 py-3 text-slate-600">{item.stationId?.name || "—"}</td>
                    <td className="px-4 py-3 text-center text-slate-500">{item.estimatedPreparationMinutes}m</td>
                    <td className="px-4 py-3 text-right font-semibold">₦{(item.sellingPrice || 0).toLocaleString()}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggle(item)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          item.isAvailable
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {item.isAvailable ? "Available" : "Unavailable"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => openEdit(item)} className="p-2 text-slate-400 hover:text-primary-600">
                        <HiOutlinePencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => remove(item)} className="p-2 text-slate-400 hover:text-rose-600">
                        <HiOutlineTrash className="w-4 h-4" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit menu item" : "New menu item"} width="max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Item name" required>
              <input className={inputClass} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Category" required>
              <select className={inputClass} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={2} className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </Field>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Price (₦)" required>
              <input type="number" min="0" step="0.01" className={inputClass} value={form.sellingPrice} onChange={(event) => setForm({ ...form, sellingPrice: event.target.value })} />
            </Field>
            <Field label="Prep minutes">
              <input type="number" min="1" className={inputClass} value={form.estimatedPreparationMinutes} onChange={(event) => setForm({ ...form, estimatedPreparationMinutes: event.target.value })} />
            </Field>
            <Field label="Station" required>
              <select className={inputClass} required value={form.stationId} onChange={(event) => setForm({ ...form, stationId: event.target.value })}>
                <option value="">Select…</option>
                {stations.map((station) => (
                  <option key={station._id} value={station._id}>{station.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Recipe">
              <select className={inputClass} value={form.recipeId} onChange={(event) => setForm({ ...form, recipeId: event.target.value })}>
                <option value="">None</option>
                {recipes.map((recipe) => (
                  <option key={recipe._id} value={recipe._id}>
                    {recipe.name} (v{recipe.version})
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Allergens" hint="Comma separated">
              <input className={inputClass} value={form.allergens} onChange={(event) => setForm({ ...form, allergens: event.target.value })} placeholder="Peanuts, Dairy" />
            </Field>
            <Field label="Dietary tags" hint="Comma separated">
              <input className={inputClass} value={form.dietaryTags} onChange={(event) => setForm({ ...form, dietaryTags: event.target.value })} placeholder="VEGAN, HALAL" />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={form.isAvailable} onChange={(event) => setForm({ ...form, isAvailable: event.target.checked })} />
            Available for ordering
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save item"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
