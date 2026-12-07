import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useParams } from "react-router-dom";
import { HiOutlinePlus, HiOutlineTrash } from "react-icons/hi";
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

const blankIngredient = { ingredientId: "", quantity: 0, unit: "kg", wastagePercentage: 0 };

const emptyForm = {
  name: "",
  menuItemId: "",
  description: "",
  yieldQuantity: 1,
  yieldUnit: "portions",
  servingSize: 1,
  preparationTime: 0,
  cookingTime: 0,
  ingredients: [blankIngredient],
  instructions: [""],
};

export default function KitchenRecipes() {
  const { id: routeRecipeId } = useParams();
  const [recipes, setRecipes] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [detail, setDetail] = useState(null);
  const [scale, setScale] = useState(2);
  const [scaled, setScaled] = useState(null);

  const load = async () => {
    try {
      const [recipeList, menuList, ingredientList] = await Promise.all([
        kitchenService.getRecipes(),
        kitchenService.getMenu().catch(() => []),
        kitchenService.getIngredients().catch(() => []),
      ]);
      setRecipes(recipeList || []);
      setMenuItems(menuList || []);
      setIngredients(ingredientList || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load recipes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (recipe) => {
    setEditing(recipe);
    setForm({
      name: recipe.name || "",
      menuItemId: recipe.menuItemId?._id || recipe.menuItemId || "",
      description: recipe.description || "",
      yieldQuantity: recipe.yieldQuantity || 1,
      yieldUnit: recipe.yieldUnit || "portions",
      servingSize: recipe.servingSize || 1,
      preparationTime: recipe.preparationTime || 0,
      cookingTime: recipe.cookingTime || 0,
      ingredients: (recipe.ingredients || []).map((line) => ({
        ingredientId: line.ingredientId?._id || line.ingredientId,
        quantity: line.quantity,
        unit: line.unit,
        wastagePercentage: line.wastagePercentage || 0,
      })),
      instructions: recipe.instructions?.length ? recipe.instructions : [""],
    });
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        ingredients: form.ingredients.filter((line) => line.ingredientId && Number(line.quantity) > 0),
        instructions: form.instructions.filter((step) => step.trim()),
      };
      if (payload.ingredients.length === 0) {
        toast.error("Add at least one ingredient");
        return;
      }
      if (editing) {
        await kitchenService.updateRecipe(editing._id, payload);
        toast.success("New recipe version created");
      } else {
        await kitchenService.createRecipe(payload);
        toast.success("Recipe created and activated");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save recipe");
    }
  };

  const openDetail = async (recipe) => {
    setDetail(recipe);
    setScaled(null);
    try {
      const full = await kitchenService.getRecipe(recipe._id);
      setDetail(full);
    } catch (error) {
      toast.error("Could not load recipe details");
    }
  };

  useEffect(() => {
    if (!routeRecipeId) return;
    kitchenService
      .getRecipe(routeRecipeId)
      .then((recipe) => setDetail(recipe))
      .catch(() => toast.error("Could not load recipe"));
  }, [routeRecipeId]);

  const runScale = async () => {
    try {
      const result = await kitchenService.scaleRecipe(detail._id, scale);
      setScaled(result);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not scale recipe");
    }
  };

  const approve = async (recipe) => {
    try {
      const updated = await kitchenService.approveRecipe(recipe._id);
      setDetail(updated);
      toast.success("Recipe approved");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not approve recipe");
    }
  };

  if (loading) return <Spinner label="Loading recipes" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Recipes"
        subtitle="Ingredient quantities drive automatic stock consumption"
        icon="📖"
        actions={<Button onClick={openCreate}><HiOutlinePlus className="w-4 h-4" /> New recipe</Button>}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {recipes.map((recipe, index) => (
          <motion.div key={recipe._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
            <Card className="p-4 h-full flex flex-col">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-800">{recipe.name}</h3>
                  <p className="text-[11px] text-slate-400">
                    {recipe.menuItemId?.name || "Menu item"} · v{recipe.version}
                  </p>
                </div>
                <Badge tone={recipe.approvedBy ? "emerald" : "amber"}>
                  {recipe.approvedBy ? "Approved" : "Draft"}
                </Badge>
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-600 flex-1">
                {(recipe.ingredients || []).slice(0, 4).map((line, lineIndex) => (
                  <p key={lineIndex}>
                    • {line.quantity} {line.unit} {line.ingredientId?.name || "ingredient"}
                  </p>
                ))}
                {(recipe.ingredients || []).length > 4 && (
                  <p className="text-slate-400 italic">+{recipe.ingredients.length - 4} more</p>
                )}
              </div>
              <div className="flex items-center justify-between mt-3 text-xs">
                <span className="text-slate-500">
                  Yield {recipe.yieldQuantity} {recipe.yieldUnit}
                </span>
                <Badge tone="blue">₦{(recipe.cost?.costPerServing || 0).toLocaleString()}/serving</Badge>
              </div>
              <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
                <Button variant="secondary" onClick={() => openDetail(recipe)}>View</Button>
                <Button variant="secondary" onClick={() => openEdit(recipe)}>New version</Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
      {recipes.length === 0 && (
        <Card><EmptyState icon="📖" title="No recipes yet" message="Create a recipe so ingredient stock is deducted when dishes are prepared." /></Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `New version of ${editing.name}` : "New recipe"} width="max-w-3xl">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Recipe name" required>
              <input className={inputClass} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Menu item" required>
              <select className={inputClass} required value={form.menuItemId} onChange={(event) => setForm({ ...form, menuItemId: event.target.value })}>
                <option value="">Select…</option>
                {menuItems.map((item) => (
                  <option key={item._id} value={item._id}>{item.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Yield quantity"><input type="number" min="1" className={inputClass} value={form.yieldQuantity} onChange={(event) => setForm({ ...form, yieldQuantity: event.target.value })} /></Field>
            <Field label="Yield unit"><input className={inputClass} value={form.yieldUnit} onChange={(event) => setForm({ ...form, yieldUnit: event.target.value })} /></Field>
            <Field label="Prep minutes"><input type="number" min="0" className={inputClass} value={form.preparationTime} onChange={(event) => setForm({ ...form, preparationTime: event.target.value })} /></Field>
            <Field label="Cook minutes"><input type="number" min="0" className={inputClass} value={form.cookingTime} onChange={(event) => setForm({ ...form, cookingTime: event.target.value })} /></Field>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600">Ingredients</span>
              <Button type="button" variant="secondary" onClick={() => setForm({ ...form, ingredients: [...form.ingredients, { ...blankIngredient }] })}>
                <HiOutlinePlus className="w-4 h-4" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {form.ingredients.map((line, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end">
                  <select
                    className={`${inputClass} col-span-12 sm:col-span-5`}
                    value={line.ingredientId}
                    onChange={(event) => {
                      const ingredient = ingredients.find((row) => row._id === event.target.value);
                      const lines = [...form.ingredients];
                      lines[index] = { ...line, ingredientId: event.target.value, unit: ingredient?.unit || line.unit };
                      setForm({ ...form, ingredients: lines });
                    }}
                  >
                    <option value="">Select ingredient…</option>
                    {ingredients.map((ingredient) => (
                      <option key={ingredient._id} value={ingredient._id}>
                        {ingredient.name} ({ingredient.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className={`${inputClass} col-span-3 sm:col-span-2`}
                    value={line.quantity}
                    onChange={(event) => {
                      const lines = [...form.ingredients];
                      lines[index] = { ...line, quantity: event.target.value };
                      setForm({ ...form, ingredients: lines });
                    }}
                  />
                  <input
                    className={`${inputClass} col-span-3 sm:col-span-2`}
                    value={line.unit}
                    onChange={(event) => {
                      const lines = [...form.ingredients];
                      lines[index] = { ...line, unit: event.target.value };
                      setForm({ ...form, ingredients: lines });
                    }}
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    title="Wastage %"
                    className={`${inputClass} col-span-3 sm:col-span-2`}
                    value={line.wastagePercentage}
                    onChange={(event) => {
                      const lines = [...form.ingredients];
                      lines[index] = { ...line, wastagePercentage: event.target.value };
                      setForm({ ...form, ingredients: lines });
                    }}
                  />
                  <button
                    type="button"
                    className="col-span-12 sm:col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                    onClick={() => setForm({ ...form, ingredients: form.ingredients.filter((_, i) => i !== index) })}
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600">Preparation steps</span>
              <Button type="button" variant="secondary" onClick={() => setForm({ ...form, instructions: [...form.instructions, ""] })}>
                <HiOutlinePlus className="w-4 h-4" /> Add step
              </Button>
            </div>
            <div className="space-y-2">
              {form.instructions.map((step, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <span className="text-xs font-bold text-slate-400 w-5 text-right">{index + 1}.</span>
                  <input
                    className={inputClass}
                    value={step}
                    onChange={(event) => {
                      const steps = [...form.instructions];
                      steps[index] = event.target.value;
                      setForm({ ...form, instructions: steps });
                    }}
                    placeholder={`Step ${index + 1}`}
                  />
                  {form.instructions.length > 1 && (
                    <button
                      type="button"
                      className="p-2 text-rose-500"
                      onClick={() => setForm({ ...form, instructions: form.instructions.filter((_, i) => i !== index) })}
                    >
                      <HiOutlineTrash className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Create new version" : "Create recipe"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.name || "Recipe"} subtitle={`Version ${detail?.version || 1}`}>
        {detail && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="blue">Yield {detail.yieldQuantity} {detail.yieldUnit}</Badge>
              <Badge tone="emerald">₦{(detail.cost?.totalCost || 0).toLocaleString()} total</Badge>
              <Badge tone="violet">₦{(detail.cost?.costPerServing || 0).toLocaleString()} / serving</Badge>
              <Badge tone={detail.approvedBy ? "emerald" : "amber"}>
                {detail.approvedBy ? "Approved" : "Not approved"}
              </Badge>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Ingredients</h4>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                {(detail.ingredients || []).map((line, index) => (
                  <div key={index} className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-slate-700">{line.ingredientId?.name || "Ingredient"}</span>
                    <span className="text-slate-500">
                      {line.quantity} {line.unit}
                      {line.wastagePercentage > 0 && (
                        <span className="text-amber-600 text-xs"> (+{line.wastagePercentage}%)</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Instructions</h4>
              <ol className="space-y-2">
                {(detail.instructions || detail.preparationInstructions || []).map((step, index) => (
                  <li key={index} className="flex gap-2 text-sm text-slate-700">
                    <span className="w-5 h-5 shrink-0 rounded-full bg-primary-100 text-primary-700 text-[11px] font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Scale recipe</h4>
              <div className="flex items-center gap-2">
                <input type="number" min="0.5" step="0.5" className={`${inputClass} w-24`} value={scale} onChange={(event) => setScale(event.target.value)} />
                <Button variant="secondary" onClick={runScale}>Calculate</Button>
              </div>
              {scaled && (
                <div className="mt-2 text-xs text-slate-600 space-y-1">
                  {scaled.ingredients.map((line, index) => (
                    <p key={index}>• {line.quantity} {line.unit} · {line.ingredientId?.name || ""}</p>
                  ))}
                  <p className="font-semibold">Estimated cost ₦{scaled.totalCost.toLocaleString()}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              {!detail.approvedBy && (
                <Button onClick={() => approve(detail)}>Approve recipe</Button>
              )}
              <Button variant="secondary" onClick={() => { setDetail(null); openEdit(detail); }}>
                Create new version
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
