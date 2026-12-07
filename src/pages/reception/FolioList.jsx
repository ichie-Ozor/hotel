import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { stayService } from "../../services/reception/stayService";
import { formatCurrency } from "../../utils/formatCurrency";
import { HiOutlineEye, HiOutlineLogout } from "react-icons/hi";
import { getApi } from "../../utils/api";

export default function FolioList() {
  const [stays, setStays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActiveStays();
  }, []);

  const fetchActiveStays = () => {
    setLoading(true);

    getApi(
      "/reception/stays/active", // Just call the endpoint directly
      (res) => {
        console.log(res, "fetching folio");
        setStays(res.data.data || []);
        setLoading(false);
      },
      (err) => {
        console.log(err, "error from folio");
        setLoading(false);
      },
    );
  };

  if (loading) {
    return (
      <div className="text-center py-12 text-slate-500">
        Loading active folios...
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Active Folios & Payments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage charges and payments for currently checked-in guests.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3">Guest Name</th>
              <th className="px-6 py-3">Room</th>
              <th className="px-6 py-3">Check-in Date</th>
              <th className="px-6 py-3">Expected Check-out</th>
              <th className="px-6 py-3 text-right">Current Balance</th>
              <th className="px-6 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {stays.length === 0 ? (
              <tr>
                <td
                  colSpan="6"
                  className="px-6 py-8 text-center text-slate-500"
                >
                  No active guests currently checked in.
                </td>
              </tr>
            ) : (
              stays.map((stay) => (
                <tr
                  key={stay._id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-800">
                      {stay.guest?.firstName} {stay.guest?.lastName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {stay.guest?.phone}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 font-medium">
                    {stay.room?.roomNumber || "N/A"}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(stay.checkInDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(stay.expectedCheckOutDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {/* Assuming the stay object or a quick folio fetch has the balance. 
                        For simplicity, we'll link to the detail page where the exact balance is calculated. */}
                    <Link
                      to={`/reception/folios/${stay._id}`}
                      className="text-primary-600 hover:text-primary-800 font-medium text-xs"
                    >
                      View Balance →
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <Link
                        to={`/reception/folios/${stay._id}`}
                        className="text-slate-500 hover:text-primary-600 transition-colors"
                        title="View Folio & Add Charges"
                      >
                        <HiOutlineEye className="w-5 h-5" />
                      </Link>
                      <Link
                        to={`/reception/check-out?stayId=${stay._id}`}
                        className="text-slate-500 hover:text-rose-600 transition-colors"
                        title="Proceed to Check-Out"
                      >
                        <HiOutlineLogout className="w-5 h-5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
