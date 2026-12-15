import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { dashboardService } from "../../services/reception/dashboardService";
import { notificationService } from "../../services/reception/searchService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency } from "../../utils/formatCurrency";
import { useAuth } from "../../context/AuthContext";
import RoomDetailsModal from "./components/RoomDetailsModal";
import {
  PageHeader,
  Panel,
  SectionTitle,
  StatCard,
  StatusBadge,
  RoomLegend,
  EmptyState,
  buttonPrimary,
  buttonSecondary,
  buttonQuiet,
} from "./components/ReceptionWidgets";
import {
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineLogin,
  HiOutlineLogout,
  HiOutlineUserAdd,
  HiOutlineCalendar,
} from "react-icons/hi";

const greetingFor = (hour) => {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

const ROOM_TONES = {
  AVAILABLE: "border-emerald-300 bg-emerald-50 text-emerald-900",
  OCCUPIED: "border-rose-300 bg-rose-50 text-rose-900",
  RESERVED: "border-sky-300 bg-sky-50 text-sky-900",
  DIRTY: "border-orange-300 bg-orange-50 text-orange-900",
  MAINTENANCE: "border-violet-300 bg-violet-50 text-violet-900",
  OUT_OF_ORDER: "border-slate-300 bg-slate-100 text-slate-700",
};

const STATUS_TEXT = {
  AVAILABLE: "Available",
  OCCUPIED: "Occupied",
  RESERVED: "Reserved",
  DIRTY: "Dirty",
  MAINTENANCE: "Maintenance",
  OUT_OF_ORDER: "Out of order",
};

export default function Dashboard() {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [floors, setFloors] = useState([]);
  const [arrivals, setArrivals] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const [statsRes, floorsRes, arrivalsRes, departuresRes, notesRes] =
          await Promise.all([
            dashboardService.getStats(),
            dashboardService.getRoomsByFloor(),
            dashboardService.getTodaysArrivals(),
            dashboardService.getTodaysDepartures(),
            notificationService.getNotifications().catch(() => ({ data: { data: [] } })),
          ]);
        if (!active) return;
        setStats(statsRes.data.data);
        setFloors(floorsRes.data.data || []);
        setArrivals(arrivalsRes.data.data || []);
        setDepartures(departuresRes.data.data || []);
        setNotifications(notesRes.data.data || []);
      } catch (error) {
        toast.error(errorMessage(error, "Could not load the dashboard"));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading)
    return <div className="text-center py-16 text-slate-500">Loading your desk…</div>;

  if (!stats)
    return (
      <EmptyState
        title="The dashboard did not load"
        message="Check your connection and try again."
        action={
          <button
            type="button"
            className={buttonPrimary}
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        }
      />
    );

  const rooms = stats.roomStatistics;
  const guestInfo = stats.guestInformation;
  const activity = stats.todaysActivity;
  const money = stats.financialSummary;

  const quickActions = [
    {
      label: "New Reservation",
      icon: HiOutlinePlus,
      to: "/reception/reservations/new",
      permission: "reception.create",
    },
    {
      label: "Walk-in Guest",
      icon: HiOutlineUserAdd,
      to: "/reception/check-in?mode=walkin",
      permission: "reception.checkin",
    },
    {
      label: "Check In Guest",
      icon: HiOutlineLogin,
      to: "/reception/check-in",
      permission: "reception.checkin",
    },
    {
      label: "Check Out Guest",
      icon: HiOutlineLogout,
      to: "/reception/check-out",
      permission: "reception.checkout",
    },
    {
      label: "Find Guest",
      icon: HiOutlineSearch,
      to: "/reception/guests",
      permission: "reception.guest.view",
    },
  ].filter((action) => hasPermission(action.permission));

  const attention = [];

  if (activity.arrivals > 0) {
    attention.push({
      text: `${activity.arrivals} guest${activity.arrivals === 1 ? "" : "s"} expected to check in today.`,
      to: "/reception/arrivals",
      tone: "info",
    });
  }
  if (activity.departures > 0) {
    attention.push({
      text: `${activity.departures} guest${activity.departures === 1 ? "" : "s"} leaving today.`,
      to: "/reception/departures",
      tone: "info",
    });
  }
  if (activity.overdueDepartures > 0) {
    attention.push({
      text: `${activity.overdueDepartures} guest${activity.overdueDepartures === 1 ? "" : "s"} stayed past the check-out date.`,
      to: "/reception/departures",
      tone: "warning",
    });
  }
  if (guestInfo.outstandingBalances > 0) {
    attention.push({
      text: `${guestInfo.outstandingBalances} guest bill${guestInfo.outstandingBalances === 1 ? "" : "s"} still have money to pay.`,
      to: "/reception/folios",
      tone: "warning",
    });
  }
  if (rooms.dirty > 0) {
    attention.push({
      text: `${rooms.dirty} room${rooms.dirty === 1 ? "" : "s"} waiting for housekeeping.`,
      to: "/reception/rooms?status=DIRTY",
      tone: "info",
    });
  }
  if (rooms.maintenance + rooms.outOfOrder > 0) {
    attention.push({
      text: `${rooms.maintenance + rooms.outOfOrder} room${rooms.maintenance + rooms.outOfOrder === 1 ? "" : "s"} cannot be sold right now.`,
      to: "/reception/rooms?status=MAINTENANCE",
      tone: "info",
    });
  }
  notifications.forEach((note) => {
    if (
      note.type === "ARRIVALS_TODAY" ||
      note.type === "DEPARTURES_TODAY" ||
      note.type === "OVERDUE_CHECKOUT" ||
      note.type === "OUTSTANDING_BALANCE"
    )
      return;
    attention.push({
      text: note.message,
      to: "/reception/dashboard",
      tone: note.severity === "WARNING" ? "warning" : "info",
    });
  });

  return (
    <div>
      <PageHeader
        title={`${greetingFor(new Date().getHours())}, ${user?.firstName || "there"}`}
        description="Here is what is happening at the front desk today."
      />

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2 mb-6">
        {quickActions.map((action) => (
          <Link key={action.label} to={action.to} className={buttonPrimary}>
            <action.icon className="w-5 h-5" />
            {action.label}
          </Link>
        ))}
      </div>

      {/* Room summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        <StatCard
          label="Total rooms"
          value={rooms.totalRooms}
          to="/reception/rooms"
        />
        <StatCard
          label="Available"
          value={rooms.available}
          tone="emerald"
          to="/reception/rooms?status=AVAILABLE"
        />
        <StatCard
          label="Occupied"
          value={rooms.occupied}
          tone="rose"
          to="/reception/rooms?status=OCCUPIED"
        />
        <StatCard
          label="Reserved"
          value={rooms.reserved}
          tone="sky"
          to="/reception/rooms?status=RESERVED"
        />
        <StatCard
          label="Dirty"
          value={rooms.dirty}
          tone="orange"
          to="/reception/rooms?status=DIRTY"
        />
        <StatCard
          label="Maintenance"
          value={rooms.maintenance + rooms.outOfOrder}
          tone="violet"
          to="/reception/rooms?status=MAINTENANCE"
        />
      </div>

      {/* Needs attention */}
      <Panel className="mb-6">
        <SectionTitle
          action={
            <Link to="/reception/current-guests" className={buttonQuiet}>
              Current guests
            </Link>
          }
        >
          Needs attention
        </SectionTitle>
        {attention.length === 0 ? (
          <p className="p-4 text-sm text-slate-600">
            Nothing needs attention right now.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {attention.slice(0, 6).map((item) => (
              <li key={item.text}>
                <Link
                  to={item.to}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-3 text-sm text-slate-800">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        item.tone === "warning" ? "bg-amber-500" : "bg-sky-500"
                      }`}
                      aria-hidden="true"
                    />
                    {item.text}
                  </span>
                  <span className="text-xs font-semibold text-primary-700">
                    Open
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* Arrivals and departures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <Panel>
          <SectionTitle
            action={
              <Link to="/reception/arrivals" className={buttonQuiet}>
                See all
              </Link>
            }
          >
            Expected arrivals
          </SectionTitle>
          {arrivals.length === 0 ? (
            <p className="p-4 text-sm text-slate-600">
              No arrivals are expected today.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {arrivals.slice(0, 5).map((reservation) => (
                <li
                  key={reservation._id}
                  className="px-4 py-3 flex flex-wrap items-center gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">
                      {reservation.guest?.firstName} {reservation.guest?.lastName}
                    </p>
                    <p className="text-sm text-slate-600">
                      {reservation.room
                        ? `Room ${reservation.room.roomNumber}`
                        : "No room chosen yet"}{" "}
                      · {shortDate(reservation.checkInDate)}
                    </p>
                  </div>
                  <StatusBadge status={reservation.status} />
                  {hasPermission("reception.checkin") && (
                    <Link
                      to={`/reception/check-in?reservation=${reservation._id}`}
                      className={buttonPrimary}
                    >
                      Check in
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <SectionTitle
            action={
              <Link to="/reception/departures" className={buttonQuiet}>
                See all
              </Link>
            }
          >
            Expected departures
          </SectionTitle>
          {departures.length === 0 ? (
            <p className="p-4 text-sm text-slate-600">
              No guests are leaving today.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {departures.slice(0, 5).map((stay) => (
                <li
                  key={stay._id}
                  className="px-4 py-3 flex flex-wrap items-center gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">
                      {stay.guest?.firstName} {stay.guest?.lastName}
                    </p>
                    <p className="text-sm text-slate-600">
                      Room {stay.room?.roomNumber || "—"} · leaves{" "}
                      {shortDate(stay.expectedCheckOutDate)}
                    </p>
                    <p
                      className={`text-sm font-semibold ${
                        (stay.balance || 0) > 0
                          ? "text-rose-700"
                          : "text-emerald-700"
                      }`}
                    >
                      Amount remaining {formatCurrency(stay.balance || 0)}
                    </p>
                  </div>
                  {hasPermission("reception.checkout") && (
                    <Link
                      to={`/reception/check-out?stayId=${stay._id}`}
                      className={buttonSecondary}
                    >
                      Check out
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Financial summary for reception */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <StatCard
          label="Room money taken today"
          value={formatCurrency(money.todayRoomRevenue)}
        />
        <StatCard
          label="Payments received today"
          value={formatCurrency(money.todayPayments)}
        />
        <StatCard
          label="Money still owed by guests"
          value={formatCurrency(money.outstandingBalances)}
          tone="rose"
        />
      </div>

      {/* Room board */}
      <Panel className="mb-6">
        <SectionTitle
          action={
            <Link to="/reception/rooms" className={buttonQuiet}>
              Open room board
            </Link>
          }
        >
          Rooms by floor
        </SectionTitle>
        <div className="p-4">
          <RoomLegend />
          {floors.length === 0 ? (
            <EmptyState
              title="No rooms yet"
              message="An administrator must add rooms before you can book them."
            />
          ) : (
            <div className="space-y-5 mt-4">
              {floors.map((floor) => (
                <div key={floor.floor}>
                  <p className="text-sm font-semibold text-slate-700 mb-2">
                    Floor {floor.floor}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
                    {floor.rooms.map((room) => (
                      <button
                        type="button"
                        key={room._id}
                        onClick={() => setSelectedRoom(room)}
                        className={`text-left rounded-lg border-2 p-3 transition hover:shadow-md ${
                          ROOM_TONES[room.status] ||
                          "border-slate-200 bg-white text-slate-800"
                        }`}
                      >
                        <p className="text-lg font-bold leading-tight">
                          {room.roomNumber}
                        </p>
                        <p className="text-xs opacity-90 truncate">
                          {room.roomType}
                        </p>
                        <p className="text-xs font-semibold mt-1">
                          {STATUS_TEXT[room.status] || room.status}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Panel>

      <RoomDetailsModal
        room={selectedRoom}
        open={Boolean(selectedRoom)}
        onClose={() => setSelectedRoom(null)}
      />
    </div>
  );
}
