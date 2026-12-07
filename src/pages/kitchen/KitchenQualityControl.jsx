import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiOutlineShieldCheck } from "react-icons/hi";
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

const DEFAULT_CHECKLIST = [
  "Food appearance",
  "Portion size",
  "Presentation",
  "Temperature",
];

export default function KitchenQualityControl() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState({
    status: "PASSED",
    appearance: "",
    temperature: "",
    portionSize: "",
    taste: "",
    presentation: "",
    notes: "",
    rejectionReason: "",
    checklist: [],
  });

  const load = async () => {
    try {
      const result = await kitchenService.getOrders({
        status: "NEW,ACCEPTED,PREPARING,PAUSED,READY",
        limit: 40,
      });
      setOrders(result.orders || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load quality queue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useKitchenSocket((event) => {
    if (event === "socket:connected" || String(event).startsWith("kitchen:order")) load();
  });

  const openCheck = (order, item) => {
    setTarget({ order, item });
    setForm({
      status: "PASSED",
      appearance: item.qualityCheck?.appearance || "",
      temperature: item.qualityCheck?.temperature || "",
      portionSize: item.qualityCheck?.portionSize || "",
      taste: item.qualityCheck?.taste || "",
      presentation: item.qualityCheck?.presentation || "",
      notes: item.qualityCheck?.notes || "",
      rejectionReason: "",
      checklist:
        item.qualityCheck?.checklist?.length > 0
          ? item.qualityCheck.checklist.map((entry) => ({
              label: entry.label,
              required: entry.required !== false,
              passed: Boolean(entry.passed),
            }))
          : DEFAULT_CHECKLIST.map((label) => ({ label, required: false, passed: false })),
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!target) return;
    try {
      await kitchenService.recordQualityCheck(target.order._id, target.item._id, {
        ...form,
        temperature: form.temperature ? Number(form.temperature) : undefined,
      });
      toast.success(`Quality check ${form.status.toLowerCase()}`);
      setTarget(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save quality check");
    }
  };

  if (loading) return <Spinner label="Loading quality queue" />;

  const items = orders.flatMap((order) =>
    (order.items || []).map((item) => ({ order, item })),
  );
  const failed = items.filter(({ item }) => item.qualityCheck?.status === "FAILED");
  const pending = items.filter(
    ({ item }) => item.qualityCheck?.status !== "PASSED" && item.status !== "CANCELLED",
  );

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Quality Control"
        subtitle="Record appearance, temperature, portion and presentation checks before service"
        icon="🛡️"
        actions={<Button variant="secondary" onClick={load}>Refresh queue</Button>}
      />

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] uppercase text-slate-500">In queue</p>
          <p className="text-2xl font-bold text-slate-800">{items.length}</p>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
          <p className="text-[11px] uppercase text-amber-700">Awaiting check</p>
          <p className="text-2xl font-bold text-amber-800">{pending.length}</p>
        </div>
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-4">
          <p className="text-[11px] uppercase text-rose-700">Failed checks</p>
          <p className="text-2xl font-bold text-rose-800">{failed.length}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <Card><EmptyState icon="🛡️" title="Nothing to inspect" message="Active order items will appear here for quality checks." /></Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map(({ order, item }, index) => (
            <motion.div key={item._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }}>
              <Card className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {item.quantity}× {item.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {order.kitchenOrderNumber} · {item.stationId?.name || "Station"} · {item.status}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={item.status} />
                    <Badge
                      tone={
                        item.qualityCheck?.status === "PASSED"
                          ? "emerald"
                          : item.qualityCheck?.status === "FAILED"
                            ? "rose"
                            : "slate"
                      }
                    >
                      QC {item.qualityCheck?.status || "PENDING"}
                    </Badge>
                  </div>
                </div>
                {item.qualityCheck?.notes && (
                  <p className="text-xs italic text-slate-500 mt-2">“{item.qualityCheck.notes}”</p>
                )}
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <Button variant="secondary" onClick={() => openCheck(order, item)}>
                    <HiOutlineShieldCheck className="w-4 h-4" /> Record quality check
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Quality check · ${target?.item?.name || ""}`}
        subtitle={target?.order?.kitchenOrderNumber}
      >
        {target && (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Result" required>
                <select className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option value="PASSED">Passed</option>
                  <option value="FAILED">Failed</option>
                </select>
              </Field>
              <Field label="Temperature (°C)">
                <input type="number" step="0.1" className={inputClass} value={form.temperature} onChange={(event) => setForm({ ...form, temperature: event.target.value })} />
              </Field>
              <Field label="Appearance">
                <input className={inputClass} value={form.appearance} onChange={(event) => setForm({ ...form, appearance: event.target.value })} placeholder="e.g. even colour" />
              </Field>
              <Field label="Portion size">
                <input className={inputClass} value={form.portionSize} onChange={(event) => setForm({ ...form, portionSize: event.target.value })} placeholder="e.g. standard" />
              </Field>
              <Field label="Taste assessment">
                <input className={inputClass} value={form.taste} onChange={(event) => setForm({ ...form, taste: event.target.value })} />
              </Field>
              <Field label="Presentation">
                <input className={inputClass} value={form.presentation} onChange={(event) => setForm({ ...form, presentation: event.target.value })} />
              </Field>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 mb-2">Checklist</p>
              <div className="space-y-1">
                {form.checklist.map((entry, index) => (
                  <label key={index} className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2">
                    <span className="text-sm text-slate-700">{entry.label}</span>
                    <input
                      type="checkbox"
                      checked={entry.passed}
                      onChange={(event) => {
                        const checklist = [...form.checklist];
                        checklist[index] = { ...entry, passed: event.target.checked };
                        setForm({ ...form, checklist });
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>

            <Field label="Notes">
              <textarea rows={2} className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
            </Field>
            {form.status === "FAILED" && (
              <Field label="Rejection reason" required>
                <input className={inputClass} required value={form.rejectionReason} onChange={(event) => setForm({ ...form, rejectionReason: event.target.value })} />
              </Field>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="secondary" onClick={() => setTarget(null)}>Cancel</Button>
              <Button type="submit" variant={form.status === "PASSED" ? "success" : "danger"}>
                Save check
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
