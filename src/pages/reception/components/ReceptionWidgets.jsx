import { HiOutlineX } from "react-icons/hi";

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ children, className = "" }) {
  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
}

const STATUS_STYLES = {
  AVAILABLE: "bg-emerald-100 text-emerald-800",
  OCCUPIED: "bg-sky-100 text-sky-800",
  RESERVED: "bg-amber-100 text-amber-800",
  DIRTY: "bg-rose-100 text-rose-800",
  MAINTENANCE: "bg-slate-200 text-slate-600",
  OUT_OF_ORDER: "bg-red-200 text-red-900",
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-emerald-100 text-emerald-800",
  CHECKED_IN: "bg-sky-100 text-sky-800",
  CHECKED_OUT: "bg-slate-200 text-slate-700",
  CANCELLED: "bg-rose-100 text-rose-800",
  NO_SHOW: "bg-red-200 text-red-900",
  ACTIVE: "bg-sky-100 text-sky-800",
  PAID: "bg-emerald-100 text-emerald-800",
  PARTIALLY_PAID: "bg-amber-100 text-amber-800",
  UNPAID: "bg-rose-100 text-rose-800",
  OPEN: "bg-sky-100 text-sky-800",
  CLOSED: "bg-slate-200 text-slate-700",
};

export function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span
      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide ${
        STATUS_STYLES[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {String(status).replace(/_/g, " ")}
    </span>
  );
}

export function Pagination({ pagination, onChange }) {
  if (!pagination) return null;
  const { page, pages, total } = pagination;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm text-slate-600">
      <span>
        Page {page} of {pages || 1} • {total} record{total === 1 ? "" : "s"}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= (pages || 1)}
          onClick={() => onChange(page + 1)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, children, footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyRow({ colSpan, message }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-6 py-8 text-center text-slate-500">
        {message}
      </td>
    </tr>
  );
}

export const thClass = "px-4 py-3 text-left";
export const tdClass = "px-4 py-3 text-slate-600";

export const inputClass =
  "w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none";

export const buttonPrimary =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700 disabled:opacity-50";
export const buttonSecondary =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50";
export const buttonDanger =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 disabled:opacity-50";
