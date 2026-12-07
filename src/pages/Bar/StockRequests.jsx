import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Truck, CheckCircle2, XCircle, PackageCheck, Trash2 } from "lucide-react";
import {
  barCounterService,
  barStockRequestService,
  barStockService,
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
  Table,
} from "./utilities/ui";

const STATUS_FILTERS = ["", "PENDING", "APPROVED", "DISPATCHED", "RECEIVED", "REJECTED"];

export default function StockRequests() {
  const [requests, setRequests] = useState([]);
  const [stock, setStock] = useState([]);
  const [counters, setCounters] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    counterId: "",
    sourceLocation: "Main Warehouse",
    destinationLocation: "Bar Store",
    notes: "",
    items: [{ ingredientId: "", quantity: 1, unit: "" }],
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setRequests(await barStockRequestService.list(status ? { status } : {}));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load stock requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    Promise.all([barStockService.list(), barCounterService.list()])
      .then(([stockData, counterData]) => {
        setStock(stockData || []);
        setCounters(counterData || []);
      })
      .catch(() => {});
  }, []);

  const updateItem = (index, patch) =>
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));

  const createRequest = async (event) => {
    event.preventDefault();
    const items = form.items.filter((item) => item.ingredientId && Number(item.quantity) > 0);
    if (items.length === 0) return toast.error("Add at least one stock item");

    setSaving(true);
    try {
      await barStockRequestService.create({
        ...form,
        counterId: form.counterId || undefined,
        items: items.map((item) => ({
          ingredientId: item.ingredientId,
          quantity: Number(item.quantity),
          unit: item.unit || undefined,
        })),
      });
      toast.success("Stock request submitted");
      setOpen(false);
      setForm({
        counterId: "",
        sourceLocation: "Main Warehouse",
        destinationLocation: "Bar Store",
        notes: "",
        items: [{ ingredientId: "", quantity: 1, unit: "" }],
      });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create request");
    } finally {
      setSaving(false);
    }
  };

  const act = async (request, action) => {
    try {
      if (action === "receive") {
        await barStockRequestService.receive(request._id);
      } else if (action === "approve") {
        await barStockRequestService.approve(request._id);
      } else if (action === "dispatch") {
        await barStockRequestService.dispatch(request._id);
      } else if (action === "reject") {
        const reason = window.prompt("Reason for rejecting this request?", "Not available");
        if (reason === null) return;
        await barStockRequestService.reject(request._id, { reason });
      } else if (action === "cancel") {
        await barStockRequestService.cancel(request._id);
      }
      toast.success(`Request ${action === "receive" ? "received" : `${action}d`}`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Action failed");
    }
  };

  if (loading)
    return <div className="p-8 text-slate-500">Loading stock requests...</div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stock Requests"
        subtitle="Bar stock only rises when goods are physically received"
        actions={
          <button className={primaryButton} onClick={() => setOpen(true)}>
            <Plus size={16} /> New request
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter || "all"}
            onClick={() => setStatus(filter)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
              status === filter
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            {filter || "All"}
          </button>
        ))}
      </div>

      {requests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<Truck size={26} />}
            title="No stock requests"
            description="Request beverages from the warehouse to restock the bar."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <div
              key={request._id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {request.requestNumber}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(request.createdAt).toLocaleString()} ·{" "}
                    {request.requestedBy?.firstName || "Staff"}{" "}
                    {request.requestedBy?.lastName || ""}
                    {request.counterId?.name ? ` · ${request.counterId.name}` : ""}
                  </p>
                </div>
                <StatusPill status={request.status} />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {request.items.map((item) => (
                  <span
                    key={item._id}
                    className="text-[11px] px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600"
                  >
                    {item.name} · {item.quantity} {item.unit}
                    {item.quantityReceived
                      ? ` (received ${item.quantityReceived})`
                      : ""}
                  </span>
                ))}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                {request.status === "PENDING" && (
                  <>
                    <button
                      onClick={() => act(request, "approve")}
                      className={secondaryButton}
                    >
                      <CheckCircle2 size={14} /> Approve
                    </button>
                    <button
                      onClick={() => act(request, "reject")}
                      className="inline-flex items-center gap-1 text-xs px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </>
                )}
                {request.status === "APPROVED" && (
                  <button
                    onClick={() => act(request, "dispatch")}
                    className={secondaryButton}
                  >
                    <Truck size={14} /> Dispatch
                  </button>
                )}
                {["APPROVED", "DISPATCHED"].includes(request.status) && (
                  <button
                    onClick={() => act(request, "receive")}
                    className={primaryButton}
                  >
                    <PackageCheck size={14} /> Receive goods
                  </button>
                )}
                {["PENDING", "APPROVED"].includes(request.status) && (
                  <button
                    onClick={() => act(request, "cancel")}
                    className="inline-flex items-center gap-1 text-xs px-3 py-2 rounded-xl bg-slate-100 text-slate-600"
                  >
                    <Trash2 size={14} /> Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="New stock request"
        onClose={() => setOpen(false)}
        wide
        footer={
          <>
            <button className={secondaryButton} onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="request-form"
              disabled={saving}
              className={primaryButton}
            >
              {saving ? "Submitting..." : "Submit request"}
            </button>
          </>
        }
      >
        <form id="request-form" onSubmit={createRequest} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Counter">
              <select
                className={inputClass}
                value={form.counterId}
                onChange={(event) =>
                  setForm({ ...form, counterId: event.target.value })
                }
              >
                <option value="">All bar counters</option>
                {counters.map((counter) => (
                  <option key={counter._id} value={counter._id}>
                    {counter.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="From">
              <input
                className={inputClass}
                value={form.sourceLocation}
                onChange={(event) =>
                  setForm({ ...form, sourceLocation: event.target.value })
                }
              />
            </Field>
            <Field label="To">
              <input
                className={inputClass}
                value={form.destinationLocation}
                onChange={(event) =>
                  setForm({ ...form, destinationLocation: event.target.value })
                }
              />
            </Field>
            <Field label="Notes">
              <input
                className={inputClass}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-700">Items</p>
              <button
                type="button"
                className={secondaryButton}
                onClick={() =>
                  setForm({
                    ...form,
                    items: [
                      ...form.items,
                      { ingredientId: "", quantity: 1, unit: "" },
                    ],
                  })
                }
              >
                <Plus size={14} /> Add item
              </button>
            </div>
            {form.items.map((item, index) => (
              <div
                key={index}
                className="grid grid-cols-[1fr_100px_100px_40px] gap-2 items-center"
              >
                <select
                  className={inputClass}
                  value={item.ingredientId}
                  onChange={(event) => {
                    const row = stock.find(
                      (entry) => entry.ingredientId === event.target.value,
                    );
                    updateItem(index, {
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
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  className={inputClass}
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(index, { quantity: event.target.value })
                  }
                />
                <input
                  className={inputClass}
                  value={item.unit}
                  placeholder="unit"
                  onChange={(event) => updateItem(index, { unit: event.target.value })}
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      items: form.items.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    })
                  }
                  className="text-rose-500 p-2"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
}
