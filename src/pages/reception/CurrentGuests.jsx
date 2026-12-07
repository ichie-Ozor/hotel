import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { httpGet, errorMessage } from "../../services/reception/http";
import { stayService } from "../../services/reception/stayService";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  Modal,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

export default function CurrentGuests() {
  const [stays, setStays] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");

  const [transferStay, setTransferStay] = useState(null);
  const [targetRoom, setTargetRoom] = useState("");
  const [transferReason, setTransferReason] = useState("");

  const [extendStay, setExtendStay] = useState(null);
  const [newCheckOut, setNewCheckOut] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [staysRes, roomsRes] = await Promise.all([
        httpGet("/reception/current-guests"),
        httpGet("/reception/rooms"),
      ]);
      setStays(staysRes.data.data || []);
      setRooms(roomsRes.data.data || []);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load current guests"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const availableRooms = useMemo(
    () =>
      rooms.filter(
        (room) =>
          room.status === "AVAILABLE" &&
          String(room._id) !== String(transferStay?.room?._id),
      ),
    [rooms, transferStay],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return stays;
    return stays.filter((stay) =>
      [
        stay.guest?.firstName,
        stay.guest?.lastName,
        stay.guest?.phone,
        stay.room?.roomNumber,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [stays, search]);

  const submitTransfer = async () => {
    if (!targetRoom) return toast.error("Select a target room");
    setBusy(true);
    try {
      await stayService.transferRoom(transferStay._id, {
        newRoomId: targetRoom,
        reason: transferReason,
      });
      toast.success("Guest transferred");
      setTransferStay(null);
      setTargetRoom("");
      setTransferReason("");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const submitExtension = async () => {
    if (!newCheckOut) return toast.error("Choose a new check-out date");
    setBusy(true);
    try {
      const res = await stayService.extendStay(extendStay._id, {
        newCheckOutDate: newCheckOut,
      });
      toast.success(
        `Extended by ${res.data.data.extraNights} night(s) — ${formatCurrency(
          res.data.data.extraCharge,
        )} billed`,
      );
      setExtendStay(null);
      setNewCheckOut("");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Current guests"
        subtitle="In-house guests, balances, room moves and stay extensions"
        actions={
          <input
            className={`${inputClass} md:w-64`}
            placeholder="Filter by guest, phone or room"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        }
      />

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Guest</th>
                <th className={thClass}>Room</th>
                <th className={thClass}>Check-in</th>
                <th className={thClass}>Expected out</th>
                <th className={thClass}>Balance</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={6} message="Loading current guests…" />
              ) : filtered.length === 0 ? (
                <EmptyRow colSpan={6} message="No guests are currently checked in." />
              ) : (
                filtered.map((stay) => (
                  <tr key={stay._id} className="hover:bg-slate-50">
                    <td className={tdClass}>
                      <div className="font-medium text-slate-800">
                        {stay.guest?.firstName} {stay.guest?.lastName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {stay.guest?.phone || "No phone"}
                      </div>
                    </td>
                    <td className={tdClass}>
                      {stay.room ? (
                        <Link
                          to={`/reception/rooms/${stay.room._id}`}
                          className="text-primary-600 hover:text-primary-800 font-medium"
                        >
                          Room {stay.room.roomNumber}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={tdClass}>{shortDate(stay.checkInDate)}</td>
                    <td className={tdClass}>{shortDate(stay.expectedCheckOutDate)}</td>
                    <td className={tdClass}>
                      <span
                        className={
                          (stay.balance || 0) > 0
                            ? "font-semibold text-rose-600"
                            : "font-semibold text-emerald-600"
                        }
                      >
                        {formatCurrency(stay.balance || 0)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => {
                            setTransferStay(stay);
                            setTargetRoom("");
                            setTransferReason("");
                          }}
                        >
                          Transfer
                        </button>
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => {
                            setExtendStay(stay);
                            setNewCheckOut("");
                          }}
                        >
                          Extend
                        </button>
                        <Link
                          className={buttonSecondary}
                          to={`/reception/folios/${stay._id}`}
                        >
                          Folio
                        </Link>
                        <Link
                          className={buttonPrimary}
                          to={`/reception/check-out?stayId=${stay._id}`}
                        >
                          Check out
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={Boolean(transferStay)}
        title="Transfer guest to another room"
        onClose={() => setTransferStay(null)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setTransferStay(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={buttonPrimary}
              disabled={busy || !targetRoom}
              onClick={submitTransfer}
            >
              Transfer guest
            </button>
          </>
        }
      >
        {transferStay && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">
              {transferStay.guest?.firstName} {transferStay.guest?.lastName} is in
              room {transferStay.room?.roomNumber}. The old room is sent to
              housekeeping automatically.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                Target room
              </label>
              <select
                className={inputClass}
                value={targetRoom}
                onChange={(event) => setTargetRoom(event.target.value)}
              >
                <option value="">Select a room…</option>
                {availableRooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    Room {room.roomNumber} • floor {room.floor} •{" "}
                    {room.roomType?.name || "Standard"}
                  </option>
                ))}
              </select>
              {availableRooms.length === 0 && (
                <p className="text-xs text-rose-600 mt-2">
                  No free rooms right now. Mark a room available after housekeeping.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                Reason
              </label>
              <input
                className={inputClass}
                value={transferReason}
                onChange={(event) => setTransferReason(event.target.value)}
                placeholder="e.g. air-conditioning fault"
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(extendStay)}
        title="Extend stay"
        onClose={() => setExtendStay(null)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setExtendStay(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={buttonPrimary}
              disabled={busy || !newCheckOut}
              onClick={submitExtension}
            >
              Extend stay
            </button>
          </>
        }
      >
        {extendStay && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">
              Current check-out:{" "}
              <strong>{shortDate(extendStay.expectedCheckOutDate)}</strong> • rate{" "}
              {formatCurrency(extendStay.roomRate)} per night.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                New check-out date
              </label>
              <input
                type="date"
                className={inputClass}
                value={newCheckOut}
                onChange={(event) => setNewCheckOut(event.target.value)}
              />
            </div>
            <p className="text-xs text-slate-500">
              Extra nights are posted to the guest folio as a room charge.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
