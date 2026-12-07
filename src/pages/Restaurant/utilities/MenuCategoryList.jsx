import React from "react";

export default function MenuCategoryList({
  categories,
  activeCategory,
  onSelect,
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      <button
        onClick={() => onSelect("all")}
        className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap ${
          activeCategory === "all"
            ? "bg-sky-600 text-white"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        }`}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat._id}
          onClick={() => onSelect(cat._id)}
          className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap ${
            activeCategory === cat._id
              ? "bg-sky-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
