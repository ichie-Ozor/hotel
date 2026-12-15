import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getApi, postApi } from "../../utils/api";
import toast from "react-hot-toast";
import {
  HiOutlineCheck,
  HiOutlineX,
  HiOutlineLogin,
  HiOutlineLogout,
  HiOutlineEye,
  HiOutlineExclamation,
} from "react-icons/hi";

export default function ReservationList() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    fetchReservations();
  }, []);

  const fetchReservations = () => {
    setLoading(true);
    getApi(
      "/reception/reservations",
      (res) => {
        setReservations(res.data.data || []);
        setLoading(false);
      },
      () => setLoading(false),
    );
  };

  const handleConfirm = (reservation) => {
    console.log(reservation, "confirm reservation");
    if (!window.confirm(`Confirm reservation ${reservation.roomTypeId.name}?`))
      return;

    postApi(
      `/reception/reservations/${reservation._id}/confirm`,
      {},
      () => {
        toast.success("Reservation confirmed!");
        fetchReservations();
      },
      (err) => toast.error(err.response?.data?.message || "Failed to confirm"),
    );
  };

  const handleCheckIn = (reservation) => {
    console.log(reservation, "confirm reservation");
    if (!window.confirm(`Check in guest for ${reservation.roomTypeId.name}?`))
      return;

    postApi(
      `/reception/reservations/${reservation._id}/check-in`,
      {},
      (res) => {
        console.log(res, "check in response");
        toast.success("Guest checked in successfully!");
        fetchReservations();
      },
      (err) => toast.error(err.response?.data?.message || "Check-in failed"),
    );
  };

  const handleCheckOut = (reservation) => {
    if (
      !window.confirm(`Check out guest for ${reservation.reservationNumber}?`)
    )
      return;

    postApi(
      `/reception/reservations/${reservation._id}/check-out`,
      {},
      () => {
        toast.success("Guest checked out successfully!");
        fetchReservations();
      },
      (err) => toast.error(err.response?.data?.message || "Check-out failed"),
    );
  };

  const openCancelModal = (reservation) => {
    setSelectedReservation(reservation);
    setCancelReason("");
    setShowCancelModal(true);
  };

  const handleCancelSubmit = () => {
    if (!cancelReason.trim()) {
      return toast.error("Please provide a cancellation reason");
    }

    postApi(
      `/reception/reservations/${selectedReservation._id}/cancel`,
      { reason: cancelReason },
      () => {
        toast.success("Reservation cancelled");
        setShowCancelModal(false);
        setSelectedReservation(null);
        fetchReservations();
      },
      (err) => toast.error(err.response?.data?.message || "Failed to cancel"),
    );
  };

  const handleNoShow = (reservation) => {
    if (!window.confirm(`Mark ${reservation.reservationNumber} as no-show?`))
      return;

    postApi(
      `/reception/reservations/${reservation._id}/no-show`,
      {},
      () => {
        toast.success("Marked as no-show");
        fetchReservations();
      },
      (err) =>
        toast.error(err.response?.data?.message || "Failed to mark no-show"),
    );
  };

  const getStatusBadge = (status) => {
    const styles = {
      PENDING: "bg-amber-100 text-amber-700 border-amber-200",
      CONFIRMED: "bg-sky-100 text-sky-700 border-sky-200",
      CHECKED_IN: "bg-emerald-100 text-emerald-700 border-emerald-200",
      CHECKED_OUT: "bg-slate-100 text-slate-700 border-slate-200",
      CANCELLED: "bg-rose-100 text-rose-700 border-rose-200",
      NO_SHOW: "bg-purple-100 text-purple-700 border-purple-200",
    };
    return styles[status] || "bg-slate-100 text-slate-700";
  };

  const getActions = (reservation) => {
    const actions = [];

    if (reservation.status === "PENDING") {
      actions.push({
        label: "Confirm",
        icon: HiOutlineCheck,
        onClick: () => handleConfirm(reservation),
        color: "text-emerald-600 hover:bg-emerald-50",
      });
      actions.push({
        label: "Cancel",
        icon: HiOutlineX,
        onClick: () => openCancelModal(reservation),
        color: "text-rose-600 hover:bg-rose-50",
      });
    }
    if (reservation.status === "CONFIRMED") {
      // The check-in button shows only when the room can take the guest.
      const roomAvailable =
        reservation.room &&
        ["AVAILABLE", "RESERVED"].includes(reservation.room.status);
      if (roomAvailable) {
        actions.push({
          label: "Check In",
          icon: HiOutlineLogin,
          onClick: () => handleCheckIn(reservation),
          color: "text-primary-600 hover:bg-primary-50",
        });
      }
      actions.push({
        label: "Cancel",
        icon: HiOutlineX,
        onClick: () => openCancelModal(reservation),
        color: "text-rose-600 hover:bg-rose-50",
      });
      actions.push({
        label: "No Show",
        icon: HiOutlineExclamation,
        onClick: () => handleNoShow(reservation),
        color: "text-purple-600 hover:bg-purple-50",
      });
    }
    if (reservation.status === "CHECKED_IN") {
      actions.push({
        label: "Check Out",
        icon: HiOutlineLogout,
        onClick: () => handleCheckOut(reservation),
        color: "text-sky-600 hover:bg-sky-50",
      });
    }

    return actions;
  };

  if (loading) {
    return (
      <div className="text-center py-12 text-slate-500">
        Loading reservations...
      </div>
    );
  }

  return (
    <div className="w-[cal(screen - 16rem)]">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Reservations</h1>
        <Link
          to="/reception/reservations/new"
          className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center gap-2"
        >
          New Reservation
        </Link>
      </div>

      <div className="bg-white rounded-xl border px-2 border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className="px-6 py-3">Reservation #</th>
                <th className="px-6 py-3">Guest</th>
                <th className="px-6 py-3">Room</th>
                <th className="px-6 py-3">Check-in</th>
                <th className="px-6 py-3">Check-out</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reservations.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-6 py-8 text-center text-slate-500"
                  >
                    No reservations found
                  </td>
                </tr>
              ) : (
                reservations.map((r) => {
                  const actions = getActions(r);
                  return (
                    <tr key={r._id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-medium text-slate-800">
                        {r.reservationNumber}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {r.guest?.firstName} {r.guest?.lastName}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {r.room?.roomNumber || "Unassigned"}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {new Date(r.checkInDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {new Date(r.checkOutDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 text-xs rounded-full font-medium border ${getStatusBadge(r.status)}`}
                        >
                          {r.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {actions.map((action, i) => (
                            <button
                              key={i}
                              onClick={action.onClick}
                              title={action.label}
                              className={`p-2 rounded-lg transition-colors ${action.color}`}
                            >
                              <action.icon className="w-4 h-4" />
                            </button>
                          ))}
                          <Link
                            to={`/reception/reservations/${r._id}`}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="View reservation"
                          >
                            <HiOutlineEye className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              Cancel Reservation
            </h2>
            <p className="text-sm text-slate-600 mb-3">
              Cancelling:{" "}
              <span className="font-semibold">
                {selectedReservation?.reservationNumber}
              </span>
            </p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation (required)..."
              rows="4"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-lg font-medium hover:bg-slate-200"
              >
                Keep Reservation
              </button>
              <button
                onClick={handleCancelSubmit}
                className="flex-1 bg-rose-600 text-white py-2 rounded-lg font-medium hover:bg-rose-700"
              >
                Cancel Reservation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
