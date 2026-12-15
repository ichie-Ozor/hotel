import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { roomService } from "../../../services/reception/roomService";
import { stayService } from "../../../services/reception/stayService";
import { reservationService } from "../../../services/reception/reservationService";
import { errorMessage } from "../../../services/reception/http";
import { formatCurrency } from "../../../utils/formatCurrency";
import {
  Modal,
  StatusBadge,
  buttonPrimary,
  buttonSecondary,
} from "./ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

export default function RoomDetailsModal({ room, open, onClose }) {
  const [detail, setDetail] = useState(null);
  const [stay, setStay] = useState(null);
  const [reservation, setReservation] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !room) return;
    let active = true;
    setLoading(true);
    setDetail(null);
    setStay(null);
    setReservation(null);

    const load = async () => {
      try {
        const [roomRes, staysRes] = await Promise.all([
          roomService.getRoom(room._id),
          stayService.getCurrentGuests(),
        ]);
        if (!active) return;
        const roomData = roomRes.data.data;
        setDetail(roomData);
        const match =
          (staysRes.data.data || []).find(
            (record) => String(record.room?._id) === String(room._id),
          ) || null;
        setStay(match);

        if (!match && roomData.status === "RESERVED") {
          const reservations = await reservationService.getReservations({
            room: room._id,
            status: "CONFIRMED",
          });
          if (!active) return;
          setReservation((reservations.data.data || [])[0] || null);
        }
      } catch (error) {
        toast.error(errorMessage(error, "Could not load this room"));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [open, room]);

  if (!open || !room) return null;

  const status = detail?.status || room.status;
  const balance = stay?.balance || stay?.folio?.balance || 0;

  return (
    <Modal
      open={open}
      title={`Room ${room.roomNumber}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={buttonSecondary} onClick={onClose}>
            Close
          </button>
          <Link className={buttonPrimary} to={`/reception/rooms/${room._id}`}>
            Open room page
          </Link>
        </>
      }
    >
      {loading ? (
        <p className="text-sm text-slate-500">Loading room…</p>
      ) : (
        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-slate-500">Room type</p>
              <p className="font-semibold text-slate-900">
                {detail?.roomType?.name || room.roomType || "—"}
              </p>
            </div>
            <StatusBadge status={status} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-slate-500">Floor</p>
              <p className="font-medium text-slate-800">
                {detail?.floor ?? room.floor}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Nightly rate</p>
              <p className="font-medium text-slate-800">
                {formatCurrency(detail?.roomType?.baseRate || 0)}
              </p>
            </div>
          </div>

          {stay && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Guest in the room
              </p>
              <p className="font-semibold text-slate-900">
                {stay.guest?.firstName} {stay.guest?.lastName}
              </p>
              <p className="text-slate-600">
                {stay.guest?.phone || "No phone"} · checked in{" "}
                {shortDate(stay.checkInDate)}
              </p>
              <p className="text-slate-600">
                Leaves {shortDate(stay.expectedCheckOutDate)}
              </p>
              <p className="font-semibold text-slate-900">
                Amount remaining {formatCurrency(balance)}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  className={buttonSecondary}
                  to={`/reception/folios/${stay._id}`}
                >
                  View guest bill
                </Link>
                <Link
                  className={buttonPrimary}
                  to={`/reception/check-out?stayId=${stay._id}`}
                >
                  Check out
                </Link>
              </div>
            </div>
          )}

          {!stay && reservation && (
            <div className="rounded-lg bg-sky-50 border border-sky-200 p-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                Expected booking
              </p>
              <p className="font-semibold text-slate-900">
                {reservation.guest?.firstName} {reservation.guest?.lastName}
              </p>
              <p className="text-slate-700">
                Arrives {shortDate(reservation.checkInDate)} · leaves{" "}
                {shortDate(reservation.checkOutDate)}
              </p>
              <p className="text-slate-700">
                Booking {reservation.reservationNumber}
              </p>
            </div>
          )}

          {!stay && !reservation && status !== "OCCUPIED" && (
            <p className="text-slate-600">
              {status === "DIRTY"
                ? "This room needs cleaning before a new guest can use it."
                : status === "MAINTENANCE"
                  ? "Repair work is going on in this room."
                  : status === "OUT_OF_ORDER"
                    ? "This room cannot be sold right now."
                    : "This room is free and ready for a guest."}
            </p>
          )}

          {detail?.notes && (
            <p className="text-xs text-slate-500">Note: {detail.notes}</p>
          )}
        </div>
      )}
    </Modal>
  );
}
