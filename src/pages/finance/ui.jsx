import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { money, titleCase, Badge } from "../inventory/ui";

export * from "../inventory/ui";
export { money, titleCase };

export const FINANCE_TONES = {
  DRAFT: "slate",
  PENDING_APPROVAL: "amber",
  SUBMITTED: "amber",
  APPROVED: "blue",
  PAID: "emerald",
  PARTIALLY_PAID: "orange",
  OVERDUE: "rose",
  VOID: "slate",
  REJECTED: "rose",
  CANCELLED: "rose",
  COMPLETED: "emerald",
  POSTED: "emerald",
  REVERSED: "violet",
  OPEN: "emerald",
  CLOSED: "slate",
  ACTIVE: "emerald",
  DISPOSED: "slate",
  SOLD: "blue",
  MATCHED: "emerald",
  MISMATCH: "rose",
  PENDING: "amber",
  DISBURSED: "blue",
  REFUNDED: "violet",
  PARTIALLY_REFUNDED: "orange",
  FAILED: "rose",
  CLOSED_: "slate",
  SETTLED: "emerald",
};

export const FinanceStatus = ({ status }) => (
  <Badge tone={FINANCE_TONES[status] || "slate"}>{titleCase(status)}</Badge>
);

/** The finance API returns either an array or an object holding the array. */
export const listFrom = (data, ...keys) => {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
};

export const today = () => new Date().toISOString().slice(0, 10);

export const Page = ({ children, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25 }}
    className={`p-4 sm:p-6 space-y-5 ${className}`}
  >
    {children}
  </motion.div>
);

export const useFinanceResource = (fetcher, deps = [], initial = null) => {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.resolve()
      .then(() => fetcher())
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err?.response?.data?.message || err?.message || "Request failed",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { data, loading, error, reload: () => setTick((value) => value + 1) };
};

export const TrendChart = ({ data = [], height = 190 }) => {
  const width = 720;
  const padding = 24;
  const max = Math.max(
    1,
    ...data.flatMap((row) => [Number(row.revenue || 0), Number(row.expenses || 0)]),
  );
  const point = (row, index, key) => {
    const x =
      padding +
      (index / Math.max(1, data.length - 1)) * (width - padding * 2);
    const y = height - padding - (Number(row[key] || 0) / max) * (height - padding * 2);
    return `${x},${y}`;
  };
  const line = (key) => data.map((row, index) => point(row, index, key)).join(" ");
  const area = data.length
    ? `${padding},${height - padding} ${line("revenue")} ${width - padding},${height - padding}`
    : "";

  if (!data.length) {
    return <p className="py-10 text-center text-sm text-slate-400">No activity in this period.</p>;
  }
  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        <defs>
          <linearGradient id="finance-revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
          <line
            key={fraction}
            x1={padding}
            x2={width - padding}
            y1={padding + fraction * (height - padding * 2)}
            y2={padding + fraction * (height - padding * 2)}
            stroke="#e2e8f0"
            strokeDasharray="3 4"
          />
        ))}
        <polygon points={area} fill="url(#finance-revenue-fill)" />
        <polyline
          points={line("revenue")}
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <polyline
          points={line("expenses")}
          fill="none"
          stroke="#f43f5e"
          strokeWidth="2"
          strokeDasharray="6 4"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex items-center gap-4 text-[11px] text-slate-500 mt-1">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Revenue
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Expenses
        </span>
        <span className="ml-auto">{data[0]?.date} → {data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
};

export const BarList = ({ items = [], labelKey = "name", valueKey = "amount", tone = "emerald" }) => {
  const max = Math.max(1, ...items.map((item) => Number(item[valueKey] || 0)));
  const colors = {
    emerald: "bg-emerald-500",
    blue: "bg-blue-500",
    rose: "bg-rose-500",
    amber: "bg-amber-500",
    violet: "bg-violet-500",
  };
  if (!items.length) {
    return <p className="py-6 text-center text-sm text-slate-400">No data.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item[labelKey] || item.code}>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600 truncate">{item[labelKey] || item.code}</span>
            <span className="font-semibold text-slate-800">{money(item[valueKey])}</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(2, (Number(item[valueKey] || 0) / max) * 100)}%` }}
              transition={{ duration: 0.5 }}
              className={`h-full rounded-full ${colors[tone]}`}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export const RANGE_OPTIONS = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["week", "This week"],
  ["month", "This month"],
  ["last_month", "Last month"],
  ["quarter", "This quarter"],
  ["year", "This year"],
];

export const RangeSelect = ({ value = "month", onChange, className = "" }) => (
  <select
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className={`px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white ${className}`}
  >
    {RANGE_OPTIONS.map(([key, label]) => (
      <option key={key} value={key}>
        {label}
      </option>
    ))}
  </select>
);

export const TabsBar = ({ tabs, active, onChange }) => (
  <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl w-fit">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        onClick={() => onChange(tab.id)}
        className={`relative px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
          active === tab.id ? "text-slate-900" : "text-slate-500 hover:text-slate-700"
        }`}
      >
        {active === tab.id && (
          <motion.span
            layoutId={`finance-tab-${tabs.map((row) => row.id).join("-")}`}
            className="absolute inset-0 bg-white rounded-lg shadow-sm"
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          />
        )}
        <span className="relative">{tab.label}</span>
      </button>
    ))}
  </div>
);

export const downloadCsv = (filename, rows = []) => {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
};
