import { Link } from "react-router-dom";
import { HiOutlineX, HiOutlineSearch } from "react-icons/hi";

/* ------------------------------------------------------------------ */
/* Page heading and panels                                            */
/* ------------------------------------------------------------------ */

export function PageHeader({ title, description, subtitle, actions }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between mb-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
          {title}
        </h1>
        {(description || subtitle) && (
          <p className="text-sm md:text-base text-slate-600 mt-1">
            {description || subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
}

export function Panel({ children, className = "" }) {
  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100">
      <h2 className="font-semibold text-slate-900">{children}</h2>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Status badges: colour AND a plain word, never colour alone         */
/* ------------------------------------------------------------------ */

const STATUS_STYLES = {
  AVAILABLE: "bg-emerald-100 text-emerald-800 border-emerald-200",
  OCCUPIED: "bg-rose-100 text-rose-800 border-rose-200",
  RESERVED: "bg-sky-100 text-sky-800 border-sky-200",
  DIRTY: "bg-orange-100 text-orange-800 border-orange-200",
  MAINTENANCE: "bg-violet-100 text-violet-800 border-violet-200",
  OUT_OF_ORDER: "bg-slate-200 text-slate-700 border-slate-300",

  PENDING: "bg-amber-100 text-amber-800 border-amber-200",
  CONFIRMED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CHECKED_IN: "bg-sky-100 text-sky-800 border-sky-200",
  CHECKED_OUT: "bg-slate-200 text-slate-700 border-slate-300",
  CANCELLED: "bg-rose-100 text-rose-800 border-rose-200",
  NO_SHOW: "bg-rose-100 text-rose-800 border-rose-200",
  ACTIVE: "bg-emerald-100 text-emerald-800 border-emerald-200",

  PAID: "bg-emerald-100 text-emerald-800 border-emerald-200",
  PARTIALLY_PAID: "bg-amber-100 text-amber-800 border-amber-200",
  UNPAID: "bg-rose-100 text-rose-800 border-rose-200",
  VOID: "bg-slate-200 text-slate-700 border-slate-300",
  OPEN: "bg-sky-100 text-sky-800 border-sky-200",
  CLOSED: "bg-slate-200 text-slate-700 border-slate-300",
};

const STATUS_LABELS = {
  AVAILABLE: "Available",
  OCCUPIED: "Occupied",
  RESERVED: "Reserved",
  DIRTY: "Dirty",
  MAINTENANCE: "Maintenance",
  OUT_OF_ORDER: "Out of order",
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
  CHECKED_OUT: "Checked out",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
  ACTIVE: "In house",
  PAID: "Paid",
  PARTIALLY_PAID: "Part paid",
  UNPAID: "Unpaid",
  VOID: "Void",
  OPEN: "Open",
  CLOSED: "Closed",
};

export const statusLabel = (status) =>
  STATUS_LABELS[status] || String(status || "").replace(/_/g, " ");

export function StatusBadge({ status }) {
  if (!status) return null;
  const key = String(status).toUpperCase();
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-semibold ${
        STATUS_STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {statusLabel(key)}
    </span>
  );
}

export const ROOM_STATUS_LEGEND = [
  ["AVAILABLE", "Available", "bg-emerald-500"],
  ["OCCUPIED", "Occupied", "bg-rose-500"],
  ["RESERVED", "Reserved", "bg-sky-500"],
  ["DIRTY", "Dirty", "bg-orange-500"],
  ["MAINTENANCE", "Maintenance", "bg-violet-500"],
  ["OUT_OF_ORDER", "Out of order", "bg-slate-500"],
];

export function RoomLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
      {ROOM_STATUS_LEGEND.map(([status, label, colour]) => (
        <span key={status} className="inline-flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded-sm ${colour}`} aria-hidden="true" />
          {label}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Summary card                                                       */
/* ------------------------------------------------------------------ */

export function StatCard({ label, value, hint, onClick, to, tone = "slate" }) {
  const tones = {
    slate: "border-slate-200",
    emerald: "border-emerald-200",
    rose: "border-rose-200",
    sky: "border-sky-200",
    orange: "border-orange-200",
    violet: "border-violet-200",
  };
  const content = (
    <>
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="text-3xl font-bold text-slate-900 mt-1">{value ?? 0}</p>
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </>
  );

  const classes = `text-left bg-white rounded-xl border-2 ${
    tones[tone] || tones.slate
  } p-4 shadow-sm transition ${
    onClick || to ? "hover:shadow-md hover:-translate-y-0.5" : ""
  }`;

  if (to) {
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
}

/* ------------------------------------------------------------------ */
/* Buttons                                                            */
/* ------------------------------------------------------------------ */

export const buttonPrimary =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:bg-slate-300 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2";

export const buttonSecondary =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2";

export const buttonDanger =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-rose-300 bg-white text-rose-700 text-sm font-semibold hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-rose-400 focus:ring-offset-2";

export const buttonQuiet =
  "inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800";

/* ------------------------------------------------------------------ */
/* Form helpers                                                       */
/* ------------------------------------------------------------------ */

export const inputClass =
  "w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 focus:outline-none disabled:bg-slate-100";

export const selectClass = inputClass;

export function Field({ label, required, hint, error, children, htmlFor }) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-semibold text-slate-700 mb-1"
      >
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, label }) {
  return (
    <div className="relative w-full">
      <label className="sr-only" htmlFor="reception-search">
        {label || placeholder || "Search"}
      </label>
      <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
      <input
        id="reception-search"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`${inputClass} pl-10`}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal, confirmation, empty states                                  */
/* ------------------------------------------------------------------ */

const MODAL_SIZES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function Modal({ open, title, onClose, children, footer, size = "md" }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${MODAL_SIZES[size] || MODAL_SIZES.md} bg-white rounded-xl shadow-xl max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900 text-lg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
          >
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-5 py-4 border-t border-slate-100 flex flex-wrap justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Keep as is",
  tone = "primary",
  busy = false,
  onConfirm,
  onCancel,
  children,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      size="sm"
      footer={
        <>
          <button
            type="button"
            className={buttonSecondary}
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={tone === "danger" ? buttonDanger : buttonPrimary}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Please wait…" : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-700">{message}</p>
      {children}
    </Modal>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="text-center py-10 px-4">
      <p className="font-semibold text-slate-800">{title}</p>
      {message && <p className="text-sm text-slate-500 mt-1">{message}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function EmptyRow({ colSpan, message }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-slate-500">
        {message}
      </td>
    </tr>
  );
}

/* ------------------------------------------------------------------ */
/* Table helpers and pagination                                       */
/* ------------------------------------------------------------------ */

export const thClass =
  "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";
export const tdClass = "px-4 py-3 text-sm text-slate-700";

export function Pagination({ pagination, onChange }) {
  if (!pagination) return null;
  const { page, pages, total } = pagination;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 text-sm text-slate-600">
      <span>
        Page {page} of {pages || 1} · {total} record{total === 1 ? "" : "s"}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className={buttonSecondary}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= (pages || 1)}
          onClick={() => onChange(page + 1)}
          className={buttonSecondary}
        >
          Next
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Plain-language messages                                            */
/* ------------------------------------------------------------------ */

export function Notice({ tone = "info", children }) {
  const tones = {
    info: "bg-sky-50 border-sky-200 text-sky-900",
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
    warning: "bg-amber-50 border-amber-200 text-amber-900",
    danger: "bg-rose-50 border-rose-200 text-rose-900",
  };
  return (
    <div className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}>
      {children}
    </div>
  );
}
