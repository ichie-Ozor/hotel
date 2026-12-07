import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2, CheckCircle2, XCircle, Wine } from "lucide-react";
import {
  barCounterService,
  barStockService,
  barWastageService,
} from "../../services/barService";
import {
  PageHeader,
  Modal,
  Field,
  inputClass,
  primaryButton,
  secondaryButton,
  StatusPill,
  EmptyState,
  money,
} from "./utilities/ui";

const REASONS = [
  "SPILLAGE",
  "BROKEN_BOTTLE",
  "EXPIRED",
  "PREPARATION_ERROR",
  "INCORRECT_POUR",
  "CUSTOMER_RETURN",
  "DAMAGED_PACKAGING",
  "OTHER",
];

const EMPTY = {
  ingredientId: "",
  counterId: "",
  quantity: "",
  unit: "",
  reason: "SPILLAGE",
  description: "",
};

export default function Wastage() {
  const [records, setRecords] = useState([]);
  const [stock, setStock] = useState([]);
  const [counters, setCounters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setRecords(await barWastageService.list());
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load wastage");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    Promise.all([barStockService.list(), barCounterService.list()])
      .then(([stockData, counterData]) => {
        setStock(stockData || []);
        setCounters(counterData || []);
      })
      .catch(() => {});
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.ingredientId) return toast.error("Select the affected stock item");
    if (!form.quantity || Number(form.quantity) <= 0)
      return toast.error("Quantity must be greater than zero");

    setSaving(true);
    try {
      await barWastageService.create({
        ...form,
        quantity: Number(form.quantity),
        counterId: form.counterId || undefined,
      });
      toast.success("Wastage recorded");
      setOpen(false);
      setForm(EMPTY);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not record wastage");
    } finally {
      setSaving(false);
    }
  };

  const review = async (record, action) => {
    try {
      if (action === "approve") await barWastageService.approve(record._id);
      else await barWastageService.reject(record._id, { notes: "Rejected by manager" });
      toast.success(`Wastage ${action}d`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Action failed");
    }
  };

  const total = records
    .filter((record) => record.status === "APPROVED")
    .reduce((sum, record) => sum + (record.estimatedCost || 0), 0);

  if (loading) return <div className="p-8 text-slate-500">Loading wastage...</div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Beverage Wastage"
        subtitle="Spillage, breakage and expired stock — approved records adjust inventory"
        actions={
          <button className={primaryButton} onClick={() => setOpen(true)}>
            <Plus size={16} /> Record wastage
          </button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["Records", records.length],
          ["Pending approval", records.filter((record) => record.status === "PENDING").length],
          ["Approved", records.filter((record) => record.status === "APPROVED").length],
          ["Approved cost", money(total)],
        ].map(([label, value]) => (
          <div key={label} className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{value}</p>
          </div>
        ))}
      </div>

      {records.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<Wine size={26} />}
            title="No wastage recorded"
            description="Record spillage, breakage or expired beverages here."
          />
        </div>
      ) : (
        <div className="space-y-2">
          {records.map((record) => (
            <div
              key={record._id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-medium text-slate-800">
                  {record.ingredientId?.name || "Stock item"} · {record.quantity}{" "}
                  {record.unit}
                </p>
                <p className="text-[11px] text-slate-500">
                  {record.reason.replaceAll("_", " ")} ·{" "}
                  {new Date(record.createdAt).toLocaleString()} ·{" "}
                  {record.reportedBy?.firstName || "Staff"}{" "}
                  {record.reportedBy?.lastName || ""}
                </p>
                {record.description && (
                  <p className="text-xs text-slate-500 mt-1">{record.description}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-800">
                    {money(record.estimatedCost)}
                  </p>
                  <StatusPill status={record.status} />
                </div>
                {record.status === "PENDING" && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => review(record, "approve")}
                      className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50"
                      title="Approve"
                    >
                      <CheckCircle2 size={16} />
                    </button>
                    <button
                      onClick={() => review(record, "reject")}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Reject"
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="Record wastage"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className={secondaryButton} onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="wastage-form"
              disabled={saving}
              className={primaryButton}
            >
              {saving ? "Recording..." : "Record wastage"}
            </button>
          </>
        }
      >
        <form id="wastage-form" onSubmit={submit} className="space-y-3">
          <Field label="Stock item">
            <select
              className={inputClass}
              value={form.ingredientId}
              onChange={(event) => {
                const row = stock.find(
                  (entry) => entry.ingredientId === event.target.value,
                );
                setForm({
                  ...form,
                  ingredientId: event.target.value,
                  unit: row?.unit || "",
                });
              }}
            >
              <option value="">Select stock item</option>
              {stock.map((row) => (
                <option key={row.ingredientId} value={row.ingredientId}>
                  {row.name} ({row.currentQuantity} {row.unit})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity">
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                className={inputClass}
                value={form.quantity}
                onChange={(event) =>
                  setForm({ ...form, quantity: event.target.value })
                }
              />
            </Field>
            <Field label="Unit">
              <input
                className={inputClass}
                value={form.unit}
                onChange={(event) => setForm({ ...form, unit: event.target.value })}
              />
            </Field>
            <Field label="Reason">
              <select
                className={inputClass}
                value={form.reason}
                onChange={(event) => setForm({ ...form, reason: event.target.value })}
              >
                {REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Counter">
              <select
                className={inputClass}
                value={form.counterId}
                onChange={(event) =>
                  setForm({ ...form, counterId: event.target.value })
                }
              >
                <option value="">Not specified</option>
                {counters.map((counter) => (
                  <option key={counter._id} value={counter._id}>
                    {counter.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea
              className={inputClass}
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
            />
          </Field>
          <p className="text-[11px] text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            Wastage above the configured value needs manager approval before stock
            is adjusted.
          </p>
        </form>
      </Modal>
    </div>
  );
}
