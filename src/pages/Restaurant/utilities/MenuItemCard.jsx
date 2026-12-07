import React from "react";

export default function MenuItemCard({ item, onClick }) {
  return (
    <button
      onClick={onClick}
      disabled={!item.isAvailable}
      className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-sky-400 hover:shadow-md transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="font-semibold text-slate-800 text-sm">{item.name}</div>
      {item.description && (
        <div className="text-xs text-slate-500 mt-1 line-clamp-2">
          {item.description}
        </div>
      )}
      <div className="text-sky-700 font-bold mt-2">
        ₦{item.sellingPrice.toLocaleString()}
      </div>
      {item.dietaryTags && item.dietaryTags.length > 0 && (
        <div className="flex gap-1 mt-2">
          {item.dietaryTags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}
