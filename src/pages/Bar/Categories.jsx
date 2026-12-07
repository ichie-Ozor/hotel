import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Plus, Wine, Martini, Pencil, Trash2, Tags } from "lucide-react";
import { barCategoryService } from "../../services/barService";
import {
  PageHeader,
  Modal,
  Field,
  inputClass,
  primaryButton,
  secondaryButton,
  EmptyState,
} from "./utilities/ui";

const EMPTY = { name: "", description: "", isAlcoholic: false, sortOrder: 0 };

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setCategories(await barCategoryService.list({ includeInactive: "true" }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("Category name is required");
    setSaving(true);
    try {
      if (editing) await barCategoryService.update(editing._id, form);
      else await barCategoryService.create(form);
      toast.success(editing ? "Category updated" : "Category created");
      setOpen(false);
      setEditing(null);
      setForm(EMPTY);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category) => {
    if (!window.confirm(`Deactivate ${category.name}?`)) return;
    try {
      await barCategoryService.remove(category._id);
      toast.success("Category deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not deactivate category");
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading categories...</div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Beverage Categories"
        subtitle="Group the menu and distinguish alcoholic from non-alcoholic drinks"
        actions={
          <button
            onClick={() => {
              setEditing(null);
              setForm(EMPTY);
              setOpen(true);
            }}
            className={primaryButton}
          >
            <Plus size={16} /> New category
          </button>
        }
      />

      {categories.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<Tags size={26} />}
            title="No categories yet"
            description="Create categories such as Beer, Wine, Spirits, Cocktails and Soft Drinks."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {categories.map((category, index) => (
            <motion.div
              key={category._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className={`bg-white rounded-2xl border p-4 shadow-sm ${
                category.isActive ? "border-slate-200" : "border-slate-100 opacity-70"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      category.isAlcoholic
                        ? "bg-amber-50 text-amber-600"
                        : "bg-emerald-50 text-emerald-600"
                    }`}
                  >
                    {category.isAlcoholic ? <Martini size={18} /> : <Wine size={18} />}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{category.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      {category.itemCount || 0} beverages ·{" "}
                      {category.isAlcoholic ? "Alcoholic" : "Non-alcoholic"}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border ${
                    category.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-50 text-slate-500 border-slate-200"
                  }`}
                >
                  {category.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500 min-h-8">
                {category.description || "No description"}
              </p>

              <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end gap-1">
                <button
                  onClick={() => {
                    setEditing(category);
                    setForm({
                      name: category.name,
                      description: category.description || "",
                      isAlcoholic: category.isAlcoholic,
                      sortOrder: category.sortOrder || 0,
                    });
                    setOpen(true);
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => remove(category)}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? `Edit ${editing.name}` : "New category"}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className={secondaryButton} onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="category-form"
              disabled={saving}
              className={primaryButton}
            >
              {saving ? "Saving..." : "Save category"}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={save} className="space-y-4">
          <Field label="Name">
            <input
              className={inputClass}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Cocktails"
            />
          </Field>
          <Field label="Description">
            <textarea
              className={inputClass}
              rows={3}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
            />
          </Field>
          <Field label="Sort order">
            <input
              type="number"
              className={inputClass}
              value={form.sortOrder}
              onChange={(event) =>
                setForm({ ...form, sortOrder: event.target.value })
              }
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isAlcoholic}
              onChange={(event) =>
                setForm({ ...form, isAlcoholic: event.target.checked })
              }
            />
            This category contains alcoholic beverages
          </label>
        </form>
      </Modal>
    </div>
  );
}
