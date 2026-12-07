import React from "react";

const statusColors = {
  SENT: "bg-amber-100 text-amber-700 border-amber-300",
  ACCEPTED: "bg-sky-100 text-sky-700 border-sky-300",
  PREPARING: "bg-indigo-100 text-indigo-700 border-indigo-300",
  READY: "bg-emerald-100 text-emerald-700 border-emerald-300",
  SERVED: "bg-slate-100 text-slate-700 border-slate-300",
};

export default function KitchenStatusPanel({ status }) {
  if (!status || Object.keys(status).length === 0) {
    return (
      <p className="text-slate-500 text-sm text-center py-4">
        Kitchen is clear. No active orders.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {Object.entries(status).map(([key, count]) => (
        <div
          key={key}
          className={`p-4 rounded-lg border ${statusColors[key] || statusColors.SENT} flex flex-col items-center justify-center`}
        >
          <span className="text-3xl font-bold">{count}</span>
          <span className="text-sm font-medium mt-1 uppercase">{key}</span>
        </div>
      ))}
    </div>
  );
}
