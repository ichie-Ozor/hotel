import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiOutlinePlus } from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import { useKitchenSocket } from "../../utils/useKitchenSocket";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  MiniBar,
  Modal,
  PageHeader,
  Spinner,
  StatCard,
  StatusBadge,
  inputClass,
} from "./ui";

const emptyDraft = {
  menuItemId: "",
  plannedQuantity: 10,
  stationId: "",
  assignedChef: "",
  productionDate: new Date().toISOString().slice(0, 10),
  notes: "",
};

export default function KitchenProduction() {
  const [batches, setBatches] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [stations, setStations] = useState([]);
  const [staff, setStaff] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [completing, setCompleting] = useState(null);
  const [completion, setCompletion] = useState({ actualQuantity: 0, quantityWasted: 0, qualityCheckStatus: "PASSED" });

  const load = async () => {
    try {
      const params = {};
      if (status) params.status = status;
      const data = await kitchenService.getProduction(params);
      setBatches(data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load production");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    Promise.all([
      kitchenService.getMenu().catch(() => []),
      kitchenService.getStations().catch(() => []),
      kitchenService.getStaff().catch(() => []),
    ]).then(([menu, stationList, staffList]) => {
      setMenuItems(menu || []);
      setStations(stationList || []);
      setStaff(staffList || []);
    });
  }, []);

  useKitchenSocket((event) => {
    if (event === "kitchen:production-updated" || event === "socket:connected") load();
  });

  const submit = async (event) => {
    event.preventDefault();
    try {
      await kitchenService.createProduction({
        ...draft,
        plannedQuantity: Number(draft.plannedQuantity) || 0,
        stationId: draft.stationId || undefined,
        assignedChef: draft.assignedChef || undefined,
      });
      toast.success("Production batch planned");
      setOpen(false);
      setDraft(emptyDraft);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not plan production");
    }
  };

  const update = async (batch, payload, message) => {
    try {
      await kitchenService.updateProduction(batch._id, payload);
      toast.success(message);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update batch");
    }
  };

  if (loading) return <Spinner label="Loading production" />;

  const planned = batches.reduce((sum, batch) => sum + (batch.plannedQuantity || 0), 0);
  const actual = batches.reduce((sum, batch) => sum + (batch.actualQuantity || 0), 0);
  const wasted = batches.reduce((sum, batch) => sum + (batch.quantityWasted || 0), 0);

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Production Planning"
        subtitle="Plan batches, record actual output and consume ingredients on completion"
        icon="🍳"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map((option) => (
                <option key={option} value={option}>{option.replace(/_/g, " ")}</option>
              ))}
            </select>
            <Button onClick={() => setOpen(true)}><HiOutlinePlus className="w-4 h-4" /> Plan batch</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard label="Batches" value={batches.length} icon="📦" tone="blue" index={0} />
        <StatCard label="Planned" value={planned} icon="📝" tone="violet" index={1} />
        <StatCard label="Produced" value={actual} icon="✅" tone="emerald" index={2} />
        <StatCard label="Wasted" value={wasted} icon="🗑️" tone="rose" index={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {batches.map((batch, index) => (
          <motion.div key={batch._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
            <Card className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-slate-800">{batch.batchNumber}</p>
                  <p className="text-[11px] text-slate-400">
                    {batch.menuItemId?.name || "Menu item"} · {batch.stationId?.name || "Station"} ·{" "}
                    {new Date(batch.productionDate).toLocaleDateString()}
                  </p>
                </div>
                <StatusBadge status={batch.status} />
              </div>

              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Planned {batch.plannedQuantity} {batch.unit}</span>
                  <span>Actual {batch.actualQuantity || 0} {batch.unit}</span>
                </div>
                <MiniBar value={batch.actualQuantity || 0} max={batch.plannedQuantity || 1} tone="bg-emerald-500" />
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3">
                <Badge tone={batch.qualityCheckStatus === "FAILED" ? "rose" : batch.qualityCheckStatus === "PASSED" ? "emerald" : "slate"}>
                  QC {batch.qualityCheckStatus}
                </Badge>
                {batch.assignedChef && (
                  <Badge tone="blue">
                    {batch.assignedChef.firstName} {batch.assignedChef.lastName}
                  </Badge>
                )}
                {batch.stockApplied && <Badge tone="violet">Ingredients consumed</Badge>}
              </div>

              {batch.ingredientsUsed?.length > 0 && (
                <p className="text-[11px] text-slate-500 mt-2">
                  Used: {batch.ingredientsUsed.map((line) => `${line.quantity}${line.unit} ${line.name}`).join(", ")}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
                {batch.status === "PLANNED" && (
                  <Button onClick={() => update(batch, { status: "IN_PROGRESS" }, "Production started")}>
                    Start production
                  </Button>
                )}
                {batch.status === "IN_PROGRESS" && (
                  <Button
                    variant="success"
                    onClick={() => {
                      setCompleting(batch);
                      setCompletion({
                        actualQuantity: batch.actualQuantity || batch.plannedQuantity,
                        quantityWasted: batch.quantityWasted || 0,
                        qualityCheckStatus: "PASSED",
                      });
                    }}
                  >
                    Complete batch
                  </Button>
                )}
                {["PLANNED", "IN_PROGRESS"].includes(batch.status) && (
                  <Button variant="secondary" onClick={() => update(batch, { status: "CANCELLED" }, "Batch cancelled")}>
                    Cancel
                  </Button>
                )}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
      {batches.length === 0 && (
        <Card><EmptyState icon="🍳" title="No production batches" message="Plan a batch to track planned versus actual output." /></Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Plan production batch">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Menu item" required>
              <select className={inputClass} required value={draft.menuItemId} onChange={(event) => setDraft({ ...draft, menuItemId: event.target.value })}>
                <option value="">Select item…</option>
                {menuItems.map((item) => (
                  <option key={item._id} value={item._id}>{item.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Planned quantity" required>
              <input type="number" min="1" className={inputClass} required value={draft.plannedQuantity} onChange={(event) => setDraft({ ...draft, plannedQuantity: event.target.value })} />
            </Field>
            <Field label="Station">
              <select className={inputClass} value={draft.stationId} onChange={(event) => setDraft({ ...draft, stationId: event.target.value })}>
                <option value="">Auto from menu item</option>
                {stations.map((station) => (
                  <option key={station._id} value={station._id}>{station.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Assigned chef">
              <select className={inputClass} value={draft.assignedChef} onChange={(event) => setDraft({ ...draft, assignedChef: event.target.value })}>
                <option value="">Me</option>
                {staff.map((member) => (
                  <option key={member._id} value={member._id}>{member.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Production date">
              <input type="date" className={inputClass} value={draft.productionDate} onChange={(event) => setDraft({ ...draft, productionDate: event.target.value })} />
            </Field>
          </div>
          <Field label="Notes">
            <textarea rows={2} className={inputClass} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Plan batch</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(completing)} onClose={() => setCompleting(null)} title={`Complete ${completing?.batchNumber || "batch"}`} subtitle="Ingredient stock is deducted based on the recipe and actual quantity">
        <div className="space-y-3">
          <Field label="Actual quantity produced">
            <input type="number" min="0" className={inputClass} value={completion.actualQuantity} onChange={(event) => setCompletion({ ...completion, actualQuantity: event.target.value })} />
          </Field>
          <Field label="Quantity wasted">
            <input type="number" min="0" className={inputClass} value={completion.quantityWasted} onChange={(event) => setCompletion({ ...completion, quantityWasted: event.target.value })} />
          </Field>
          <Field label="Quality check">
            <select className={inputClass} value={completion.qualityCheckStatus} onChange={(event) => setCompletion({ ...completion, qualityCheckStatus: event.target.value })}>
              {["PASSED", "FAILED", "PENDING"].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setCompleting(null)}>Cancel</Button>
            <Button
              variant="success"
              onClick={async () => {
                await update(
                  completing,
                  {
                    status: "COMPLETED",
                    actualQuantity: Number(completion.actualQuantity) || 0,
                    quantityWasted: Number(completion.quantityWasted) || 0,
                    qualityCheckStatus: completion.qualityCheckStatus,
                  },
                  "Batch completed",
                );
                setCompleting(null);
              }}
            >
              Complete and consume stock
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
