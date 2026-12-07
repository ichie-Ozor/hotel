import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Wine,
  Martini,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { barCategoryService, barMenuService } from "../../services/barService";
import {
  PageHeader,
  StatusPill,
  EmptyState,
  money,
  primaryButton,
  secondaryButton,
  inputClass,
} from "./utilities/ui";

export default function Menu() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [alcoholic, setAlcoholic] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [itemData, categoryData] = await Promise.all([
        barMenuService.list({ includeInactive: "true" }),
        barCategoryService.list({ includeInactive: "true" }),
      ]);
      setItems(itemData || []);
      setCategories(categoryData || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load the bar menu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchesSearch = item.name
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const itemCategoryId =
          typeof item.categoryId === "object" ? item.categoryId?._id : item.categoryId;
        const matchesCategory = !categoryId || itemCategoryId === categoryId;
        const matchesAlcohol =
          !alcoholic ||
          (alcoholic === "alcoholic" ? item.isAlcoholic : !item.isAlcoholic);
        return matchesSearch && matchesCategory && matchesAlcohol;
      }),
    [items, search, categoryId, alcoholic],
  );

  const toggleAvailability = async (item, next) => {
    try {
      const updated = await barMenuService.setAvailability(item._id, next);
      setItems((current) =>
        current.map((entry) => (entry._id === item._id ? updated : entry)),
      );
      toast.success(next ? `${item.name} is available` : `${item.name} is unavailable`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update availability");
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Deactivate ${item.name}? Existing orders keep their price.`))
      return;
    try {
      await barMenuService.remove(item._id);
      toast.success("Menu item deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not deactivate item");
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading bar menu...</div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Beverage Menu"
        subtitle="Every sellable drink, its pour size, pricing and stock link"
        actions={
          <>
            <Link to="/bar/categories" className={secondaryButton}>
              Categories
            </Link>
            <button className={secondaryButton} onClick={load}>
              <RefreshCw size={15} /> Refresh
            </button>
            <Link to="/bar/menu/new" className={primaryButton}>
              <Plus size={16} /> New beverage
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["Beverages", items.length],
          ["Available", items.filter((item) => item.isAvailable && item.isActive).length],
          ["Alcoholic", items.filter((item) => item.isAlcoholic).length],
          ["Categories", categories.length],
        ].map(([label, value]) => (
          <div key={label} className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-56">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Search beverages..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <select
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </select>
        <select
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
          value={alcoholic}
          onChange={(event) => setAlcoholic(event.target.value)}
        >
          <option value="">Alcoholic & soft</option>
          <option value="alcoholic">Alcoholic only</option>
          <option value="soft">Non-alcoholic only</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<Wine size={26} />}
            title="No beverages found"
            description="Add your first beverage or adjust the filters."
            action={
              <Link to="/bar/menu/new" className={primaryButton}>
                <Plus size={16} /> Add beverage
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((item, index) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.025 }}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-amber-600">
                    {item.isAlcoholic ? <Martini size={18} /> : <Wine size={18} />}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 leading-tight">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {typeof item.categoryId === "object"
                        ? item.categoryId?.name
                        : "Uncategorised"}
                      {item.isAlcoholic ? ` · ${item.alcoholPercentage || 0}% ABV` : ""}
                    </p>
                  </div>
                </div>
                {item.isFeatured && (
                  <Sparkles size={14} className="text-amber-500" />
                )}
              </div>

              <p className="mt-2 text-xs text-slate-500 line-clamp-2 min-h-8">
                {item.description || "No description"}
              </p>

              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {money(item.sellingPrice)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.servingFormats?.length > 1
                      ? `${item.servingFormats.length} serving options`
                      : `${item.servingSize ? `${item.servingSize}ml · ` : ""}${item.unit}`}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusPill
                    status={item.isAvailable ? "APPROVED" : "REJECTED"}
                    className="!text-[10px]"
                  />
                  <span className="text-[10px] text-slate-400">
                    {item.stockItemId?.name
                      ? `Stock: ${item.stockItemId.currentQuantity ?? 0} ${item.stockItemId.unit || ""}`
                      : "No stock link"}
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(item.isAvailable)}
                    onChange={(event) => toggleAvailability(item, event.target.checked)}
                  />
                  Available
                </label>
                <div className="flex gap-1">
                  <button
                    onClick={() => navigate(`/bar/menu/${item._id}`)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => remove(item)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                    title="Deactivate"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
