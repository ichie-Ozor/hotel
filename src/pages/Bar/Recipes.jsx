import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Plus, BookOpen, Pencil, CheckCircle2, Wine } from "lucide-react";
import { barRecipeService } from "../../services/barService";
import {
  PageHeader,
  EmptyState,
  primaryButton,
  secondaryButton,
  StatusPill,
} from "./utilities/ui";

export default function Recipes() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setRecipes(await barRecipeService.list({ includeInactive: "true" }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load recipes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const approve = async (recipe) => {
    try {
      await barRecipeService.approve(recipe._id);
      toast.success(`${recipe.name} approved`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Approval failed");
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading recipes...</div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Drink Recipes"
        subtitle="Real ingredient quantities drive stock deduction and recipe costing"
        actions={
          <Link to="/bar/recipes/new" className={primaryButton}>
            <Plus size={16} /> New recipe
          </Link>
        }
      />

      {recipes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<BookOpen size={26} />}
            title="No recipes yet"
            description="Build a recipe for each cocktail so every pour deducts the right stock."
            action={
              <Link to="/bar/recipes/new" className={primaryButton}>
                <Plus size={16} /> Create recipe
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {recipes.map((recipe, index) => (
            <motion.div
              key={recipe._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                    <Wine size={18} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{recipe.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      {recipe.menuItemId?.name || "Unlinked"} · v{recipe.version}
                    </p>
                  </div>
                </div>
                <StatusPill status={recipe.isActive ? "APPROVED" : "CLOSED"} />
              </div>

              <p className="mt-2 text-xs text-slate-500 line-clamp-2 min-h-8">
                {recipe.description || recipe.preparationInstructions || "No notes"}
              </p>

              <div className="mt-3 flex flex-wrap gap-1">
                {(recipe.ingredients || []).slice(0, 4).map((ingredient, index) => (
                  <span
                    key={index}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                  >
                    {ingredient.ingredientName} {ingredient.quantity}
                    {ingredient.unit}
                  </span>
                ))}
                {(recipe.ingredients || []).length > 4 && (
                  <span className="text-[10px] text-slate-400">
                    +{recipe.ingredients.length - 4} more
                  </span>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  {recipe.preparationTime
                    ? `${recipe.preparationTime} min · `
                    : ""}
                  {recipe.servingGlass || "Glass not set"}
                </span>
                <div className="flex gap-1">
                  {!recipe.approvedBy && (
                    <button
                      onClick={() => approve(recipe)}
                      className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                      title="Approve recipe"
                    >
                      <CheckCircle2 size={15} />
                    </button>
                  )}
                  <Link
                    to={`/bar/recipes/${recipe._id}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <Pencil size={15} />
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Link to="/bar/menu" className={secondaryButton}>
          Back to beverages
        </Link>
        <Link to="/bar/stock" className={secondaryButton}>
          View ingredient stock
        </Link>
      </div>
    </div>
  );
}
