import { useState, useEffect } from "react";
import {
  roomService,
  roomTypeService,
} from "../../services/adminService";
import toast from "react-hot-toast";
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";

export default function RoomManagement() {
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [form, setForm] = useState({
    roomNumber: "",
    roomType: "",
    floor: null,
    status: "AVAILABLE",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [roomsRes, typesRes] = await Promise.all([
        roomService.getRooms(),
        roomTypeService.getRoomTypes(),
      ]);
      setRooms(roomsRes.data.data);
      setRoomTypes(typesRes.data.data);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingRoom) {
        await roomService.updateRoom(editingRoom._id, form);
        toast.success("Room updated");
      } else {
        await roomService.createRoom(form);
        toast.success("Room created");
      }
      setShowModal(false);
      setEditingRoom(null);
      setForm({ roomNumber: "", roomType: "", floor: 1, status: "AVAILABLE" });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Operation failed");
    }
  };

  const handleEdit = (room) => {
    setEditingRoom(room);
    setForm({
      roomNumber: room.roomNumber,
      roomType: room.roomType?._id || "",
      floor: room.floor,
      status: room.status,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this room?")) return;
    try {
      await roomService.deleteRoom(id);
      toast.success("Room deleted");
      fetchData();
    } catch (error) {
      toast.error("Failed to delete room");
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      AVAILABLE: "bg-emerald-100 text-emerald-700",
      OCCUPIED: "bg-sky-100 text-sky-700",
      RESERVED: "bg-amber-100 text-amber-700",
      DIRTY: "bg-rose-100 text-rose-700",
      MAINTENANCE: "bg-slate-200 text-slate-600",
      OUT_OF_ORDER: "bg-red-200 text-red-900",
    };
    return colors[status] || "bg-slate-100 text-slate-700";
  };

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">Loading rooms...</div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Room Management</h1>
        <button
          onClick={() => {
            setShowModal(true);
            setEditingRoom(null);
          }}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center gap-2"
        >
          <HiOutlinePlus /> Add Room
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3">Room Number</th>
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Floor</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rooms.map((room) => (
              <tr key={room._id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-medium text-slate-800">
                  {room.roomNumber}
                </td>
                <td className="px-6 py-4 text-slate-600">
                  {room.roomType?.name || "N/A"}
                </td>
                <td className="px-6 py-4 text-slate-600">{room.floor}</td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(room.status)}`}
                  >
                    {room.status.replace("_", " ")}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleEdit(room)}
                    className="text-slate-400 hover:text-primary-600 mr-3"
                  >
                    <HiOutlinePencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(room._id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              {editingRoom ? "Edit Room" : "Create Room"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Room Number (e.g., 101, 205)"
                required
                value={form.roomNumber}
                onChange={(e) =>
                  setForm({ ...form, roomNumber: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
              <select
                required
                value={form.roomType}
                onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              >
                <option value="">Select Room Type</option>
                {roomTypes.map((type) => (
                  <option key={type._id} value={type._id}>
                    {type.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Floor"
                required
                value={form.floor}
                onChange={(e) =>
                  setForm({ ...form, floor: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
              {editingRoom && (
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="OUT_OF_ORDER">Out of Order</option>
                </select>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white py-2 rounded-lg font-medium hover:bg-primary-700"
                >
                  {editingRoom ? "Update" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-lg font-medium hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
