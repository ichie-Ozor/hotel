import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiOutlinePlus } from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Spinner,
  StatCard,
  StatusBadge,
  inputClass,
} from "./ui";

const REASONS = [
  "BURNT", "SPOILED", "EXPIRED", "OVERPRODUCTION", "PREPARATION_ERROR",
  "INCORRECT_ORDER", "CUSTOMER_RETURN", "DAMAGED", "OTHER",
];

const emptyDraft = {
  ingredientId: "",
  menuItemId: "",
  itemName: "",
  quantity: 1,
  unit: "kg",
  reason: "SPOILED",
  description: "",
};

export default function KitchenWastage() {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const params = {};
      if (status) params.status = status;
      const [list, summaryRows] = await Promise.all([
        kitchenService.getWastage(params),
        kitchenService.getWastageSummary().catch(() => []),
      ]);
      setRecords(list || []);
      setSummary(summaryRows || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load wastage");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    Promise.all([
      kitchenService.getIngredients().catch(() => []),
      kitchenService.getMenu().catch(() => []),
    ]).then(([ingredientList, menuList]) => {
      setIngredients(ingredientList || []);
      setMenuItems(menuList || []);
    });
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await kitchenService.createWastage({
        ...draft,
        quantity: Number(draft.quantity) || 0,
        ingredientId: draft.ingredientId || undefined,
        menuItemId: draft.menuItemId || undefined,
      });
      toast.success("Wastage recorded");
      setOpen(false);
      setDraft(emptyDraft);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not record wastage");
    } finally {
      setSaving(false);
    }
  };

  const review = async (record, action) => {
    try {
      const notes = window.prompt(`${action === "approve" ? "Approval" : "Rejection"} notes (optional)`) || undefined;
      if (action === "approve") await kitchenService.approveWastage(record._id, notes);
      else await kitchenService.rejectWastage(record._id, notes);
      toast.success(`Wastage ${action}d`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${action} wastage`);
    }
  };

  if (loading) return <Spinner label="Loading wastage" />;

  const totalCost = summary.reduce((sum, row) => sum + (row.cost || 0), 0);
  const pending = records.filter((record) => record.status === "PENDING").length;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Food Wastage"
        subtitle="Record, review and cost kitchen waste — approval controls stock deduction"
        icon="🗑️"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["PENDING", "APPROVED", "REJECTED"].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <Button onClick={() => setOpen(true)}><HiOutlinePlus className="w-4 h-4" /> Record wastage</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard label="Records" value={records.length} icon="📋" tone="blue" index={0} />
        <StatCard label="Pending approval" value={pending} icon="⏳" tone="amber" index={1} />
        <StatCard label="Approved cost" value={`₦${totalCost.toLocaleString()}`} icon="💸" tone="rose" index={2} />
        <StatCard label="Reasons tracked" value={summary.length} icon="🏷️" tone="violet" index={3} />
      </div>

      {summary.length > 0 && (
        <Card className="p-4 mb-4">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-2">Approved wastage by reason</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {summary.map((row) => (
              <div key={row._id} className="rounded-lg border border-slate-200 p-2">
                <p className="text-[11px] font-semibold text-slate-500">{row._id.replace(/_/g, " ")}</p>
                <p className="text-sm font-bold text-slate-800">₦{(row.cost || 0).toLocaleString()}</p>
                <p className="text-[11px] text-slate-400">{row.count} records</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {records.map((record, index) => (
          <motion.div key={record._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
            <Card className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-slate-800">
                    {record.itemName || record.ingredientId?.name || record.menuItemId?.name || "Item"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {record.quantity} {record.unit} · {record.reason.replace(/_/g, " ")} ·{" "}
                    {new Date(record.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <StatusBadge status={record.status} />
                  <p className="text-xs font-bold text-rose-600 mt-1">₦{(record.estimatedCost || 0).toLocaleString()}</p>
                </div>
              </div>
              {record.description && <p className="text-xs italic text-slate-500 mt-2">“{record.description}”</p>}
              <p className="text-[11px] text-slate-400 mt-1">
                Reported by {record.reportedBy?.firstName || "staff"}
                {record.approvedBy ? ` · reviewed by ${record.approvedBy.firstName}` : ""}
                {record.stockApplied ? " · stock deducted" : ""}
              </p>
              {record.status === "PENDING" && (
                <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
                  <Button variant="success" onClick={() => review(record, "approve")}>Approve</Button>
                  <Button variant="secondary" onClick={() => review(record, "reject")}>Reject</Button>
                </div>
              )}
              {record.approvalNotes && (
                <Badge tone="slate" className="mt-2">{record.approvalNotes}</Badge>
              )}
            </Card>
          </motion.div>
        ))}
      </div>
      {records.length === 0 && (
        <Card><EmptyState icon="🗑️" title="No wastage recorded" message="Record spoilage, burnt food or overproduction here." /></Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Record wastage">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Ingredient (optional)">
              <select
                className={inputClass}
                value={draft.ingredientId}
                onChange={(event) => {
                  const ingredient = ingredients.find((row) => row._id === event.target.value);
                  setDraft({
                    ...draft,
                    ingredientId: event.target.value,
                    unit: ingredient?.unit || draft.unit,
                  });
                }}
              >
                <option value="">Select ingredient…</option>
                {ingredients.map((ingredient) => (
                  <option key={ingredient._id} value={ingredient._id}>{ingredient.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Menu item (optional)">
              <select className={inputClass} value={draft.menuItemId} onChange={(event) => setDraft({ ...draft, menuItemId: event.target.value })}>
                <option value="">Select item…</option>
                {menuItems.map((item) => (
                  <option key={item._id} value={item._id}>{item.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Item description"><input className={inputClass} value={draft.itemName} onChange={(event) => setDraft({ ...draft, itemName: event.target.value })} /></Field>
            <Field label="Reason" required>
              <select className={inputClass} value={draft.reason} onChange={(event) => setDraft({ ...draft, reason: event.target.value })}>
                {REASONS.map((reason) => (
                  <option key={reason} value={reason}>{reason.replace(/_/g, " ")}</option>
                ))}
              </select>
            </Field>
            <Field label="Quantity" required>
              <input type="number" min="0.01" step="0.01" className={inputClass} required value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: event.target.value })} />
            </Field>
            <Field label="Unit" required>
              <input className={inputClass} required value={draft.unit} onChange={(event) => setDraft({ ...draft, unit: event.target.value })} />
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={2} className={inputClass} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Record wastage"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
