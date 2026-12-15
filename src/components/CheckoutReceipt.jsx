import React from "react";
import { formatCurrency } from "../utils/formatCurrency";

/**
 * Printable checkout receipt. It only shows data the backend returned.
 * Hotel contact details are added by the hotel's own stationery.
 */
const CheckoutReceipt = React.forwardRef(
  ({ stay, folio, hotelName = "Hotel Reception" }, ref) => {
    const guestName = stay?.guest
      ? `${stay.guest.firstName || ""} ${stay.guest.lastName || ""}`.trim()
      : "Guest";

    const receiptDate = new Date().toLocaleString("en-NG", {
      dateStyle: "full",
      timeStyle: "short",
    });

    return (
      <div
        ref={ref}
        className="bg-white p-8 max-w-2xl mx-auto font-sans text-slate-800"
      >
        <div className="text-center border-b-2 border-slate-800 pb-4 mb-6">
          <h1 className="text-3xl font-bold uppercase tracking-wider">
            {hotelName}
          </h1>
          <h2 className="text-xl font-bold mt-2 text-slate-900">
            GUEST CHECKOUT RECEIPT
          </h2>
          <p className="text-sm text-slate-600 mt-1">{receiptDate}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-6 text-sm">
          <div>
            <p className="font-bold text-slate-900 mb-1">Guest</p>
            <p>Name: {guestName}</p>
            <p>Phone: {stay?.guest?.phone || "N/A"}</p>
            <p>Guest ID: {stay?.guest?.guestId || "N/A"}</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-slate-900 mb-1">Stay</p>
            <p>
              Room:{" "}
              <span className="font-bold">
                {stay?.room?.roomNumber || "N/A"}
              </span>
            </p>
            <p>
              Check-in:{" "}
              {stay?.checkInDate
                ? new Date(stay.checkInDate).toLocaleDateString("en-NG")
                : "N/A"}
            </p>
            <p>
              Check-out:{" "}
              {stay?.actualCheckOutDate
                ? new Date(stay.actualCheckOutDate).toLocaleDateString("en-NG")
                : new Date().toLocaleDateString("en-NG")}
            </p>
          </div>
        </div>

        <table className="w-full text-sm mb-6 border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b-2 border-slate-800">
              <th className="text-left py-2 px-3">Description</th>
              <th className="text-right py-2 px-3">Charges</th>
              <th className="text-right py-2 px-3">Money received</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-200">
              <td className="py-3 px-3">Total room and service charges</td>
              <td className="text-right py-3 px-3 font-medium">
                {formatCurrency(folio?.totalCharges || 0)}
              </td>
              <td className="text-right py-3 px-3">—</td>
            </tr>
            <tr className="border-b border-slate-200">
              <td className="py-3 px-3">Total payments received</td>
              <td className="text-right py-3 px-3">—</td>
              <td className="text-right py-3 px-3 font-medium text-emerald-700">
                {formatCurrency(folio?.totalPayments || 0)}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-slate-800">
              <td className="py-3 px-3 font-bold text-lg">Amount remaining</td>
              <td
                colSpan="2"
                className="text-right py-3 px-3 font-bold text-lg text-slate-900"
              >
                {formatCurrency(folio?.balance || 0)}
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-12 pt-4 border-t border-slate-300 flex justify-between items-end">
          <p className="text-xs text-slate-500 max-w-xs">
            Thank you for staying with us.
          </p>
          <div className="text-center">
            <div className="border-b border-slate-800 w-48 mb-1" />
            <p className="text-xs font-bold uppercase">Received by</p>
          </div>
        </div>
      </div>
    );
  },
);

export default CheckoutReceipt;
