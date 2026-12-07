import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiOutlineX } from "react-icons/hi";

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: (index = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: Math.min(index * 0.04, 0.4), duration: 0.28 },
  }),
};

export const listItem = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.15 } },
};

export const PageHeader = ({ title, subtitle, icon, actions }) => (
  <motion.div
    initial={{ opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5"
  >
    <div>
      <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
        {icon && <span>{icon}</span>}
        {title}
      </h1>
      {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </motion.div>
);

const TONES = {
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  orange: "bg-orange-50 text-orange-700 border-orange-200",
};

export const Badge = ({ children, tone = "slate", className = "" }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wide ${TONES[tone] || TONES.slate} ${className}`}
  >
    {children}
  </span>
);

export const statusTone = (status) =>
  ({
    NEW: "amber",
    ACCEPTED: "blue",
    PREPARING: "violet",
    PAUSED: "orange",
    READY: "emerald",
    COMPLETED: "slate",
    CANCELLED: "rose",
    REJECTED: "rose",
    PENDING: "amber",
    APPROVED: "emerald",
    DISPATCHED: "blue",
    RECEIVED: "emerald",
    PLANNED: "blue",
    IN_PROGRESS: "violet",
    PASSED: "emerald",
    FAILED: "rose",
  })[status] || "slate";

export const priorityTone = (priority) =>
  ({ URGENT: "rose", HIGH: "orange", NORMAL: "blue", LOW: "slate" })[
    priority
  ] || "slate";

export const StatCard = ({ label, value, icon, tone = "blue", hint, index = 0 }) => (
  <motion.div
    custom={index}
    variants={fadeUp}
    initial="hidden"
    animate="show"
    whileHover={{ y: -3 }}
    className="bg-white rounded-xl border border-slate-200 shadow-sm p-4"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className="text-2xl font-bold text-slate-800 mt-1">{value ?? 0}</p>
        {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
      </div>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl ${TONES[tone] || TONES.blue}`}>
        {icon}
      </div>
    </div>
  </motion.div>
);

export const Card = ({ children, className = "", ...props }) => (
  <div
    className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const SectionTitle = ({ children, action }) => (
  <div className="flex items-center justify-between mb-3">
    <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
      {children}
    </h2>
    {action}
  </div>
);

export const EmptyState = ({ icon = "🍽️", title = "Nothing here yet", message }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    className="flex flex-col items-center justify-center py-12 text-center"
  >
    <div className="text-4xl mb-2">{icon}</div>
    <p className="font-semibold text-slate-700">{title}</p>
    {message && <p className="text-sm text-slate-500 mt-1 max-w-sm">{message}</p>}
  </motion.div>
);

export const Spinner = ({ label = "Loading kitchen data" }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
    <span className="w-5 h-5 border-2 border-slate-300 border-t-primary-600 rounded-full animate-spin" />
    {label}
  </div>
);

export const Modal = ({ open, onClose, title, subtitle, children, width = "max-w-2xl" }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className={`w-full ${width} bg-white rounded-2xl shadow-2xl my-6`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
              {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
              aria-label="Close"
            >
              <HiOutlineX className="w-5 h-5" />
            </button>
          </div>
          <div className="px-6 py-5">{children}</div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export const Button = ({
  children,
  variant = "primary",
  className = "",
  ...props
}) => {
  const styles = {
    primary:
      "bg-primary-600 text-white hover:bg-primary-700 border-primary-600",
    secondary:
      "bg-white text-slate-700 hover:bg-slate-50 border-slate-200",
    success:
      "bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600",
    danger: "bg-rose-600 text-white hover:bg-rose-700 border-rose-600",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100 border-transparent",
  };
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
};

export const inputClass =
  "w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-primary-400 focus:border-primary-400 focus:outline-none";

export const Field = ({ label, required, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">
      {label} {required && <span className="text-rose-500">*</span>}
    </span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export const Tabs = ({ tabs, active, onChange }) => (
  <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-lg">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        onClick={() => onChange(tab.id)}
        className={`relative px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          active === tab.id ? "text-slate-900" : "text-slate-500 hover:text-slate-700"
        }`}
      >
        {active === tab.id && (
          <motion.span
            layoutId="kitchen-tab"
            className="absolute inset-0 bg-white rounded-md shadow-sm"
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          />
        )}
        <span className="relative">{tab.label}</span>
      </button>
    ))}
  </div>
);

export const formatMinutes = (value) => {
  const minutes = Number(value) || 0;
  if (minutes < 60) return `${Math.round(minutes)}m`;
  return `${Math.floor(minutes / 60)}h ${Math.round(minutes % 60)}m`;
};

export const elapsedLabel = (from) => {
  if (!from) return "00:00";
  const diff = Math.max(0, Date.now() - new Date(from).getTime());
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

export const PriorityBadge = ({ priority }) => (
  <Badge tone={priorityTone(priority)}>{priority || "NORMAL"}</Badge>
);

export const StatusBadge = ({ status }) => (
  <Badge tone={statusTone(status)}>{status}</Badge>
);

export const MiniBar = ({ value, max, tone = "bg-primary-500" }) => (
  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(100, max ? (value / max) * 100 : 0)}%` }}
      transition={{ duration: 0.5 }}
      className={`h-full rounded-full ${tone}`}
    />
  </div>
);
