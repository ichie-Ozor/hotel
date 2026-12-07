import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import {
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
  money,
} from "./utilities/ui";

const EMPTY = {
  name: "",
  menuItemId: "",
  description: "",
  preparationInstructions: "",
  servingGlass: "",
  garnish: "",
  preparationTime: 0,
  ingredients: [],
};

export default function RecipeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(EMPTY);
  const [menuItems, setMenuItems] = useState([]);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [itemData, stockData] = await Promise.all([
          barMenuService.list(),
          barStockService.list(),
        ]);
        setMenuItems(itemData || []);
        setStock(stockData || []);

        if (isEdit) {
          const recipe = await barRecipeService.get(id);
          setForm({
            name: recipe.name || "",
            menuItemId:
              typeof recipe.menuItemId === "object"
                ? recipe.menuItemId?._id
                : recipe.menuItemId || "",
            description: recipe.description || "",
            preparationInstructions: recipe.preparationInstructions || "",
            servingGlass: recipe.servingGlass || "",
            garnish: recipe.garnish || "",
            preparationTime: recipe.preparationTime || 0,
            ingredients: (recipe.ingredients || []).map((ingredient) => ({
              stockItemId:
                typeof ingredient.stockItemId === "object"
                  ? ingredient.stockItemId?._id
                  : ingredient.stockItemId,
              ingredientName: ingredient.ingredientName,
              quantity: ingredient.quantity,
              unit: ingredient.unit,
            })),
          });
        }
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load recipe");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const updateIngredient = (index, patch) =>
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index
          ? { ...ingredient, ...patch }
          : ingredient,
      ),
    }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("Recipe name is required");
    if (form.ingredients.length === 0)
      return toast.error("Add at least one ingredient");
    if (
      form.ingredients.some(
        (ingredient) =>
          !ingredient.stockItemId || Number(ingredient.quantity) <= 0,
      )
    )
      return toast.error("Every ingredient needs a stock item and quantity");

    setSaving(true);
    try {
      const payload = {
        ...form,
        menuItemId: form.menuItemId || undefined,
        preparationTime: Number(form.preparationTime) || 0,
        ingredients: form.ingredients.map((ingredient) => ({
          stockItemId: ingredient.stockItemId,
          ingredientName: ingredient.ingredientName,
          quantity: Number(ingredient.quantity),
          unit: ingredient.unit,
        })),
      };
      if (isEdit) {
        await barRecipeService.update(id, payload);
        toast.success("Recipe updated (new version)");
      } else {
        await barRecipeService.create(payload);
        toast.success("Recipe created");
      }
      navigate("/bar/recipes");
    } catch (error) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const recipeCost = form.ingredients.reduce((sum, ingredient) => {
    const row = stock.find((entry) => entry.ingredientId === ingredient.stockItemId);
    return sum + (row?.costPerUnit || 0) * (Number(ingredient.quantity) || 0);
  }, 0);

  if (loading) return <div className="p-8 text-slate-500">Loading recipe...</div>;

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title={isEdit ? "Edit recipe" : "New recipe"}
        subtitle="Quantities are deducted from shared inventory when a drink is prepared"
        actions={
          <Link to="/bar/recipes" className={secondaryButton}>
            <ArrowLeft size={15} /> Back to recipes
          </Link>
        }
      />

      <form onSubmit={submit} className="space-y-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Recipe name">
              <input
                className={inputClass}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Mojito"
              />
            </Field>
            <Field label="Menu item">
              <select
                className={inputClass}
                value={form.menuItemId}
                onChange={(event) =>
                  setForm({ ...form, menuItemId: event.target.value })
                }
              >
                <option value="">Not linked</option>
                {menuItems.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Serving glass">
              <input
                className={inputClass}
                value={form.servingGlass}
                onChange={(event) =>
                  setForm({ ...form, servingGlass: event.target.value })
                }
                placeholder="Highball"
              />
            </Field>
            <Field label="Garnish">
              <input
                className={inputClass}
                value={form.garnish}
                onChange={(event) => setForm({ ...form, garnish: event.target.value })}
                placeholder="Mint and lime"
              />
            </Field>
            <Field label="Preparation time (min)">
              <input
                type="number"
                min="0"
                className={inputClass}
                value={form.preparationTime}
                onChange={(event) =>
                  setForm({ ...form, preparationTime: event.target.value })
                }
              />
            </Field>
            <Field label="Description">
              <input
                className={inputClass}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </Field>
          </div>

          <Field label="Preparation instructions">
            <textarea
              className={inputClass}
              rows={3}
              value={form.preparationInstructions}
              onChange={(event) =>
                setForm({ ...form, preparationInstructions: event.target.value })
              }
              placeholder="Muddle mint, add rum, lime and syrup, top with soda."
            />
          </Field>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">Ingredients</h3>
              <p className="text-xs text-slate-500">
                Estimated cost: <strong>{money(recipeCost)}</strong> per serve
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  ingredients: [
                    ...form.ingredients,
                    {
                      stockItemId: "",
                      ingredientName: "",
                      quantity: 0,
                      unit: "",
                    },
                  ],
                })
              }
              className={secondaryButton}
            >
              <Plus size={14} /> Add ingredient
            </button>
          </div>

          {form.ingredients.length === 0 ? (
            <p className="text-sm text-slate-500">
              No ingredients yet. Add the first one to build the recipe.
            </p>
          ) : (
            <div className="space-y-2">
              {form.ingredients.map((ingredient, index) => (
                <div
                  key={index}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end border border-slate-200 rounded-xl p-3"
                >
                  <Field label="Stock item">
                    <select
                      className={inputClass}
                      value={ingredient.stockItemId}
                      onChange={(event) => {
                        const row = stock.find(
                          (entry) => entry.ingredientId === event.target.value,
                        );
                        updateIngredient(index, {
                          stockItemId: event.target.value,
                          ingredientName: row?.name || "",
                          unit: row?.unit || ingredient.unit,
                        });
                      }}
                    >
                      <option value="">Select stock</option>
                      {stock.map((row) => (
                        <option key={row.ingredientId} value={row.ingredientId}>
                          {row.name} ({row.currentQuantity} {row.unit})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Quantity">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={ingredient.quantity}
                      onChange={(event) =>
                        updateIngredient(index, { quantity: event.target.value })
                      }
                    />
                  </Field>
                  <Field label="Unit">
                    <input
                      className={inputClass}
                      value={ingredient.unit}
                      onChange={(event) =>
                        updateIngredient(index, { unit: event.target.value })
                      }
                      placeholder="ml"
                    />
                  </Field>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        ingredients: form.ingredients.filter(
                          (_, ingredientIndex) => ingredientIndex !== index,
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

        <div className="flex justify-end gap-2">
          <Link to="/bar/recipes" className={secondaryButton}>
            Cancel
          </Link>
          <button type="submit" disabled={saving} className={primaryButton}>
            <Save size={16} /> {saving ? "Saving..." : "Save recipe"}
          </button>
        </div>
      </form>
    </div>
  );
}
