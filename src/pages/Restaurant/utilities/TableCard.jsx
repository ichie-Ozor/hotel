import React from "react";

const statusColors = {
  AVAILABLE: "bg-teal-100 text-teal-800 border-teal-300",
  OCCUPIED: "bg-rose-100 text-rose-800 border-rose-300",
  RESERVED: "bg-sky-100 text-sky-800 border-sky-300",
  CLEANING: "bg-amber-100 text-amber-800 border-amber-300",
  WAITING: "bg-indigo-100 text-indigo-800 border-indigo-300",
  OUT_OF_SERVICE: "bg-slate-200 text-slate-600 border-slate-400",
};

export default function TableCard({ table, onStatusChange, canChangeStatus = true }) {
  return (
    <div
      className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center h-36 transition-all hover:shadow-md ${statusColors[table.status] || statusColors.AVAILABLE}`}
    >
      <span className="font-bold text-lg">{table.tableNumber}</span>
      <span className="text-sm opacity-80">{table.capacity} Seats</span>
      <span className="text-xs font-semibold mt-1 uppercase tracking-wider">
        {table.status.replace("_", " ")}
      </span>
      <select
        value={table.status}
        disabled={!canChangeStatus}
        title={
          canChangeStatus ? undefined : "Your role cannot change table status"
        }
        onChange={(e) => onStatusChange(table._id, e.target.value)}
        className="mt-2 text-xs font-semibold uppercase bg-white/70 border-0 rounded px-2 py-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={(e) => e.stopPropagation()}
      >
        <option value="AVAILABLE">Available</option>
        <option value="OCCUPIED">Occupied</option>
        <option value="RESERVED">Reserved</option>
        <option value="CLEANING">Cleaning</option>
        <option value="OUT_OF_SERVICE">Out of Service</option>
      </select>
    </div>
  );
}
