import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { guestService } from "../../services/reception/guestService";
import { reservationService } from "../../services/reception/reservationService";
import { roomTypeService } from "../../services/adminService";
import { getApi, postApi } from "../../utils/api";
import {
  HiOutlineSearch,
  HiOutlineCheck,
  HiOutlineUserAdd,
  HiOutlineX,
} from "react-icons/hi";

export default function NewReservation() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState("search");

  const [guest, setGuest] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Store all fetched guests locally
  const [allGuests, setAllGuests] = useState([]);

  const [newGuestForm, setNewGuestForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    gender: "",
    nationality: "",
    idType: "",
    idNumber: "",
    address: "",
    state: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
  });

  const [formData, setFormData] = useState({
    checkInDate: "",
    checkOutDate: "",
    roomTypeId: "",
    room: "",
    rate: 0,
    numberOfAdults: 1,
    deposit: 0,
  });

  const [availableRooms, setAvailableRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);

  useEffect(() => {
    // Fetch Room Types
    roomTypeService
      .getRoomTypes()
      .then((res) => {
        console.log(res.data.data, "roomtype");
        setRoomTypes(res.data.data || []);
      })
      .catch(() => toast.error("Failed to load room types"));

    // Fetch ALL guests once on mount (kept in memory for instant filtering)
    getApi(
      "/reception/guests",
      (res) => {
        setAllGuests(res.data.data || []);
      },
      (err) => {
        console.log(err, "error fetching guests");
      },
    );
  }, []);

  // Instantly filter the local guest data as the user types
  const filteredGuests = useMemo(() => {
    // 1. RETURN EMPTY ARRAY IF NOTHING IS TYPED
    if (!searchTerm.trim()) return [];

    const term = searchTerm.toLowerCase().trim();
    return allGuests.filter((g) => {
      const fullName = `${g.firstName || ""} ${g.lastName || ""}`.toLowerCase();
      const phone = g.phone?.toLowerCase() || "";
      const email = g.email?.toLowerCase() || "";
      const state = g.state?.toLowerCase() || "";

      return (
        fullName.includes(term) ||
        phone.includes(term) ||
        email.includes(term) ||
        state.includes(term)
      );
    });
  }, [allGuests, searchTerm]);

  const handleCreateGuest = async (e) => {
    e.preventDefault();
    if (
      !newGuestForm.firstName ||
      !newGuestForm.lastName ||
      !newGuestForm.phone
    ) {
      return toast.error("First name, last name, and phone are required");
    }

    try {
      const res = await guestService.createGuest(newGuestForm);
      toast.success("Guest created successfully!");

      // Add the new guest to our local list so it appears in search immediately
      setAllGuests((prev) => [res.data.data, ...prev]);

      setGuest(res.data.data);
      setStep(2);
    } catch (error) {
      if (
        error.response?.status === 409 &&
        error.response?.data?.data?.existingGuest
      ) {
        toast.info("Guest already exists. Selecting existing guest.");
        setGuest(error.response.data.data.existingGuest);
        setStep(2);
      } else {
        toast.error(error.response?.data?.message || "Failed to create guest");
      }
    }
  };

  const selectGuest = (g) => {
    setGuest(g);
    setStep(2);
  };

  const handleDateChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const checkAvailability = async () => {
    if (
      !formData.roomTypeId ||
      !formData.checkInDate ||
      !formData.checkOutDate
    ) {
      return toast.error("Please fill all fields");
    }
    try {
      const res = await reservationService.getAvailableRooms({
        roomTypeId: formData.roomTypeId,
        checkIn: formData.checkInDate,
        checkOut: formData.checkOutDate,
      });
      console.log(res.data.data, "availablilt", formData);
      setAvailableRooms(res.data.data || []);
      if (res.data.data.length === 0)
        toast.error("No rooms available for these dates");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Error checking availability",
      );
    }
  };

  const selectRoom = (room) => {
    const selectedRoom = roomTypes.find((t) => t._id === room.roomType);
    console.log(
      room,
      "room inside select room",
      roomTypes,
      "selectr",
      selectedRoom,
    );
    setFormData({
      ...formData,
      room: room._id,
      rate: selectedRoom?.baseRate || 0,
    });
    setStep(3);
  };

  const handleSubmit = () => {
    const payload = { ...formData, guest: guest._id };
    console.log(payload, "new reservation");
    postApi(
      "/reception/reservations",
      payload,
      (res) => {
        console.log(res.data, "after new reservation");
        toast.success("Reservation created successfully!");
        navigate("/reception/reservations");
      },
      (err) => {
        toast.error(
          err.response?.data?.message || "Failed to create reservation",
        );
      },
    );
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-0">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">
        New Reservation
      </h1>

      {/* Progress Steps */}
      <div className="flex flex-wrap items-center justify-center gap-y-4 gap-x-2 sm:gap-x-4 mb-8">
        {["Select Guest", "Dates & Room", "Confirm"].map((label, i) => (
          <div key={i} className="flex items-center shrink-0">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                step > i + 1
                  ? "bg-emerald-500 text-white"
                  : step === i + 1
                    ? "bg-primary-600 text-white"
                    : "bg-slate-200 text-slate-500"
              }`}
            >
              {step > i + 1 ? <HiOutlineCheck className="w-4 h-4" /> : i + 1}
            </div>
            <span
              className={`ml-2 text-sm font-medium whitespace-nowrap ${
                step === i + 1 ? "text-slate-800" : "text-slate-500"
              }`}
            >
              {label}
            </span>
            {i < 2 && (
              <div className="w-8 sm:w-12 h-0.5 mx-2 sm:mx-4 bg-slate-200 hidden sm:block"></div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6">
        {/* Step 1: Guest */}
        {step === 1 && (
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
              <h2 className="text-lg font-semibold text-slate-800">
                {mode === "search"
                  ? "Search Existing Guest"
                  : "Create New Guest"}
              </h2>
              <button
                onClick={() => setMode(mode === "search" ? "create" : "search")}
                className="text-sm text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1"
              >
                {mode === "search" ? (
                  <>
                    <HiOutlineUserAdd className="w-4 h-4" /> Create New Guest
                  </>
                ) : (
                  <>
                    <HiOutlineSearch className="w-4 h-4" /> Search Existing
                    Guest
                  </>
                )}
              </button>
            </div>

            {mode === "search" ? (
              <>
                <div className="flex flex-col sm:flex-row gap-2 mb-4">
                  <input
                    type="text"
                    placeholder="Type to search by name, phone, email, or state..."
                    className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  {/* Clear Button */}
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      className="px-3 py-2.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Clear search"
                    >
                      <HiOutlineX className="w-5 h-5" />
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {/* 2. UPDATED EMPTY STATE MESSAGES */}
                  {!searchTerm.trim() ? (
                    <p className="text-sm text-slate-400 text-center py-8 italic">
                      Start typing a name, phone, email, or state to search...
                    </p>
                  ) : filteredGuests.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4">
                      No guests found. Try creating a new one.
                    </p>
                  ) : (
                    filteredGuests.map((g) => (
                      <div
                        key={g._id}
                        onClick={() => selectGuest(g)}
                        className="p-3 border border-slate-200 rounded-lg hover:bg-primary-50 hover:border-primary-200 cursor-pointer transition-colors"
                      >
                        <p className="font-medium text-slate-800">
                          {g.firstName} {g.lastName}
                        </p>
                        <p className="text-sm text-slate-500">
                          {g.phone} • {g.email || "No email"} •{" "}
                          {g.state || "No state"}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <form
                onSubmit={handleCreateGuest}
                className="space-y-5 max-w-2xl mx-auto"
              >
                {/* Section 1: Personal Details */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3 border-b border-slate-200 pb-1">
                    Personal Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        First Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newGuestForm.firstName}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            firstName: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="John"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newGuestForm.lastName}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            lastName: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="Doe"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={newGuestForm.phone}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            phone: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="+234 800 000 0000"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Email (Optional)
                      </label>
                      <input
                        type="email"
                        value={newGuestForm.email}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            email: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Identification & Demographics */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3 border-b border-slate-200 pb-1">
                    Identification
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Gender
                      </label>
                      <select
                        value={newGuestForm.gender}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            gender: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                      >
                        <option value="">Select Gender</option>
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Nationality
                      </label>
                      <input
                        type="text"
                        value={newGuestForm.nationality}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            nationality: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="e.g., Nigerian"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        ID Type
                      </label>
                      <select
                        value={newGuestForm.idType}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            idType: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                      >
                        <option value="">Select ID Type</option>
                        <option value="PASSPORT">Passport</option>
                        <option value="DRIVERS_LICENSE">
                          Driver's License
                        </option>
                        <option value="NATIONAL_ID">National ID (NIN)</option>
                        <option value="VOTERS_CARD">Voter's Card</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      ID Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={newGuestForm.idNumber}
                      onChange={(e) =>
                        setNewGuestForm({
                          ...newGuestForm,
                          idNumber: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                      placeholder="Enter ID number matching the type above"
                    />
                  </div>
                </div>

                {/* Section 3: Address */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3 border-b border-slate-200 pb-1">
                    Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Address
                      </label>
                      <input
                        type="text"
                        value={newGuestForm.address}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            address: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="Street name, house number, etc."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={newGuestForm.state}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            state: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="e.g., Lagos"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 4: Emergency Contact */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3 border-b border-slate-200 pb-1">
                    Emergency Contact
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Contact Name
                      </label>
                      <input
                        type="text"
                        value={newGuestForm.emergencyContactName}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            emergencyContactName: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="Full name of contact person"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        value={newGuestForm.emergencyContactPhone}
                        onChange={(e) =>
                          setNewGuestForm({
                            ...newGuestForm,
                            emergencyContactPhone: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        placeholder="+234 800 000 0000"
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full bg-emerald-600 text-white py-3 rounded-lg font-medium hover:bg-emerald-700 flex items-center justify-center gap-2 transition-colors mt-6 shadow-sm"
                >
                  <HiOutlineUserAdd className="w-5 h-5" /> Create Guest &
                  Continue
                </button>
              </form>
            )}
          </div>
        )}

        {/* Step 2: Dates & Room */}
        {step === 2 && (
          <div>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              Select Dates & Room Type
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Check-in
                </label>
                <input
                  type="date"
                  name="checkInDate"
                  value={formData.checkInDate}
                  onChange={handleDateChange}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Check-out
                </label>
                <input
                  type="date"
                  name="checkOutDate"
                  value={formData.checkOutDate}
                  onChange={handleDateChange}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Room Type
              </label>
              <select
                value={formData.roomTypeId}
                onChange={(e) =>
                  setFormData({ ...formData, roomTypeId: e.target.value })
                }
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
              >
                <option value="">Select Room Type</option>
                {roomTypes.map((rt) => (
                  <option key={rt._id} value={rt._id}>
                    {rt.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={checkAvailability}
              className="w-full bg-primary-600 text-white py-2.5 rounded-lg font-medium hover:bg-primary-700 transition-colors"
            >
              Check Availability
            </button>

            {availableRooms.length > 0 && (
              <div className="mt-6">
                <h3 className="text-md font-semibold text-slate-800 mb-3">
                  Available Rooms
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {availableRooms.map((room) => (
                    <button
                      key={room._id}
                      onClick={() => selectRoom(room)}
                      className="p-4 border-2 border-slate-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all text-center"
                    >
                      {console.log(room, "inside available room")}
                      <p className="text-xl font-bold text-slate-800">
                        {room.roomNumber}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {room.roomType?.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Confirm */}
        {step === 3 && (
          <div>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              Confirm Reservation
            </h2>
            <div className="bg-slate-50 p-4 rounded-lg space-y-3 text-sm border border-slate-200">
              <p>
                <span className="font-medium text-slate-700">Guest:</span>{" "}
                {guest.firstName} {guest.lastName}
              </p>
              <p>
                <span className="font-medium text-slate-700">Dates:</span>{" "}
                {formData.checkInDate} to {formData.checkOutDate}
              </p>
              <p>
                <span className="font-medium text-slate-700">Room:</span>{" "}
                {availableRooms.find((r) => r._id === formData.room)
                  ?.roomNumber || "N/A"}
              </p>
              <p>
                <span className="font-medium text-slate-700">Rate:</span>{" "}
                {console.log(formData, "formdata inside")}
                {formData.rate ? `₦${formData.rate.toLocaleString()}` : "N/A"}
              </p>
            </div>
            <button
              onClick={handleSubmit}
              className="w-full mt-6 bg-emerald-600 text-white py-3 rounded-lg font-medium hover:bg-emerald-700 transition-colors text-base"
            >
              Confirm Reservation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
