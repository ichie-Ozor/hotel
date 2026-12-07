import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getApi } from "../../utils/api";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  StatusBadge,
  EmptyRow,
  thClass,
  tdClass,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

export default function GuestProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [guest, setGuest] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getApi(
      `/reception/guests/${id}`,
      (res) => active && setGuest(res.data.data),
      () => active && setGuest(null),
    );

    getApi(
      `/reception/guests/${id}/history`,
      (res) => active && setHistory(res.data.data),
      () => active && setHistory(null),
    );

    setLoading(false);
    return () => {
      active = false;
    };
  }, [id]);

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">Loading profile...</div>
    );
  if (!guest)
    return <div className="text-center py-12 text-rose-600">Guest not found</div>;

  const summary = history?.summary;

  return (
    <div>
      <PageHeader
        title={`${guest.firstName} ${guest.lastName}${guest.isVip ? " • VIP" : ""}`}
        subtitle={`${guest.phone} • ${guest.email || "No email provided"}`}
        actions={
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => navigate(-1)}
          >
            ← Back
          </button>
        }
      />

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {[
            ["Reservations", summary.totalReservations],
            ["Completed stays", summary.totalStays],
            ["Total nights", summary.totalNights],
            ["Lifetime value", formatCurrency(summary.lifetimeValue)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="bg-white rounded-xl border border-slate-200 p-4"
            >
              <p className="text-xs text-slate-500 uppercase tracking-wide">
                {label}
              </p>
              <p className="text-xl font-bold text-slate-800 mt-1">{value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Panel className="lg:col-span-2">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Guest details</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 p-5 text-sm">
            <div>
              <p className="text-slate-500 mb-1">Nationality</p>
              <p className="font-medium text-slate-800">
                {guest.nationality || "N/A"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">ID</p>
              <p className="font-medium text-slate-800">
                {guest.idNumber || "N/A"} ({guest.idType || "None"})
              </p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Address</p>
              <p className="font-medium text-slate-800">
                {[guest.address, guest.city, guest.state].filter(Boolean).join(", ") ||
                  "N/A"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Company</p>
              <p className="font-medium text-slate-800">{guest.company || "N/A"}</p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Emergency contact</p>
              <p className="font-medium text-slate-800">
                {guest.emergencyContactName || "N/A"}{" "}
                {guest.emergencyContactPhone || ""}
              </p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Notes</p>
              <p className="font-medium text-slate-800">{guest.notes || "None"}</p>
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Stay history</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {!history?.stays?.length ? (
              <p className="p-5 text-sm text-slate-500">No stays recorded yet.</p>
            ) : (
              history.stays.map((stay) => (
                <div key={stay._id} className="p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-800">
                      Room {stay.room?.roomNumber || "—"}
                    </p>
                    <StatusBadge status={stay.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {shortDate(stay.checkInDate)} →{" "}
                    {shortDate(stay.actualCheckOutDate || stay.expectedCheckOutDate)}
                  </p>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>

      <Panel>
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-sm">Reservations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Reservation</th>
                <th className={thClass}>Room</th>
                <th className={thClass}>Check-in</th>
                <th className={thClass}>Check-out</th>
                <th className={thClass}>Rate</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!history?.reservations?.length ? (
                <EmptyRow colSpan={6} message="No reservations recorded yet." />
              ) : (
                history.reservations.map((reservation) => (
                  <tr key={reservation._id} className="hover:bg-slate-50">
                    <td className={tdClass}>{reservation.reservationNumber}</td>
                    <td className={tdClass}>
                      {reservation.room
                        ? `Room ${reservation.room.roomNumber}`
                        : "Unassigned"}
                    </td>
                    <td className={tdClass}>{shortDate(reservation.checkInDate)}</td>
                    <td className={tdClass}>{shortDate(reservation.checkOutDate)}</td>
                    <td className={tdClass}>{formatCurrency(reservation.rate)}</td>
                    <td className={tdClass}>
                      <StatusBadge status={reservation.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
