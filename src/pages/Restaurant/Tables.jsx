import React, { useState, useEffect } from "react";
import { tableService, sectionService } from "../../services/restaurantService";
import TableCard from "./utilities/TableCard";
import { Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const EMPTY_FORM = {
  tableNumber: "",
  name: "",
  section: "",
  capacity: 2,
  floor: "Ground",
};

export default function Tables() {
  const { hasPermission } = useAuth();
  const canCreateTable = hasPermission("restaurant.tables.create");
  const canChangeStatus = hasPermission("restaurant.tables.update");
  const [tables, setTables] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchTables = async () => {
    try {
      const data = await tableService.getTables();
      setTables(data || []);
    } catch (err) {
      toast.error("Failed to load tables");
    } finally {
      setLoading(false);
    }
  };

  const fetchSections = async () => {
    try {
      const data = await sectionService.getSections();
      setSections(data || []);
    } catch (err) {
      // Sections are optional; tables can still use a free-text section.
    }
  };

  useEffect(() => {
    fetchTables();
    fetchSections();
  }, []);

  const handleStatusChange = async (id, newStatus) => {
    try {
      const updated = await tableService.updateStatus(id, newStatus);
      setTables((prev) => prev.map((t) => (t._id === id ? updated : t)));
    } catch (err) {
      toast.error("Failed to update table status");
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.tableNumber.trim()) return toast.error("Table number is required");
    if (!form.section) return toast.error("Section is required");

    setSaving(true);
    try {
      const created = await tableService.createTable({
        ...form,
        capacity: Number(form.capacity),
      });
      setTables((prev) => [...prev, created]);
      setForm(EMPTY_FORM);
      setShowForm(false);
      toast.success("Table created");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create table");
    } finally {
      setSaving(false);
    }
  };

  const sectionOptions = sections.length
    ? sections.map((section) => section.name)
    : ["Main Dining", "VIP", "Outdoor", "Terrace", "Bar", "Private"];

  const filteredTables =
    filter === "all" ? tables : tables.filter((t) => t.status === filter);

  if (loading)
    return <div className="p-8 text-slate-500">Loading tables...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">
          Floor Plan & Tables
        </h2>
        <div className="flex items-center gap-2">
          {["all", "AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"].map(
            (status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                  filter === status
                    ? "bg-sky-600 text-white"
                    : "bg-white border border-slate-300 text-slate-600"
                }`}
              >
                {status === "all" ? "All" : status}
              </button>
            ),
          )}
          <button
            onClick={() => setShowForm(true)}
            disabled={!canCreateTable}
            title={
              canCreateTable ? undefined : "Your role cannot add tables"
            }
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-semibold text-sm"
          >
            <Plus size={16} /> New Table
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {filteredTables.map((table) => (
          <TableCard
            key={table._id}
            table={table}
            onStatusChange={handleStatusChange}
            canChangeStatus={canChangeStatus}
          />
        ))}
        {filteredTables.length === 0 && (
          <div className="col-span-full text-center text-slate-500 py-12">
            No tables found. Create your first table to start seating guests.
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">
                New Table
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-slate-600">
                Table Number *
                <input
                  value={form.tableNumber}
                  onChange={(e) =>
                    setForm({ ...form, tableNumber: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                  placeholder="T-01"
                />
              </label>
              <label className="text-sm text-slate-600">
                Seats *
                <input
                  type="number"
                  min="1"
                  value={form.capacity}
                  onChange={(e) =>
                    setForm({ ...form, capacity: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
            </div>

            <label className="block text-sm text-slate-600">
              Label
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                placeholder="Window seat"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-slate-600">
                Section *
                <select
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">Select section</option>
                  {sectionOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-600">
                Floor
                <input
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: e.target.value })}
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg"
            >
              {saving ? "Saving..." : "Create Table"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
