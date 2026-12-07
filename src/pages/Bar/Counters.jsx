import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Plus, MapPin, Users, ArrowRight, Store } from "lucide-react";
import { barCounterService } from "../../services/barService";
import {
  PageHeader,
  Modal,
  Field,
  inputClass,
  primaryButton,
  secondaryButton,
  EmptyState,
} from "./utilities/ui";

const EMPTY = {
  name: "",
  location: "",
  description: "",
  stockLocation: "Bar Store",
  isActive: true,
};

export default function Counters() {
  const [counters, setCounters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setCounters(
        await barCounterService.list({ includeInactive: true }),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load counters");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (counter) => {
    setEditing(counter);
    setForm({
      name: counter.name || "",
      location: counter.location || "",
      description: counter.description || "",
      stockLocation: counter.stockLocation || "Bar Store",
      isActive: counter.isActive,
    });
    setOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("Counter name is required");
    setSaving(true);
    try {
      if (editing) {
        await barCounterService.update(editing._id, form);
        toast.success("Counter updated");
      } else {
        await barCounterService.create(form);
        toast.success("Counter created");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (counter) => {
    if (!window.confirm(`Deactivate ${counter.name}?`)) return;
    try {
      await barCounterService.remove(counter._id);
      toast.success("Counter deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to deactivate");
    }
  };

  if (loading)
    return <div className="p-8 text-slate-500">Loading counters...</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bar Counters"
        subtitle="Main bar, poolside, lounge, rooftop — each counter has its own staff and stock"
        actions={
          <button onClick={openCreate} className={primaryButton}>
            <Plus size={16} /> New counter
          </button>
        }
      />

      {counters.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<Store size={26} />}
            title="No bar counters yet"
            description="Create your first counter to start taking beverage orders."
            action={
              <button onClick={openCreate} className={primaryButton}>
                <Plus size={16} /> Create counter
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {counters.map((counter, index) => (
            <motion.div
              key={counter._id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              whileHover={{ y: -3 }}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      counter.isActive
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Store size={19} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{counter.name}</h3>
                    <p className="text-xs text-slate-500">
                      {counter.code || "Bar counter"}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${
                    counter.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-50 text-slate-500 border-slate-200"
                  }`}
                >
                  {counter.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <MapPin size={14} className="text-slate-400" />
                  {counter.location || "Location not set"}
                </p>
                <p className="flex items-center gap-2">
                  <Users size={14} className="text-slate-400" />
                  {counter.assignedStaff?.length || 0} assigned staff
                </p>
                <p className="text-xs text-slate-400">
                  Stock location: {counter.stockLocation || "Bar Store"}
                </p>
              </div>

              {counter.description && (
                <p className="mt-3 text-xs text-slate-500 line-clamp-2">
                  {counter.description}
                </p>
              )}

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/bar/counters/${counter._id}`}
                  className="text-xs font-semibold text-amber-600 inline-flex items-center gap-1"
                >
                  Open counter <ArrowRight size={13} />
                </Link>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(counter)}
                    className="text-xs px-2 py-1 rounded-lg hover:bg-slate-100 text-slate-600"
                  >
                    Edit
                  </button>
                  {counter.isActive && (
                    <button
                      onClick={() => deactivate(counter)}
                      className="text-xs px-2 py-1 rounded-lg hover:bg-rose-50 text-rose-600"
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? `Edit ${editing.name}` : "New bar counter"}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="counter-form"
              disabled={saving}
              className={primaryButton}
            >
              {saving ? "Saving..." : "Save counter"}
            </button>
          </>
        }
      >
        <form id="counter-form" onSubmit={save} className="space-y-4">
          <Field label="Counter name">
            <input
              className={inputClass}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Poolside Bar"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Location">
              <input
                className={inputClass}
                value={form.location}
                onChange={(event) =>
                  setForm({ ...form, location: event.target.value })
                }
                placeholder="By the pool, level 2"
              />
            </Field>
            <Field label="Stock location">
              <input
                className={inputClass}
                value={form.stockLocation}
                onChange={(event) =>
                  setForm({ ...form, stockLocation: event.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Description">
            <textarea
              className={inputClass}
              rows={3}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
            />
          </Field>
          {editing && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  setForm({ ...form, isActive: event.target.checked })
                }
              />
              Counter is active
            </label>
          )}
        </form>
      </Modal>
    </div>
  );
}
