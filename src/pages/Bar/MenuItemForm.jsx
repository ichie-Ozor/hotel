import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import {
  barCategoryService,
  barMenuService,
  barRecipeService,
  barStockService,
} from "../../services/barService";
import {
  PageHeader,
  Field,
  inputClass,
  primaryButton,
  secondaryButton,
} from "./utilities/ui";

const UNITS = [
  "BOTTLE",
  "CAN",
  "GLASS",
  "SHOT",
  "PEG",
  "POUR",
  "PORTION",
  "ML",
  "LITRE",
  "PACK",
  "CRATE",
  "CARTON",
];

const EMPTY = {
  name: "",
  description: "",
  categoryId: "",
  image: "",
  sellingPrice: "",
  costPrice: 0,
  unit: "GLASS",
  servingSize: 0,
  servingFormats: [],
  stockItemId: "",
  recipeId: "",
  isAlcoholic: false,
  alcoholPercentage: 0,
  isAvailable: true,
  isFeatured: false,
  taxable: true,
  taxRate: 7.5,
  estimatedPreparationMinutes: 3,
  modifierIds: [],
};

export default function MenuItemForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [stock, setStock] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [modifiers, setModifiers] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [categoryData, stockData, recipeData, modifierData] =
          await Promise.all([
            barCategoryService.list(),
            barStockService.list(),
            barRecipeService.list(),
            barMenuService.modifiers(),
          ]);
        setCategories(categoryData || []);
        setStock(stockData || []);
        setRecipes(recipeData || []);
        setModifiers(modifierData || []);

        if (isEdit) {
          const item = await barMenuService.get(id);
          setForm({
            ...EMPTY,
            ...item,
            categoryId:
              typeof item.categoryId === "object"
                ? item.categoryId?._id
                : item.categoryId || "",
            stockItemId: item.stockItemId?._id || item.stockItemId || "",
            recipeId: item.recipeId?._id || item.recipeId || "",
            modifierIds: (item.modifierIds || []).map((modifier) =>
              typeof modifier === "object" ? modifier._id : modifier,
            ),
            servingFormats: item.servingFormats || [],
          });
        }
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load form data");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("Beverage name is required");
    if (!form.categoryId) return toast.error("Choose a category");
    if (form.sellingPrice === "" || Number(form.sellingPrice) < 0)
      return toast.error("Enter a valid selling price");

    setSaving(true);
    try {
      const payload = {
        ...form,
        sellingPrice: Number(form.sellingPrice),
        costPrice: Number(form.costPrice) || 0,
        servingSize: Number(form.servingSize) || 0,
        alcoholPercentage: Number(form.alcoholPercentage) || 0,
        taxRate: Number(form.taxRate) || 0,
        estimatedPreparationMinutes: Number(form.estimatedPreparationMinutes) || 3,
        servingFormats: form.servingFormats.map((format) => ({
          label: format.label,
          servingUnit: format.servingUnit,
          servingSize: Number(format.servingSize) || 0,
          price: Number(format.price) || 0,
        })),
        stockItemId: form.stockItemId || undefined,
        recipeId: form.recipeId || undefined,
      };
      if (isEdit) {
        await barMenuService.update(id, payload);
        toast.success("Beverage updated");
      } else {
        await barMenuService.create(payload);
        toast.success("Beverage created");
      }
      navigate("/bar/menu");
    } catch (error) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const updateFormat = (index, patch) =>
    setForm((current) => ({
      ...current,
      servingFormats: current.servingFormats.map((format, formatIndex) =>
        formatIndex === index ? { ...format, ...patch } : format,
      ),
    }));

  if (loading)
    return <div className="p-8 text-slate-500">Loading beverage...</div>;

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title={isEdit ? "Edit beverage" : "New beverage"}
        subtitle="Prices and pour sizes here drive the POS and stock deduction"
        actions={
          <Link to="/bar/menu" className={secondaryButton}>
            <ArrowLeft size={15} /> Back to menu
          </Link>
        }
      />

      <form onSubmit={submit} className="space-y-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-semibold text-slate-800">Beverage details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Name">
              <input
                className={inputClass}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Mojito"
              />
            </Field>
            <Field label="Category">
              <select
                className={inputClass}
                value={form.categoryId}
                onChange={(event) => {
                  const category = categories.find(
                    (candidate) => candidate._id === event.target.value,
                  );
                  setForm({
                    ...form,
                    categoryId: event.target.value,
                    isAlcoholic: category ? category.isAlcoholic : form.isAlcoholic,
                  });
                }}
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description">
              <textarea
                className={inputClass}
                rows={2}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </Field>
            <Field label="Image URL (optional)">
              <input
                className={inputClass}
                value={form.image}
                onChange={(event) => setForm({ ...form, image: event.target.value })}
              />
            </Field>
            <Field label="Selling price">
              <input
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                value={form.sellingPrice}
                onChange={(event) =>
                  setForm({ ...form, sellingPrice: event.target.value })
                }
              />
            </Field>
            <Field label="Cost price">
              <input
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                value={form.costPrice}
                onChange={(event) => setForm({ ...form, costPrice: event.target.value })}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Default unit">
              <select
                className={inputClass}
                value={form.unit}
                onChange={(event) => setForm({ ...form, unit: event.target.value })}
              >
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Serving size (ml)">
              <input
                type="number"
                min="0"
                className={inputClass}
                value={form.servingSize}
                onChange={(event) =>
                  setForm({ ...form, servingSize: event.target.value })
                }
              />
            </Field>
            <Field label="Prep time (min)">
              <input
                type="number"
                min="0"
                className={inputClass}
                value={form.estimatedPreparationMinutes}
                onChange={(event) =>
                  setForm({
                    ...form,
                    estimatedPreparationMinutes: event.target.value,
                  })
                }
              />
            </Field>
            <Field label="Tax rate (%)">
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                className={inputClass}
                value={form.taxRate}
                onChange={(event) => setForm({ ...form, taxRate: event.target.value })}
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-5 text-sm text-slate-700">
            {[
              ["isAlcoholic", "Alcoholic beverage"],
              ["isAvailable", "Available for ordering"],
              ["isFeatured", "Featured in POS"],
              ["taxable", "Taxable"],
            ].map(([field, label]) => (
              <label key={field} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(form[field])}
                  onChange={(event) =>
                    setForm({ ...form, [field]: event.target.checked })
                  }
                />
                {label}
              </label>
            ))}
          </div>

          {form.isAlcoholic && (
            <Field label="Alcohol percentage (ABV)">
              <input
                type="number"
                min="0"
                max="100"
                className={inputClass}
                value={form.alcoholPercentage}
                onChange={(event) =>
                  setForm({ ...form, alcoholPercentage: event.target.value })
                }
              />
            </Field>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">Serving formats</h3>
              <p className="text-xs text-slate-500">
                Sell the same bottle as shots, doubles or a full bottle.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  servingFormats: [
                    ...form.servingFormats,
                    { label: "", servingUnit: "SHOT", servingSize: 0, price: 0 },
                  ],
                })
              }
              className={secondaryButton}
            >
              <Plus size={14} /> Add format
            </button>
          </div>

          {form.servingFormats.length === 0 ? (
            <p className="text-sm text-slate-500">
              No formats yet — the default price above will be used.
            </p>
          ) : (
            <div className="space-y-2">
              {form.servingFormats.map((format, index) => (
                <div
                  key={index}
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end border border-slate-200 rounded-xl p-3"
                >
                  <Field label="Label">
                    <input
                      className={inputClass}
                      value={format.label}
                      onChange={(event) =>
                        updateFormat(index, { label: event.target.value })
                      }
                      placeholder="Single shot"
                    />
                  </Field>
                  <Field label="Unit">
                    <select
                      className={inputClass}
                      value={format.servingUnit}
                      onChange={(event) =>
                        updateFormat(index, { servingUnit: event.target.value })
                      }
                    >
                      {UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Size (ml)">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={format.servingSize}
                      onChange={(event) =>
                        updateFormat(index, { servingSize: event.target.value })
                      }
                    />
                  </Field>
                  <Field label="Price">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={format.price}
                      onChange={(event) =>
                        updateFormat(index, { price: event.target.value })
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        servingFormats: form.servingFormats.filter(
                          (_, formatIndex) => formatIndex !== index,
                        ),
                      })
                    }
                    className="text-rose-500 hover:bg-rose-50 rounded-lg p-2 h-10"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-semibold text-slate-800">
            Stock & recipe integration
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="Linked stock item"
              hint="Stock is deducted from the shared inventory when the drink is prepared."
            >
              <select
                className={inputClass}
                value={form.stockItemId}
                onChange={(event) =>
                  setForm({ ...form, stockItemId: event.target.value })
                }
              >
                <option value="">No stock deduction</option>
                {stock.map((row) => (
                  <option key={row.ingredientId} value={row.ingredientId}>
                    {row.name} · {row.currentQuantity} {row.unit}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Recipe" hint="Cocktail recipes deduct each ingredient.">
              <select
                className={inputClass}
                value={form.recipeId}
                onChange={(event) =>
                  setForm({ ...form, recipeId: event.target.value })
                }
              >
                <option value="">No recipe</option>
                {recipes.map((recipe) => (
                  <option key={recipe._id} value={recipe._id}>
                    {recipe.name} · v{recipe.version}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {modifiers.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Modifiers</p>
              <div className="flex flex-wrap gap-2">
                {modifiers.map((modifier) => {
                  const checked = form.modifierIds.includes(modifier._id);
                  return (
                    <label
                      key={modifier._id}
                      className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                        checked
                          ? "bg-amber-50 border-amber-300 text-amber-800"
                          : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={checked}
                        onChange={() =>
                          setForm({
                            ...form,
                            modifierIds: checked
                              ? form.modifierIds.filter((id) => id !== modifier._id)
                              : [...form.modifierIds, modifier._id],
                          })
                        }
                      />
                      {modifier.name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <div className="flex justify-end gap-2">
          <Link to="/bar/menu" className={secondaryButton}>
            Cancel
          </Link>
          <button type="submit" disabled={saving} className={primaryButton}>
            <Save size={16} /> {saving ? "Saving..." : "Save beverage"}
          </button>
        </div>
      </form>
    </div>
  );
}
