import React from "react";

const CheckoutReceipt = React.forwardRef(
  ({ stay, folio, hotelName = "Grand Hotel Management" }, ref) => {
    const formatCurrency = (amount) => {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        minimumFractionDigits: 2,
      }).format(amount || 0);
    };

    const receiptDate = new Date().toLocaleString("en-NG", {
      dateStyle: "full",
      timeStyle: "short",
    });

    return (
      <div
        ref={ref}
        className="bg-white p-8 max-w-2xl mx-auto font-sans text-slate-800"
      >
        {/* Header */}
        <div className="text-center border-b-2 border-slate-800 pb-4 mb-6">
          <h1 className="text-3xl font-bold uppercase tracking-wider">
            {hotelName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            123 Hotel Avenue, Lagos, Nigeria
          </p>
          <p className="text-sm text-slate-600">
            Tel: +234 800 000 0000 | Email: info@grandhotel.com
          </p>
          <h2 className="text-xl font-bold mt-4 text-slate-900">
            OFFICIAL CHECK-OUT RECEIPT
          </h2>
        </div>

        {/* Guest & Stay Info */}
        <div className="grid grid-cols-2 gap-8 mb-6 text-sm">
          <div>
            <p className="font-bold text-slate-900 mb-1">Guest Information</p>
            <p>
              Name:{" "}
              {stay?.guest?.firstName.charAt(0).toUpperCase() +
                stay?.guest?.firstName.slice(1)}{" "}
              {stay?.guest?.lastName.charAt(0).toUpperCase() +
                stay?.guest?.lastName.slice(1)}
            </p>
            <p>Phone: {stay?.guest?.phone || "N/A"}</p>
            <p>Guest ID: {stay?.guest?._id?.slice(-6).toUpperCase()}</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-slate-900 mb-1">Stay Details</p>
            <p>
              Room Number:{" "}
              <span className="font-bold">
                {stay?.room?.roomNumber || "N/A"}
              </span>
            </p>
            <p>Check-In: {new Date(stay?.checkInDate).toLocaleDateString()}</p>
            <p>Actual Check-Out: {new Date().toLocaleDateString()}</p>
            <p>Receipt Date: {receiptDate}</p>
          </div>
        </div>

        {/* Financial Summary Table */}
        <table className="w-full text-sm mb-6 border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b-2 border-slate-800">
              <th className="text-left py-2 px-3">Description</th>
              <th className="text-right py-2 px-3">Charges</th>
              <th className="text-right py-2 px-3">Payments</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-200">
              <td className="py-3 px-3">Total Room & Service Charges</td>
              <td className="text-right py-3 px-3 font-medium">
                {formatCurrency(folio?.totalCharges)}
              </td>
              <td className="text-right py-3 px-3">-</td>
            </tr>
            <tr className="border-b border-slate-200">
              <td className="py-3 px-3">Total Payments Received</td>
              <td className="text-right py-3 px-3">-</td>
              <td className="text-right py-3 px-3 font-medium text-emerald-700">
                {formatCurrency(folio?.totalPayments)}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-slate-800">
              <td className="py-3 px-3 font-bold text-lg">FINAL BALANCE</td>
              <td
                colSpan="2"
                className="text-right py-3 px-3 font-bold text-lg text-slate-900"
              >
                {formatCurrency(folio?.balance)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-slate-300">
          <div className="flex justify-between items-end">
            <div className="text-xs text-slate-500 max-w-xs">
              <p className="font-bold mb-1">Terms & Conditions:</p>
              <p>
                This receipt serves as proof of settlement for the
                above-mentioned stay. All outstanding balances must be cleared
                prior to departure.
              </p>
            </div>
            <div className="text-center">
              <div className="border-b border-slate-800 w-48 mb-1"></div>
              <p className="text-xs font-bold uppercase">
                Authorized Signature
              </p>
            </div>
          </div>
          <p className="text-center text-xs text-slate-400 mt-8">
            Thank you for staying with us. We hope to see you again!
          </p>
        </div>
      </div>
    );
  },
);

export default CheckoutReceipt;
