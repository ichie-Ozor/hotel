import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  httpGet,
  httpPatch,
  errorMessage,
} from "../../services/reception/http";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  StatusBadge,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "RESERVED",
  "DIRTY",
  "MAINTENANCE",
  "OUT_OF_ORDER",
];

export default function RoomDetail() {
  const { id } = useParams();
  const [room, setRoom] = useState(null);
  const [stay, setStay] = useState(null);
  const [status, setStatus] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [roomRes, staysRes] = await Promise.all([
        httpGet(`/reception/rooms/${id}`),
        httpGet("/reception/current-guests"),
      ]);
      const data = roomRes.data.data;
      setRoom(data);
      setStatus(data.status);
      setNotes(data.notes || "");
      setStay(
        (staysRes.data.data || []).find(
          (record) => String(record.room?._id) === String(data._id),
        ) || null,
      );
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load room"));
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const updateStatus = async (nextStatus) => {
    setBusy(true);
    try {
      await httpPatch(`/reception/rooms/${id}/status`, {
        status: nextStatus,
        notes,
      });
      toast.success(`Room marked ${nextStatus.replace(/_/g, " ")}`);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (!room)
    return <div className="text-center py-12 text-slate-500">Loading room…</div>;

  return (
    <div>
      <PageHeader
        title={`Room ${room.roomNumber}`}
        subtitle={`Floor ${room.floor} • ${room.roomType?.name || "Unassigned type"}`}
        actions={
          <Link className={buttonSecondary} to="/reception/rooms">
            Back to room board
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel className="lg:col-span-2">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Status</p>
              <div className="mt-1">
                <StatusBadge status={room.status} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Base rate
              </p>
              <p className="text-lg font-semibold text-slate-800">
                {formatCurrency(room.roomType?.baseRate || 0)}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                Housekeeping / maintenance status
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  className={inputClass}
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {value.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy || status === room.status}
                  className={buttonPrimary}
                  onClick={() => updateStatus(status)}
                >
                  Update status
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                Room notes
              </label>
              <textarea
                className={inputClass}
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Current occupancy</h2>
          </div>
          {stay ? (
            <div className="p-4 text-sm space-y-2">
              <p className="font-medium text-slate-800">
                {stay.guest?.firstName} {stay.guest?.lastName}
              </p>
              <p className="text-slate-600">{stay.guest?.phone || "No phone"}</p>
              <p className="text-slate-600">
                In: {new Date(stay.checkInDate).toLocaleDateString("en-NG")}
              </p>
              <p className="text-slate-600">
                Out: {new Date(stay.expectedCheckOutDate).toLocaleDateString("en-NG")}
              </p>
              <p className="text-slate-600">
                Balance: <span className="font-semibold">{formatCurrency(stay.balance || 0)}</span>
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link className={buttonSecondary} to={`/reception/folios/${stay._id}`}>
                  Folio
                </Link>
                <Link className={buttonSecondary} to={`/reception/check-out?stayId=${stay._id}`}>
                  Check out
                </Link>
              </div>
              <p className="text-xs text-slate-500 pt-2">
                Move the guest or extend their stay from Current Guests.
              </p>
              <Link
                to="/reception/current-guests"
                className="inline-block text-primary-600 hover:text-primary-800 text-xs font-semibold"
              >
                Open current guests →
              </Link>
            </div>
          ) : (
            <p className="p-6 text-sm text-slate-500">
              No guest checked into this room.
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
