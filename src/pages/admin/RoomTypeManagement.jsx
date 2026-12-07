import { useState, useEffect } from "react";
import { roomTypeService } from "../../services/adminService";
import toast from "react-hot-toast";
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";

export default function RoomTypeManagement() {
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    baseRate: null,
    capacity: { adults: null, children: null },
    amenities: [],
  });

  useEffect(() => {
    fetchRoomTypes();
  }, []);

  const fetchRoomTypes = async () => {
    try {
      const res = await roomTypeService.getRoomTypes();
      setRoomTypes(res.data.data);
    } catch (error) {
      toast.error("Failed to load room types");
    } finally {
      setLoading(false);
    }
  };

  console.log(roomTypes, "room types");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingType) {
        await roomTypeService.updateRoomType(editingType._id, form);
        toast.success("Room type updated");
      } else {
        await roomTypeService.createRoomType(form);
        toast.success("Room type created");
      }
      setShowModal(false);
      setEditingType(null);
      setForm({
        name: "",
        description: "",
        baseRate: 0,
        capacity: { adults: 2, children: 2 },
        amenities: [],
      });
      fetchRoomTypes();
    } catch (error) {
      toast.error(error.response?.data?.message || "Operation failed");
    }
  };

  const handleEdit = (type) => {
    setEditingType(type);
    setForm({
      name: type.name,
      description: type.description || "",
      baseRate: type.baseRate / 100, // Convert from kobo to naira for display
      capacity: type.capacity,
      amenities: type.amenities || [],
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this room type?"))
      return;
    try {
      await roomTypeService.deleteRoomType(id);
      toast.success("Room type deleted");
      fetchRoomTypes();
    } catch (error) {
      toast.error("Failed to delete room type");
    }
  };

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">
        Loading room types...
      </div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          Room Type Management
        </h1>
        <button
          onClick={() => {
            setShowModal(true);
            setEditingType(null);
          }}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center gap-2"
        >
          <HiOutlinePlus /> Add Room Type
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roomTypes.map((type) => (
          <div
            key={type._id}
            className="bg-white rounded-xl border border-slate-200 p-5"
          >
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-semibold text-slate-800">
                {type.name}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(type)}
                  className="text-slate-400 hover:text-primary-600"
                >
                  <HiOutlinePencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(type._id)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <HiOutlineTrash className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-3">
              {type.description || "No description"}
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Base Rate:</span>
                <span className="font-semibold text-slate-800">
                  ₦{type.baseRate.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Capacity:</span>
                <span className="text-slate-800">
                  {type.capacity.adults} Adults, {type.capacity.children}{" "}
                  Children
                </span>
              </div>
              {type.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {type.amenities.map((amenity, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              {editingType ? "Edit Room Type" : "Create Room Type"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Name (e.g., Deluxe, Suite)"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
              <textarea
                placeholder="Description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                rows="3"
              />
              <input
                type="number"
                placeholder="Enter Rate (₦)"
                required
                // min="0"
                // step="0.01"
                value={form.baseRate}
                onChange={(e) =>
                  setForm({ ...form, baseRate: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Adults
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.capacity.adults}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        capacity: {
                          ...form.capacity,
                          adults: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Children
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.capacity.children}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        capacity: {
                          ...form.capacity,
                          children: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white py-2 rounded-lg font-medium hover:bg-primary-700"
                >
                  {editingType ? "Update" : "Create"}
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
