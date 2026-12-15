import React, { useState, useEffect } from "react";
import { menuService } from "../../services/restaurantService";
import StatusBadge from "./utilities/statusBadge";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const emptyForm = () => ({
  name: "",
  categoryId: "",
  sellingPrice: "",
  description: "",
});

export default function Menu() {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("restaurant.menu.create");
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeTab, setActiveTab] = useState("items");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [cats, its] = await Promise.all([
        menuService.getCategories(),
        menuService.getMenuItems(),
      ]);
      setCategories(cats);
      setItems(its);
    } catch (err) {
      console.error("Menu load failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("Item name is required");
    if (!form.categoryId) return toast.error("Category is required");
    if (!form.sellingPrice) return toast.error("Selling price is required");

    setSaving(true);
    try {
      await menuService.createMenuItem({
        name: form.name.trim(),
        categoryId: form.categoryId,
        sellingPrice: Number(form.sellingPrice),
        description: form.description,
      });
      toast.success("Menu item added");
      setShowForm(false);
      setForm(emptyForm());
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add menu item");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading menu...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Menu Management</h2>
        {canCreate && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg font-semibold"
          >
            + Add New
          </button>
        )}
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab("items")}
          className={`px-4 py-2 font-medium border-b-2 ${activeTab === "items" ? "border-sky-600 text-sky-600" : "border-transparent text-slate-600"}`}
        >
          Menu Items ({items.length})
        </button>
        <button
          onClick={() => setActiveTab("categories")}
          className={`px-4 py-2 font-medium border-b-2 ${activeTab === "categories" ? "border-sky-600 text-sky-600" : "border-transparent text-slate-600"}`}
        >
          Categories ({categories.length})
        </button>
      </div>

      {activeTab === "items" ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left">Name</th>
                <th className="px-6 py-3 text-left">Category</th>
                <th className="px-6 py-3 text-right">Price</th>
                <th className="px-6 py-3 text-center">Available</th>
                <th className="px-6 py-3 text-center">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-800">
                    {item.name}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {categories.find((c) => c._id === item.categoryId)?.name ||
                      "-"}
                  </td>
                  <td className="px-6 py-4 text-right font-semibold">
                    ₦{item.sellingPrice.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <StatusBadge
                      status={item.isAvailable ? "AVAILABLE" : "UNAVAILABLE"}
                      type="availability"
                    />
                  </td>
                  <td className="px-6 py-4 text-center">
                    <StatusBadge
                      status={item.isActive ? "ACTIVE" : "INACTIVE"}
                      type="active"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"
            >
              <h3 className="font-semibold text-slate-800">{cat.name}</h3>
              <p className="text-sm text-slate-500 mt-1">
                {cat.description || "No description"}
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {items.filter((i) => i.categoryId === cat._id).length} items
              </p>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">
                New Menu Item
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <label className="block text-sm text-slate-600">
              Name *
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                placeholder="Jollof rice"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-slate-600">
                Category *
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-600">
                Price *
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={(e) =>
                    setForm({ ...form, sellingPrice: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
            </div>

            <label className="block text-sm text-slate-600">
              Description
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                rows={2}
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg"
            >
              {saving ? "Saving..." : "Add item"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
