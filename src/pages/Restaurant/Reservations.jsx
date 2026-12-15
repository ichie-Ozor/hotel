import React, { useState, useEffect } from "react";
import { reservationService, tableService } from "../../services/restaurantService";
import { CalendarDays, Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SEATED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

const toLocalInput = (date) => {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
};

const emptyForm = () => ({
  guestName: "",
  guestPhone: "",
  guestEmail: "",
  partySize: 2,
  reservationDate: toLocalInput(new Date()),
  durationMinutes: 90,
  tableId: "",
  notes: "",
});

export default function Reservations() {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("restaurant.reservations.create");
  const canUpdate = hasPermission("restaurant.reservations.update");
  const canDelete = hasPermission("restaurant.reservations.delete");
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const data = await reservationService.getReservations({
        status: statusFilter,
        date: dateFilter,
        limit: 100,
      });
      setReservations(data?.reservations || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load reservations");
    } finally {
      setLoading(false);
    }
  };

  const fetchTables = async () => {
    try {
      const data = await tableService.getTables();
      setTables(data || []);
    } catch (err) {
      // A reservation can still be taken without assigning a table.
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  useEffect(() => {
    fetchReservations();
  }, [statusFilter, dateFilter]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.guestName.trim() || !form.guestPhone.trim()) {
      return toast.error("Guest name and phone are required");
    }

    setSaving(true);
    try {
      await reservationService.createReservation({
        ...form,
        partySize: Number(form.partySize),
        durationMinutes: Number(form.durationMinutes),
        tableId: form.tableId || undefined,
        section: tables.find((t) => t._id === form.tableId)?.section,
        reservationDate: new Date(form.reservationDate).toISOString(),
      });
      toast.success("Reservation created");
      setShowForm(false);
      setForm(emptyForm());
      fetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create reservation");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (reservation, status) => {
    try {
      await reservationService.updateReservation(reservation._id, { status });
      toast.success("Reservation updated");
      fetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update reservation");
    }
  };

  const handleCancel = async (reservation) => {
    if (!window.confirm(`Cancel the reservation for ${reservation.guestName}?`)) {
      return;
    }
    try {
      await reservationService.deleteReservation(reservation._id);
      toast.success("Reservation cancelled");
      fetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel reservation");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-slate-800">Reservations</h2>
        <div className="flex gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowForm(true)}
            disabled={!canCreate}
            title={
              canCreate ? undefined : "Your role cannot take reservations"
            }
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-semibold text-sm"
          >
            <Plus size={16} /> New Reservation
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-slate-500">Loading reservations...</div>
        ) : reservations.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarDays className="mx-auto text-slate-400 mb-4" size={44} />
            <p className="text-slate-600 font-medium">No reservations found</p>
            <p className="text-sm text-slate-500 mt-1">
              Book a table for a guest to see it here.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Guest</th>
                <th className="px-6 py-3">Party</th>
                <th className="px-6 py-3">When</th>
                <th className="px-6 py-3">Table</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reservations.map((reservation) => (
                <tr key={reservation._id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-800">
                      {reservation.guestName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {reservation.guestPhone}
                    </p>
                  </td>
                  <td className="px-6 py-4">{reservation.partySize}</td>
                  <td className="px-6 py-4">
                    {new Date(reservation.reservationDate).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    {reservation.tableId?.tableNumber || "—"}
                    {reservation.tableId?.section && (
                      <span className="text-xs text-slate-500">
                        {" "}
                        · {reservation.tableId.section}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={reservation.status}
                      disabled={!canUpdate}
                      title={
                        canUpdate
                          ? undefined
                          : "Your role cannot change a reservation"
                      }
                      onChange={(e) =>
                        handleStatusChange(reservation, e.target.value)
                      }
                      className="border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleCancel(reservation)}
                      disabled={!canDelete}
                      title={
                        canDelete
                          ? undefined
                          : "Your role cannot cancel a reservation"
                      }
                      className="text-xs px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">
                New Reservation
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
                Guest name *
                <input
                  value={form.guestName}
                  onChange={(e) =>
                    setForm({ ...form, guestName: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="text-sm text-slate-600">
                Phone *
                <input
                  value={form.guestPhone}
                  onChange={(e) =>
                    setForm({ ...form, guestPhone: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="text-sm text-slate-600">
                Email
                <input
                  type="email"
                  value={form.guestEmail}
                  onChange={(e) =>
                    setForm({ ...form, guestEmail: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="text-sm text-slate-600">
                Party size *
                <input
                  type="number"
                  min="1"
                  value={form.partySize}
                  onChange={(e) =>
                    setForm({ ...form, partySize: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="text-sm text-slate-600 col-span-2">
                Date & time *
                <input
                  type="datetime-local"
                  value={form.reservationDate}
                  onChange={(e) =>
                    setForm({ ...form, reservationDate: e.target.value })
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="text-sm text-slate-600 col-span-2">
                Table (optional)
                <select
                  value={form.tableId}
                  onChange={(e) => setForm({ ...form, tableId: e.target.value })}
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">Assign later</option>
                  {tables.map((table) => (
                    <option key={table._id} value={table._id}>
                      {table.tableNumber} · {table.section} ({table.capacity}{" "}
                      seats)
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-600 col-span-2">
                Notes
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg"
            >
              {saving ? "Saving..." : "Create Reservation"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
