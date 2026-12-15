import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { roomService } from "../../services/reception/roomService";
import { errorMessage } from "../../services/reception/http";
import RoomDetailsModal from "./components/RoomDetailsModal";
import {
  PageHeader,
  Panel,
  SectionTitle,
  StatusBadge,
  RoomLegend,
  ROOM_STATUS_LEGEND,
  EmptyState,
  thClass,
  tdClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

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

const VIEWS = [
  { key: "overview", label: "Room overview" },
  { key: "floor", label: "Rooms by floor" },
  { key: "list", label: "Room list" },
];

export default function RoomGrid() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [floors, setFloors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("overview");
  const [floorFilter, setFloorFilter] = useState("all");
  const [selectedRoom, setSelectedRoom] = useState(null);

  const statusFilter = searchParams.get("status") || "";

  useEffect(() => {
    const load = async () => {
      try {
        const res = await roomService.getRoomsByFloor();
        setFloors(res.data.data || []);
      } catch (error) {
        toast.error(errorMessage(error, "Could not load rooms"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const allRooms = useMemo(
    () => floors.flatMap((floor) => floor.rooms),
    [floors],
  );

  const counts = useMemo(
    () =>
      allRooms.reduce((acc, room) => {
        acc[room.status] = (acc[room.status] || 0) + 1;
        return acc;
      }, {}),
    [allRooms],
  );

  const visibleFloors = useMemo(() => {
    return floors
      .filter((floor) => floorFilter === "all" || String(floor.floor) === floorFilter)
      .map((floor) => ({
        ...floor,
        rooms: floor.rooms.filter(
          (room) => !statusFilter || room.status === statusFilter,
        ),
      }))
      .filter((floor) => floor.rooms.length > 0);
  }, [floors, statusFilter, floorFilter]);

  const visibleRooms = useMemo(
    () =>
      allRooms.filter(
        (room) =>
          (!statusFilter || room.status === statusFilter) &&
          (floorFilter === "all" || String(room.floor) === floorFilter),
      ),
    [allRooms, statusFilter, floorFilter],
  );

  const setStatus = (status) => {
    const next = new URLSearchParams(searchParams);
    if (status) next.set("status", status);
    else next.delete("status");
    setSearchParams(next, { replace: true });
  };

  if (loading)
    return <div className="text-center py-16 text-slate-500">Loading rooms…</div>;

  const RoomTile = ({ room }) => (
    <button
      type="button"
      onClick={() => setSelectedRoom(room)}
      className={`text-left rounded-lg border-2 p-3 transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500 ${
        ROOM_TONES[room.status] || "border-slate-200 bg-white text-slate-800"
      }`}
    >
      <p className="text-xl font-bold leading-tight">Room {room.roomNumber}</p>
      <p className="text-sm opacity-90 truncate">{room.roomType}</p>
      <p className="text-sm font-semibold mt-1">
        {STATUS_TEXT[room.status] || room.status}
      </p>
    </button>
  );

  return (
    <div>
      <PageHeader
        title="Rooms"
        description="See which rooms are free, occupied or need cleaning. Press a room for details."
      />

      {/* View switch */}
      <div className="flex flex-wrap gap-2 mb-4">
        {VIEWS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setView(item.key)}
            className={view === item.key ? buttonPrimary : buttonSecondary}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Status filter */}
      <Panel className="mb-5">
        <div className="p-4 space-y-3">
          <RoomLegend />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStatus("")}
              className={
                statusFilter === ""
                  ? "px-3 py-1.5 rounded-full bg-slate-900 text-white text-sm font-semibold"
                  : "px-3 py-1.5 rounded-full border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
              }
            >
              All rooms ({allRooms.length})
            </button>
            {ROOM_STATUS_LEGEND.map(([status, label]) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatus(status)}
                className={
                  statusFilter === status
                    ? "px-3 py-1.5 rounded-full bg-slate-900 text-white text-sm font-semibold"
                    : "px-3 py-1.5 rounded-full border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                }
              >
                {label} ({counts[status] || 0})
              </button>
            ))}
            <select
              value={floorFilter}
              onChange={(event) => setFloorFilter(event.target.value)}
              className="px-3 py-1.5 rounded-full border border-slate-300 text-sm text-slate-700"
            >
              <option value="all">All floors</option>
              {floors.map((floor) => (
                <option key={floor.floor} value={String(floor.floor)}>
                  Floor {floor.floor}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Panel>

      {visibleRooms.length === 0 ? (
        <Panel>
          <EmptyState
            title="No rooms match this filter"
            message="Choose another status or floor to see rooms."
            action={
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => {
                  setStatus("");
                  setFloorFilter("all");
                }}
              >
                Show all rooms
              </button>
            }
          />
        </Panel>
      ) : view === "list" ? (
        <Panel>
          <SectionTitle>{visibleRooms.length} rooms</SectionTitle>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thClass}>Room</th>
                  <th className={thClass}>Type</th>
                  <th className={thClass}>Floor</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRooms.map((room) => (
                  <tr key={room._id} className="hover:bg-slate-50">
                    <td className={`${tdClass} font-semibold text-slate-900`}>
                      {room.roomNumber}
                    </td>
                    <td className={tdClass}>{room.roomType}</td>
                    <td className={tdClass}>{room.floor}</td>
                    <td className={tdClass}>
                      <StatusBadge status={room.status} />
                    </td>
                    <td className={tdClass}>
                      <button
                        type="button"
                        className={buttonSecondary}
                        onClick={() => setSelectedRoom(room)}
                      >
                        View room
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <div className="space-y-5">
          {visibleFloors.map((floor) => (
            <Panel key={floor.floor}>
              <SectionTitle>
                Floor {floor.floor}
                <span className="ml-2 text-sm font-normal text-slate-500">
                  {floor.rooms.length} room{floor.rooms.length === 1 ? "" : "s"}
                </span>
              </SectionTitle>
              <div
                className={`p-4 grid gap-2 ${
                  view === "floor"
                    ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
                    : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6"
                }`}
              >
                {floor.rooms.map((room) => (
                  <RoomTile key={room._id} room={room} />
                ))}
              </div>
            </Panel>
          ))}
        </div>
      )}

      <RoomDetailsModal
        room={selectedRoom}
        open={Boolean(selectedRoom)}
        onClose={() => setSelectedRoom(null)}
      />
    </div>
  );
}
