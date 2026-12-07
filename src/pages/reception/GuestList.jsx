import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { getApi } from "../../utils/api";
import { HiOutlineSearch, HiOutlinePlus, HiOutlineX } from "react-icons/hi";

export default function GuestList() {
  const [allGuests, setAllGuests] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchGuests();
  }, []);

  const fetchGuests = () => {
    setLoading(true);
    getApi(
      "/reception/guests",
      (res) => {
        console.log(res.data.data, "guest here");
        setAllGuests(res.data.data || []);
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching guests:", err);
        setLoading(false);
      },
    );
  };

  const filteredGuests = useMemo(() => {
    if (!search.trim()) return allGuests;

    const searchTerm = search.toLowerCase().trim();

    return allGuests.filter((guest) => {
      // Combine all searchable fields and convert to lowercase for case-insensitive matching
      const fullName =
        `${guest.firstName || ""} ${guest.lastName || ""}`.toLowerCase();
      const phone = guest.phone?.toLowerCase() || "";
      const email = guest.email?.toLowerCase() || "";
      const state = guest.state?.toLowerCase() || "";
      const idNumber = guest.idNumber?.toLowerCase() || "";

      return (
        fullName.includes(searchTerm) ||
        phone.includes(searchTerm) ||
        email.includes(searchTerm) ||
        state.includes(searchTerm) ||
        idNumber.includes(searchTerm)
      );
    });
  }, [allGuests, search]); // Only recalculates if allGuests or search changes

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Guest Directory</h1>
        <Link
          to="/reception/reservations/new"
          className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center gap-2"
        >
          <HiOutlinePlus /> New Reservation
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name, phone, email, state, or ID..."
              className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {/* Clear button (only shows when typing) */}
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                title="Clear search"
              >
                <HiOutlineX className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className="px-6 py-3">Guest Name</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">State</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-8 text-center text-slate-500"
                  >
                    Loading guests...
                  </td>
                </tr>
              ) : filteredGuests.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-8 text-center text-slate-500"
                  >
                    {search
                      ? `No guests found matching "${search}"`
                      : "No guests in the system yet."}
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => (
                  <tr
                    key={guest._id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-4 font-medium text-slate-800">
                      {guest.firstName} {guest.lastName}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <div>{guest.phone}</div>
                      <div className="text-xs text-slate-400">
                        {guest.email || "No email"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {guest.state || "-"}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-xs rounded-full">
                        Active
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/reception/guests/${guest._id}`}
                        className="text-primary-600 hover:text-primary-800 font-medium"
                      >
                        View Profile
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
