import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { reservationService } from "../../services/reception/reservationService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  StatusBadge,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
} from "./components/ReceptionWidgets";

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

export default function ReservationDetail() {
  const { id } = useParams();
  const [reservation, setReservation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await reservationService.getReservation(id);
      setReservation(res.data.data);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load reservation"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const run = async (request, successMessage) => {
    setBusy(true);
    try {
      await request();
      toast.success(successMessage);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading)
    return <div className="text-center py-12 text-slate-500">Loading reservation…</div>;
  if (!reservation)
    return <div className="text-center py-12 text-rose-600">Reservation not found</div>;

  const guest = reservation.guest;
  const rows = [
    ["Reservation number", reservation.reservationNumber],
    ["Status", <StatusBadge status={reservation.status} />],
    ["Guest", guest ? `${guest.firstName} ${guest.lastName}` : "—"],
    ["Phone", guest?.phone || "—"],
    [
      "Room",
      reservation.room
        ? `Room ${reservation.room.roomNumber} (floor ${reservation.room.floor})`
        : "Not assigned",
    ],
    ["Room type", reservation.roomTypeId?.name || "—"],
    ["Check-in", formatDate(reservation.checkInDate)],
    ["Check-out", formatDate(reservation.checkOutDate)],
    ["Nights", reservation.numberOfNights],
    ["Rate per night", formatCurrency(reservation.rate)],
    ["Discount", formatCurrency(reservation.discount)],
    ["Deposit", formatCurrency(reservation.deposit)],
    ["Payment status", <StatusBadge status={reservation.paymentStatus} />],
    ["Booking source", reservation.bookingSource],
    ["Special requests", reservation.specialRequests || "—"],
  ];

  return (
    <div>
      <PageHeader
        title={`Reservation ${reservation.reservationNumber}`}
        subtitle="Reservation detail, status transitions and check-in"
        actions={
          <>
            {reservation.status === "PENDING" && (
              <button
                type="button"
                disabled={busy}
                className={buttonPrimary}
                onClick={() =>
                  run(
                    () => reservationService.confirmReservation(id),
                    "Reservation confirmed",
                  )
                }
              >
                Confirm
              </button>
            )}
            {["PENDING", "CONFIRMED"].includes(reservation.status) && (
              <button
                type="button"
                disabled={busy || !reservation.room}
                className={buttonPrimary}
                onClick={() =>
                  run(
                    () => reservationService.checkInReservation(id),
                    "Guest checked in",
                  )
                }
              >
                Check in
              </button>
            )}
            {reservation.status === "CHECKED_IN" && (
              <Link className={buttonSecondary} to="/reception/current-guests">
                Find in current guests
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel className="lg:col-span-2">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th className="px-4 py-3 text-left text-slate-500 font-medium w-56">
                    {label}
                  </th>
                  <td className="px-4 py-3 text-slate-800">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <div className="space-y-6">
          <Panel>
            <div className="p-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800 text-sm">Cancellation</h2>
            </div>
            <div className="p-4 space-y-3">
              <input
                className={inputClass}
                placeholder="Reason for cancellation / no-show"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy || !reason.trim()}
                  className={buttonDanger}
                  onClick={() =>
                    run(
                      () => reservationService.cancelReservation(id, reason),
                      "Reservation cancelled",
                    )
                  }
                >
                  Cancel booking
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className={buttonSecondary}
                  onClick={() =>
                    run(
                      () =>
                        reservationService.markNoShow(
                          id,
                          reason || "Guest did not arrive",
                        ),
                      "Marked as no-show",
                    )
                  }
                >
                  No-show
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Cancelling releases the room and is written to the reception activity log.
              </p>
            </div>
          </Panel>

          <Panel>
            <div className="p-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800 text-sm">Audit trail</h2>
            </div>
            <div className="p-4 text-xs text-slate-600 space-y-1">
              <p>Created: {formatDate(reservation.createdAt)}</p>
              <p>Confirmed: {reservation.confirmedBy ? formatDate(reservation.confirmedAt) : "—"}</p>
              <p>Checked in: {reservation.checkedInBy ? formatDate(reservation.actualCheckInDate) : "—"}</p>
              <p>Checked out: {reservation.checkedOutBy ? formatDate(reservation.actualCheckOutDate) : "—"}</p>
              <Link
                to="/reception/activity"
                className="inline-block mt-2 text-primary-600 hover:text-primary-800 font-medium"
              >
                Open activity log →
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
