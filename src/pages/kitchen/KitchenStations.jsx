import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiOutlinePlus, HiOutlineUserAdd } from "react-icons/hi";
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
  inputClass,
} from "./ui";

const STATION_TYPES = [
  "MAIN_KITCHEN", "GRILL", "FRYING", "PASTRY", "BAKERY", "SALAD",
  "COLD_KITCHEN", "BREAKFAST", "DESSERT", "PIZZA", "AFRICAN",
  "CONTINENTAL", "BUTCHERY", "GARNISH", "CUSTOM",
];

const emptyForm = { name: "", description: "", stationType: "CUSTOM", displayOrder: 0, isActive: true };

export default function KitchenStations() {
  const [stations, setStations] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [assigning, setAssigning] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState([]);

  const load = async () => {
    try {
      const [stationList, staffList] = await Promise.all([
        kitchenService.getStations({ includeInactive: true }),
        kitchenService.getStaff().catch(() => []),
      ]);
      setStations(stationList || []);
      setStaff(staffList || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load stations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    try {
      if (editing) {
        await kitchenService.updateStation(editing._id, form);
        toast.success("Station updated");
      } else {
        await kitchenService.createStation(form);
        toast.success("Station created");
      }
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save station");
    }
  };

  const deactivate = async (station) => {
    if (!window.confirm(`Deactivate ${station.name}?`)) return;
    try {
      await kitchenService.deleteStation(station._id);
      toast.success("Station deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not deactivate station");
    }
  };

  const openAssign = (station) => {
    setAssigning(station);
    setSelectedStaff((station.assignedStaff || []).map((member) => member._id));
  };

  const saveAssignment = async () => {
    try {
      await kitchenService.assignStaffToStation(assigning._id, selectedStaff);
      toast.success("Staff assignment saved");
      setAssigning(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not assign staff");
    }
  };

  if (loading) return <Spinner label="Loading stations" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Kitchen Stations"
        subtitle="Each station gets its own filtered KDS view and workload"
        icon="🔥"
        actions={
          <Button onClick={() => { setEditing(null); setForm(emptyForm); setFormOpen(true); }}>
            <HiOutlinePlus className="w-4 h-4" /> New station
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {stations.map((station, index) => (
          <motion.div
            key={station._id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.035 }}
            whileHover={{ y: -3 }}
          >
            <Card className={`p-4 h-full ${station.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-800">{station.name}</h3>
                  <p className="text-[11px] uppercase tracking-wide text-slate-400">
                    {(station.stationType || "CUSTOM").replace(/_/g, " ")}
                  </p>
                </div>
                <Badge tone={station.isActive ? "emerald" : "rose"}>
                  {station.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-sm text-slate-500 mt-2 min-h-10">
                {station.description || "No description"}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                <Badge tone="blue">{(station.assignedStaff || []).length} chefs</Badge>
                <Badge tone="violet">{(station.menuItems || []).length} menu items</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditing(station);
                    setForm({
                      name: station.name,
                      description: station.description || "",
                      stationType: station.stationType || "CUSTOM",
                      displayOrder: station.displayOrder || 0,
                      isActive: station.isActive,
                    });
                    setFormOpen(true);
                  }}
                >
                  Edit
                </Button>
                <Button variant="secondary" onClick={() => openAssign(station)}>
                  <HiOutlineUserAdd className="w-4 h-4" /> Assign staff
                </Button>
                {station.isActive && (
                  <Button variant="danger" onClick={() => deactivate(station)}>
                    Deactivate
                  </Button>
                )}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
      {stations.length === 0 && (
        <Card><EmptyState icon="🔥" title="No stations yet" message="Create your first station to start routing orders." /></Card>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Edit station" : "New station"}>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Station name" required>
              <input className={inputClass} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Station type">
              <select className={inputClass} value={form.stationType} onChange={(event) => setForm({ ...form, stationType: event.target.value })}>
                {STATION_TYPES.map((type) => (
                  <option key={type} value={type}>{type.replace(/_/g, " ")}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={2} className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Display order">
              <input type="number" className={inputClass} value={form.displayOrder} onChange={(event) => setForm({ ...form, displayOrder: Number(event.target.value) })} />
            </Field>
            <Field label="Active">
              <label className="flex items-center gap-2 mt-2 text-sm text-slate-600">
                <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                Station accepts orders
              </label>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save changes" : "Create station"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(assigning)} onClose={() => setAssigning(null)} title={`Assign staff · ${assigning?.name || ""}`}>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {staff.map((member) => (
            <label key={member._id} className="flex items-center justify-between gap-3 border border-slate-200 rounded-lg px-3 py-2">
              <span>
                <span className="block text-sm font-medium text-slate-700">{member.name}</span>
                <span className="block text-[11px] text-slate-400">
                  {(member.kitchenRole || member.role || "").replace(/_/g, " ")}
                </span>
              </span>
              <input
                type="checkbox"
                checked={selectedStaff.includes(member._id)}
                onChange={(event) =>
                  setSelectedStaff((current) =>
                    event.target.checked
                      ? [...current, member._id]
                      : current.filter((id) => id !== member._id),
                  )
                }
              />
            </label>
          ))}
          {staff.length === 0 && <p className="text-sm text-slate-500">No kitchen staff found. Create them in User Management.</p>}
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="secondary" onClick={() => setAssigning(null)}>Cancel</Button>
          <Button onClick={saveAssignment}>Save assignment</Button>
        </div>
      </Modal>
    </div>
  );
}
