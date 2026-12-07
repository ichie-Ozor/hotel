import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Inbox } from "lucide-react";

export const money = (value) =>
  `₦${Number(value || 0).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })}`;

export const PageHeader = ({ title, subtitle, actions }) => (
  <motion.div
    initial={{ opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-wrap items-start justify-between gap-3"
  >
    <div>
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </motion.div>
);

export const StatCard = ({ label, value, hint, icon, tone = "amber" }) => {
  const tones = {
    amber: "from-amber-500/15 to-amber-500/0 text-amber-600",
    emerald: "from-emerald-500/15 to-emerald-500/0 text-emerald-600",
    rose: "from-rose-500/15 to-rose-500/0 text-rose-600",
    sky: "from-sky-500/15 to-sky-500/0 text-sky-600",
    violet: "from-violet-500/15 to-violet-500/0 text-violet-600",
    slate: "from-slate-500/15 to-slate-500/0 text-slate-600",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="relative overflow-hidden bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
    >
      <div
        className={`absolute inset-0 bg-gradient-to-br ${tones[tone]} opacity-60 pointer-events-none`}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
          {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
        </div>
        <div className={`p-2 rounded-xl bg-white/70 border border-white ${tones[tone]}`}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
};

const PILL_TONES = {
  NEW: "bg-sky-50 text-sky-700 border-sky-200",
  ACCEPTED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PREPARING: "bg-amber-50 text-amber-700 border-amber-200",
  PARTIALLY_READY: "bg-amber-50 text-amber-700 border-amber-200",
  READY: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SERVED: "bg-teal-50 text-teal-700 border-teal-200",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED: "bg-slate-100 text-slate-600 border-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DISPATCHED: "bg-sky-50 text-sky-700 border-sky-200",
  RECEIVED: "bg-teal-50 text-teal-700 border-teal-200",
  UNPAID: "bg-rose-50 text-rose-700 border-rose-200",
  PARTIALLY_PAID: "bg-amber-50 text-amber-700 border-amber-200",
  REFUNDED: "bg-slate-100 text-slate-600 border-slate-200",
  BILL_REQUESTED: "bg-violet-50 text-violet-700 border-violet-200",
  PAYMENT_PENDING: "bg-amber-50 text-amber-700 border-amber-200",
};

export const StatusPill = ({ status, className = "" }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
      PILL_TONES[status] || "bg-slate-50 text-slate-600 border-slate-200"
    } ${className}`}
  >
    {String(status || "").replaceAll("_", " ")}
  </span>
);

export const EmptyState = ({ title, description, action, icon }) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6">
    <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
      {icon || <Inbox size={26} />}
    </div>
    <h3 className="mt-4 font-semibold text-slate-800">{title}</h3>
    {description && (
      <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Modal = ({ open, title, onClose, children, footer, wide = false }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className={`bg-white rounded-2xl shadow-2xl w-full ${
            wide ? "max-w-3xl" : "max-w-lg"
          } max-h-[90vh] flex flex-col`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
          </div>
          <div className="px-6 py-5 overflow-y-auto">{children}</div>
          {footer && (
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end gap-2">
              {footer}
            </div>
          )}
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export const Field = ({ label, children, hint }) => (
  <label className="block text-sm text-slate-600">
    <span className="font-medium text-slate-700">{label}</span>
    <div className="mt-1">{children}</div>
    {hint && <span className="text-xs text-slate-400 mt-1 block">{hint}</span>}
  </label>
);

export const inputClass =
  "w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-amber-400 focus:border-amber-400 focus:outline-none";

export const primaryButton =
  "inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-semibold px-4 py-2 rounded-xl text-sm transition-colors";

export const secondaryButton =
  "inline-flex items-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium px-3 py-2 rounded-xl text-sm transition-colors";

export const dangerButton =
  "inline-flex items-center gap-2 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 px-3 py-2 rounded-xl text-sm font-medium transition-colors";

export const Table = ({ headers, children, empty }) => (
  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-3 font-semibold whitespace-nowrap">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
    {empty}
  </div>
);
