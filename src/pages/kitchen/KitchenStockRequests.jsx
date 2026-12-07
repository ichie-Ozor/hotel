import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiOutlinePlus, HiOutlineTrash } from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import { useKitchenSocket } from "../../utils/useKitchenSocket";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Spinner,
  StatusBadge,
  inputClass,
} from "./ui";

const emptyLine = { ingredientId: "", quantity: 1, unit: "" };

export default function KitchenStockRequests() {
  const [requests, setRequests] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState({
    sourceWarehouse: "Main Store",
    destinationKitchen: "Main Kitchen",
    reason: "",
    items: [{ ...emptyLine }],
  });

  const load = async () => {
    try {
      const params = {};
      if (status) params.status = status;
      const data = await kitchenService.getStockRequests(params);
      setRequests(data || []);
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
    kitchenService
      .getIngredients()
      .then((data) => setIngredients(data || []))
      .catch(() => {});
  }, []);

  useKitchenSocket((event) => {
    if (event === "kitchen:stock-request-updated" || event === "socket:connected") load();
  });

  const submit = async (event) => {
    event.preventDefault();
    const items = draft.items.filter((line) => line.ingredientId && Number(line.quantity) > 0);
    if (items.length === 0) {
      toast.error("Add at least one ingredient");
      return;
    }
    setSaving(true);
    try {
      await kitchenService.createStockRequest({ ...draft, items });
      toast.success("Stock request submitted");
      setOpen(false);
      setDraft({
        sourceWarehouse: "Main Store",
        destinationKitchen: "Main Kitchen",
        reason: "",
        items: [{ ...emptyLine }],
      });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not submit request");
    } finally {
      setSaving(false);
    }
  };

  const run = async (request, action) => {
    try {
      if (action === "approve") await kitchenService.approveStockRequest(request._id);
      if (action === "reject") {
        const reason = window.prompt("Rejection reason?");
        if (!reason) return;
        await kitchenService.rejectStockRequest(request._id, reason);
      }
      if (action === "dispatch") await kitchenService.dispatchStockRequest(request._id);
      if (action === "receive") await kitchenService.receiveStockRequest(request._id);
      if (action === "cancel") {
        if (!window.confirm("Cancel this request?")) return;
        await kitchenService.cancelStockRequest(request._id);
      }
      toast.success(`Request ${action}d`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${action} request`);
    }
  };

  if (loading) return <Spinner label="Loading stock requests" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Stock Requests"
        subtitle="Request ingredients from the warehouse — stock is added only on receipt"
        icon="📦"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["PENDING", "APPROVED", "DISPATCHED", "RECEIVED", "REJECTED", "CANCELLED"].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <Button onClick={() => setOpen(true)}><HiOutlinePlus className="w-4 h-4" /> New request</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {requests.map((request, index) => (
          <motion.div key={request._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
            <Card className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-slate-800">{request.requestNumber}</p>
                  <p className="text-[11px] text-slate-400">
                    {request.sourceWarehouse} → {request.destinationKitchen} ·{" "}
                    {new Date(request.createdAt).toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </div>
              <div className="mt-2 space-y-1">
                {(request.items || []).map((line, lineIndex) => (
                  <div key={lineIndex} className="flex justify-between text-xs text-slate-600">
                    <span>{line.name || line.ingredientId?.name}</span>
                    <span>
                      {line.quantity} {line.unit}
                      {line.receivedQuantity ? ` · received ${line.receivedQuantity}` : ""}
                    </span>
                  </div>
                ))}
              </div>
              {request.reason && <p className="text-xs italic text-slate-500 mt-2">“{request.reason}”</p>}
              {request.rejectionReason && <p className="text-xs text-rose-600 mt-2">Rejected: {request.rejectionReason}</p>}
              <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
                {request.status === "PENDING" && (
                  <>
                    <Button variant="success" onClick={() => run(request, "approve")}>Approve</Button>
                    <Button variant="secondary" onClick={() => run(request, "reject")}>Reject</Button>
                    <Button variant="ghost" onClick={() => run(request, "cancel")}>Cancel</Button>
                  </>
                )}
                {request.status === "APPROVED" && (
                  <Button onClick={() => run(request, "dispatch")}>Dispatch</Button>
                )}
                {request.status === "DISPATCHED" && (
                  <Button variant="success" onClick={() => run(request, "receive")}>Confirm receipt</Button>
                )}
                {request.status === "RECEIVED" && <Badge tone="emerald">Stock added to inventory</Badge>}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
      {requests.length === 0 && (
        <Card><EmptyState icon="📦" title="No stock requests" message="Create a request to replenish kitchen ingredients." /></Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New stock request" width="max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Source warehouse"><input className={inputClass} value={draft.sourceWarehouse} onChange={(event) => setDraft({ ...draft, sourceWarehouse: event.target.value })} /></Field>
            <Field label="Destination kitchen"><input className={inputClass} value={draft.destinationKitchen} onChange={(event) => setDraft({ ...draft, destinationKitchen: event.target.value })} /></Field>
          </div>
          <Field label="Reason"><input className={inputClass} value={draft.reason} onChange={(event) => setDraft({ ...draft, reason: event.target.value })} placeholder="e.g. Weekend prep" /></Field>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600">Items</span>
              <Button type="button" variant="secondary" onClick={() => setDraft({ ...draft, items: [...draft.items, { ...emptyLine }] })}>
                <HiOutlinePlus className="w-4 h-4" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {draft.items.map((line, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end">
                  <select
                    className={`${inputClass} col-span-12 sm:col-span-6`}
                    value={line.ingredientId}
                    onChange={(event) => {
                      const ingredient = ingredients.find((row) => row._id === event.target.value);
                      const items = [...draft.items];
                      items[index] = { ...line, ingredientId: event.target.value, unit: ingredient?.unit || "" };
                      setDraft({ ...draft, items });
                    }}
                  >
                    <option value="">Select ingredient…</option>
                    {ingredients.map((ingredient) => (
                      <option key={ingredient._id} value={ingredient._id}>
                        {ingredient.name} ({ingredient.currentQuantity} {ingredient.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    className={`${inputClass} col-span-4 sm:col-span-2`}
                    value={line.quantity}
                    onChange={(event) => {
                      const items = [...draft.items];
                      items[index] = { ...line, quantity: event.target.value };
                      setDraft({ ...draft, items });
                    }}
                  />
                  <input className={`${inputClass} col-span-4 sm:col-span-2`} value={line.unit} readOnly />
                  <button
                    type="button"
                    className="col-span-4 sm:col-span-2 p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                    onClick={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) })}
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Submitting…" : "Submit request"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
