import { useState, useEffect } from "react";
import { getApi } from "../../utils/api";
import { Link } from "react-router-dom";
// import { dashboardService } from "../../services/reception/dashboardService";
import { formatCurrency } from "../../utils/formatCurrency";
import { notificationService } from "../../services/reception/searchService";
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineCalendar,
  HiOutlineKey,
} from "react-icons/hi";

const statusColors = {
  AVAILABLE: "bg-emerald-100 text-emerald-800",
  OCCUPIED: "bg-sky-100 text-sky-800",
  RESERVED: "bg-amber-100 text-amber-800",
  DIRTY: "bg-rose-100 text-rose-800",
  MAINTENANCE: "bg-slate-200 text-slate-600",
  OUT_OF_ORDER: "bg-red-200 text-red-900",
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [floors, setFloors] = useState([]);
  const [arrivals, setArrivals] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    try {
      (getApi(
        "/reception/dashboard",
        (statsRes) => {
          console.log(statsRes, "response");
          setStats(statsRes.data.data);
        },
        (err) => {
          console.log(err, "error");
        },
      ),
        getApi(
          "/reception/dashboard/rooms-by-floor",
          (floorsRes) => {
            console.log(floorsRes);
            setFloors(floorsRes.data.data);
          },
          (err) => {
            console.log(err);
          },
        ),
        getApi(
          "/reception/arrivals/today",
          (arrRes) => {
            console.log(arrRes);
            setArrivals(arrRes.data.data);
          },
          (err) => err,
        ),
        getApi(
          "/reception/departures/today",
          (depRes) => {
            console.log(depRes);
            setDepartures(depRes.data.data);
          },
          (err) => {
            console.log(err);
          },
        ),
        notificationService
          .getNotifications()
          .then((res) => setNotifications(res.data.data || []))
          .catch(() => setNotifications([])));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">
        Loading dashboard...
      </div>
    );
  if (!stats)
    return (
      <div className="text-center py-12 text-rose-600">
        Failed to load dashboard
      </div>
    );

  if (success) {
    setTimeout(() => setSuccess(""), 3000);
  }

  if (error) {
    setTimeout(() => setError(""), 3000);
  }

  return (
    <div>
      <div className="mb-6">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            {success}
          </div>
        )}
        <h1 className="text-2xl font-bold text-slate-800">
          Reception Dashboard
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* Room Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        {Object.entries({
          Total: stats.roomStatistics.totalRooms,
          Available: stats.roomStatistics.available,
          Occupied: stats.roomStatistics.occupied,
          Reserved: stats.roomStatistics.reserved,
          Dirty: stats.roomStatistics.dirty,
          Maintenance: stats.roomStatistics.maintenance,
          "Out of Order": stats.roomStatistics.outOfOrder,
        }).map(([label, value]) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200 p-4"
          >
            <p className="text-xs text-slate-500 uppercase tracking-wide">
              {label}
            </p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Today's Activity + Financial */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <HiOutlineCalendar className="text-primary-600" /> Today's Activity
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Arrivals</span>{" "}
              <span className="font-semibold text-slate-800">
                {stats.todaysActivity.arrivals}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Departures</span>{" "}
              <span className="font-semibold text-slate-800">
                {stats.todaysActivity.departures}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Walk-ins</span>{" "}
              <span className="font-semibold text-slate-800">
                {stats.todaysActivity.walkIns}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Cancellations</span>{" "}
              <span className="font-semibold text-rose-600">
                {stats.todaysActivity.cancellations}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">No-shows</span>{" "}
              <span className="font-semibold text-rose-600">
                {stats.todaysActivity.noShows}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <HiOutlineUsers className="text-primary-600" /> Guest Information
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Current Guests</span>{" "}
              <span className="font-semibold text-slate-800">
                {stats.guestInformation.currentGuests}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">VIP Guests</span>{" "}
              <span className="font-semibold text-amber-600">
                {stats.guestInformation.vipGuests}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Outstanding Balances</span>{" "}
              <span className="font-semibold text-rose-600">
                {stats.guestInformation.outstandingBalances}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Leaving Today</span>{" "}
              <span className="font-semibold text-slate-800">
                {stats.guestInformation.guestsLeavingToday}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <HiOutlineHome className="text-primary-600" /> Financial Summary
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Today's Room Revenue</span>{" "}
              <span className="font-semibold text-emerald-600">
                {formatCurrency(stats.financialSummary.todayRoomRevenue)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Today's Payments</span>{" "}
              <span className="font-semibold text-emerald-600">
                {formatCurrency(stats.financialSummary.todayPayments)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Outstanding Balances</span>{" "}
              <span className="font-semibold text-rose-600">
                {formatCurrency(stats.financialSummary.outstandingBalances)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Room Grid Quick View */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-slate-800 flex items-center gap-2">
            <HiOutlineKey className="text-primary-600" /> Room Status Overview
          </h2>
          <Link
            to="/reception/rooms"
            className="text-sm text-primary-600 hover:text-primary-800 font-medium"
          >
            View Full Grid →
          </Link>
        </div>
        <div className="space-y-3">
          {floors.slice(0, 2).map((floor) => (
            <div key={floor.floor}>
              <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">
                Floor {floor.floor}
              </p>
              <div className="grid grid-cols-8 md:grid-cols-12 gap-2">
                {floor.rooms.slice(0, 12).map((room) => (
                  <div
                    key={room._id}
                    className={`aspect-square rounded-md flex items-center justify-center text-xs font-bold ${statusColors[room.status]}`}
                  >
                    {room.roomNumber}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
          {notifications.map((note) => (
            <div
              key={note.type}
              className={`rounded-xl border p-4 ${
                note.severity === "WARNING"
                  ? "border-amber-200 bg-amber-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {note.title}
              </p>
              <p className="text-2xl font-bold text-slate-800 mt-1">
                {note.count}
              </p>
              <p className="text-xs text-slate-600 mt-1">{note.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Arrivals & Departures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-semibold text-slate-800">Today's Arrivals</h2>
            <Link
              to="/reception/check-in"
              className="text-xs text-primary-600 hover:text-primary-800 font-medium"
            >
              Check In →
            </Link>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {arrivals.length === 0 ? (
              <p className="p-6 text-center text-slate-500 text-sm">
                No arrivals today
              </p>
            ) : (
              arrivals.slice(0, 5).map((r) => (
                <div key={r._id} className="p-3 hover:bg-slate-50">
                  <p className="font-medium text-sm text-slate-800">
                    {r.guest?.firstName} {r.guest?.lastName}
                  </p>
                  <p className="text-xs text-slate-500">
                    Room {r.room?.roomNumber || "Unassigned"} •{" "}
                    {r.roomType?.name}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-semibold text-slate-800">Today's Departures</h2>
            <Link
              to="/reception/check-out"
              className="text-xs text-primary-600 hover:text-primary-800 font-medium"
            >
              Check Out →
            </Link>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {departures.length === 0 ? (
              <p className="p-6 text-center text-slate-500 text-sm">
                No departures today
              </p>
            ) : (
              departures.slice(0, 5).map((s) => (
                <div key={s._id} className="p-3 hover:bg-slate-50">
                  <p className="font-medium text-sm text-slate-800">
                    {s.guest?.firstName} {s.guest?.lastName}
                  </p>
                  <p className="text-xs text-slate-500">
                    Room {s.room?.roomNumber}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
