import React, { useState, useEffect } from "react";
import { menuService } from "../../services/restaurantService";
import StatusBadge from "./utilities/statusBadge";

export default function Menu() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeTab, setActiveTab] = useState("items");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
    load();
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading menu...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Menu Management</h2>
        <button className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg font-semibold">
          + Add New
        </button>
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
    </div>
  );
}
