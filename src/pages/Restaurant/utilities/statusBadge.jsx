import React from "react";

const colorMap = {
  order: {
    OPEN: "bg-sky-100 text-sky-700",
    IN_PROGRESS: "bg-indigo-100 text-indigo-700",
    PARTIALLY_READY: "bg-amber-100 text-amber-700",
    READY: "bg-emerald-100 text-emerald-700",
    SERVED: "bg-teal-100 text-teal-700",
    BILL_REQUESTED: "bg-purple-100 text-purple-700",
    PAID: "bg-emerald-100 text-emerald-700",
    CLOSED: "bg-slate-100 text-slate-700",
    CANCELLED: "bg-rose-100 text-rose-700",
  },
  payment: {
    UNPAID: "bg-rose-100 text-rose-700",
    PARTIALLY_PAID: "bg-amber-100 text-amber-700",
    PAID: "bg-emerald-100 text-emerald-700",
    REFUNDED: "bg-slate-100 text-slate-700",
  },
  availability: {
    AVAILABLE: "bg-emerald-100 text-emerald-700",
    UNAVAILABLE: "bg-rose-100 text-rose-700",
    LOW_STOCK: "bg-amber-100 text-amber-700",
  },
  active: {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-slate-100 text-slate-700",
  },
};

export default function StatusBadge({ status, type = "order" }) {
  const colors = colorMap[type]?.[status] || "bg-slate-100 text-slate-700";
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${colors}`}>
      {status.replace("_", " ")}
    </span>
  );
}
