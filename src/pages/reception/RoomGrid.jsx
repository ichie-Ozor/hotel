import { useState, useEffect } from "react";
import { roomService } from "../../services/reception/roomService";

const statusColors = {
  AVAILABLE: "bg-emerald-100 text-emerald-800 border-emerald-200",
  OCCUPIED: "bg-sky-100 text-sky-800 border-sky-200",
  RESERVED: "bg-amber-100 text-amber-800 border-amber-200",
  DIRTY: "bg-rose-100 text-rose-800 border-rose-200",
  MAINTENANCE: "bg-slate-200 text-slate-600 border-slate-300",
  OUT_OF_ORDER: "bg-red-200 text-red-900 border-red-300",
};

export default function RoomGrid() {
  const [floors, setFloors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await roomService.getRoomsByFloor();
        console.log(res.data.data, "tygggty");
        setFloors(res.data.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, []);

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">
        Loading room status...
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Room Status Board</h1>
        <div className="flex gap-4 text-xs">
          {Object.keys(statusColors).map((status) => (
            <div key={status} className="flex items-center gap-1.5">
              <div
                className={`w-3 h-3 rounded-sm ${statusColors[status].split(" ")[0]}`}
              ></div>
              <span className="text-slate-600 font-medium">
                {status.replace("_", " ")}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-8">
        {floors.map((floor) => (
          <div
            key={floor.floor}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6"
          >
            <h2 className="text-lg font-semibold text-slate-700 mb-4 border-b border-slate-100 pb-2">
              Flour: {floor.floor}
            </h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-3">
              {floor.rooms.map((room) => (
                <div
                  key={room._id}
                  className={`min-w-0 p-3 rounded-lg border-2 text-center cursor-pointer
        transition-transform hover:scale-[1.02] ${statusColors[room.status]}`}
                >
                  <p className="text-lg font-bold truncate">{room.roomType}</p>

                  <p className="text-lg font-bold whitespace-nowrap">
                    {room.roomNumber}
                  </p>

                  <p className="text-[10px] uppercase tracking-wide opacity-80 mt-1 whitespace-nowrap">
                    {room.status}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
