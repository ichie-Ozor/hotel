import React from "react";

export default function StatCard({ title, value, icon, bg, border }) {
  return (
    <div
      className={`${bg} border ${border} rounded-xl p-5 flex items-center gap-4 hover:shadow-md transition-shadow`}
    >
      <div className="p-3 bg-white rounded-lg shadow-sm">{icon}</div>
      <div>
        <p className="text-sm text-slate-600 font-medium">{title}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}
