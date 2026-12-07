import React from "react";

export default function TopItemsList({ items }) {
  if (!items || items.length === 0) {
    return (
      <p className="text-slate-500 text-sm text-center py-4">
        No sales data for this period.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div
          key={item._id}
          className="flex justify-between items-center p-3 bg-slate-50 rounded-lg"
        >
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 flex items-center justify-center bg-sky-100 text-sky-700 rounded-full text-xs font-bold">
              {idx + 1}
            </span>
            <span className="font-medium text-slate-800">{item.name}</span>
          </div>
          <div className="text-right">
            <div className="text-sm font-semibold">
              ₦{item.revenue.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500">
              {item.quantitySold} sold
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
