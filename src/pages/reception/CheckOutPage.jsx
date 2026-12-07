import { useState, useEffect, useRef } from "react";
import { getApi, postApi } from "../../utils/api";
import toast from "react-hot-toast";
import {
  HiOutlineLogout,
  HiOutlinePlus,
  HiOutlineX,
  HiOutlinePrinter,
} from "react-icons/hi";
import { useReactToPrint } from "react-to-print";
import CheckoutReceipt from "../../components/CheckoutReceipt"; // Adjust path as needed
import { useAuth } from "../../context/AuthContext";
import { formatCurrency, parseKobo } from "../../utils/formatCurrency";

export default function CheckOutPage() {
  const [departures, setDepartures] = useState([]);
  const [selectedStay, setSelectedStay] = useState(null);
  const [folio, setFolio] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quote, setQuote] = useState(null);
  const [allowBalance, setAllowBalance] = useState(false);
  const { user } = useAuth();
  const canOverrideBalance =
    ["ADMIN", "SUPER_ADMIN"].includes(user?.role) ||
    Boolean(user?.permissions?.includes("checkout_with_balance"));

  // Payment & Receipt State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [checkoutData, setCheckoutData] = useState(null); // Stores final data for receipt
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "CASH",
    reference: "",
  });

  // Ref for the printable component
  const componentRef = useRef();

  useEffect(() => {
    fetchDepartures();
  }, []);

  const fetchDepartures = () => {
    getApi(
      "/reception/departures/today",
      (res) => setDepartures(res.data.data || []),
      (err) =>
        setError(err.response?.data?.message || "Error fetching departures"),
    );
  };

  const selectStay = async (stay) => {
    setSelectedStay(stay);
    setError("");
    try {
      getApi(
        `/reception/folios/${stay._id}`,
        (res) => setFolio(res.data.data),
        (err) => setError("Failed to load folio"),
      );
      getApi(
        `/reception/stays/${stay._id}/checkout-preview`,
        (res) => setQuote(res.data.data?.quote || null),
        () => setQuote(null),
      );
    } catch (error) {
      setError("Failed to load folio");
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    console.log(paymentForm, "payment fiorm");
    if (!paymentForm.amount || paymentForm.amount <= 0) {
      return toast.error("Please enter a valid payment amount");
    }

    setLoading(true);
    try {
      postApi(
        `/reception/folios/${folio._id}/payments`,
        {
          folioId: folio._id,
          amount: parseKobo(paymentForm.amount),
          paymentMethod: paymentForm.method,
          reference: paymentForm.reference,
        },
        (res) => {
          toast.success("Payment recorded successfully!");
          setFolio(res.data.data);
          setShowPaymentModal(false);
          setPaymentForm({ amount: "", method: "CASH", reference: "" });
        },
        (err) =>
          toast.error(
            err.response?.data?.message || "Failed to record payment",
          ),
      );
    } catch (error) {
      toast.error("Payment failed");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!selectedStay) return;
    setLoading(true);

    // NOTE: Using current date allows early check-out.
    // The backend will record this as actualCheckOutDate.
    const data = {
      stayId: selectedStay._id,
      actualCheckOutDate: new Date().toISOString(),
      allowOutstandingBalance: allowBalance && canOverrideBalance,
    };

    try {
      postApi(
        "/reception/checkout",
        data,
        (res) => {
          toast.success("Guest checked out successfully!");

          // Save the final state to display on the receipt
          setCheckoutData({
            stay: selectedStay,
            folio: res.data.data?.folio || folio, // Use updated folio from backend if available
          });

          setShowReceiptModal(true); // Open receipt instead of just clearing

          // Reset local selection
          setSelectedStay(null);
          setFolio(null);
          fetchDepartures();
        },
        (err) => toast.error(err.response?.data?.message || "Check-out failed"),
      );
    } catch (error) {
      toast.error("Check-out failed");
    } finally {
      setLoading(false);
    }
  };

  // Configure the print handler
  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
    documentTitle: `Checkout_Receipt_${checkoutData?.stay?.guest?.lastName || "Guest"}_${Date.now()}`,
    onAfterPrint: () => {
      setShowReceiptModal(false);
      setCheckoutData(null);
    },
  });

  console.log(departures, "departures in checkout page");

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Check-Out Desk</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Departures List */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">
              Today's Expected Departures
            </h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-150 overflow-y-auto">
            {departures.length === 0 ? (
              <p className="p-6 text-center text-slate-500">
                No departures expected today.
              </p>
            ) : (
              departures.map((stay) => (
                <div
                  key={stay._id}
                  onClick={() => selectStay(stay)}
                  className={`p-4 cursor-pointer transition-colors ${
                    selectedStay?._id === stay._id
                      ? "bg-primary-50 border-l-4 border-primary-500"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <p className="font-medium text-slate-800">
                    {stay.guest?.firstName} {stay.guest?.lastName}
                  </p>
                  <p className="text-sm text-slate-500">
                    Room {stay.room?.roomNumber} • Expected Checkout:{" "}
                    {new Date(stay.expectedCheckOutDate).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Folio Summary & Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-fit sticky top-8">
          <h2 className="font-semibold text-slate-800 mb-4">
            Folio Summary for{" "}
            {(() => {
              const firstName = selectedStay?.guest?.firstName;
              const lastName = selectedStay?.guest?.lastName;
              return firstName && lastName
                ? `${firstName.charAt(0).toUpperCase() + firstName.slice(1)} ${lastName.charAt(0).toUpperCase() + lastName.slice(1)}`
                : "Guest";
            })()}
          </h2>

          {folio ? (
            <div className="space-y-4">
              {console.log(folio, "folio", selectedStay.guest)}
              <div className="bg-slate-50 p-4 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Charges:</span>
                  <span className="font-medium">
                    {formatCurrency(folio.totalCharges)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Payments:</span>
                  <span className="font-medium text-emerald-600">
                    {formatCurrency(folio.totalPayments)}
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between">
                  <span className="font-bold text-slate-800">Balance:</span>
                  <span
                    className={`font-bold ${folio.balance > 0 ? "text-rose-600" : "text-emerald-600"}`}
                  >
                    {formatCurrency(folio.balance)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowPaymentModal(true)}
                className="w-full bg-slate-100 text-slate-700 py-2.5 rounded-lg font-medium hover:bg-slate-200 flex items-center justify-center gap-2 transition-colors"
              >
                <HiOutlinePlus className="w-4 h-4" /> Record Payment
              </button>

              {quote && (
                <div className="bg-slate-50 p-4 rounded-lg space-y-1 text-xs text-slate-600">
                  <p className="flex justify-between">
                    <span>Nights stayed</span>
                    <span className="font-medium">{quote.nightsStayed}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Billable nights</span>
                    <span className="font-medium">{quote.billableNights}</span>
                  </p>
                  {quote.earlyCheckout && (
                    <p className="text-amber-600">
                      Early checkout — policy: {quote.policy.replace(/_/g, " ")}
                    </p>
                  )}
                  {quote.lateCheckout && (
                    <p className="text-amber-600">
                      Late checkout{quote.lateCheckoutFee > 0
                        ? ` — fee ${formatCurrency(quote.lateCheckoutFee)}`
                        : ""}
                    </p>
                  )}
                  <p className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-800">
                    <span>Balance after checkout charges</span>
                    <span>{formatCurrency(quote.projectedBalance)}</span>
                  </p>
                </div>
              )}

              {canOverrideBalance && folio.balance > 0 && (
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={allowBalance}
                    onChange={(e) => setAllowBalance(e.target.checked)}
                  />
                  Authorize check-out with outstanding balance
                </label>
              )}

              <button
                onClick={handleCheckOut}
                disabled={loading || (folio.balance > 0 && !allowBalance)}
                className="w-full bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
              >
                <HiOutlineLogout />{" "}
                {loading ? "Processing..." : "Complete Check-Out"}
              </button>

              {folio.balance > 0 && (
                <p className="text-xs text-rose-600 text-center font-medium">
                  Outstanding balance must be cleared before check-out.
                </p>
              )}
              {folio.balance === 0 && (
                <p className="text-xs text-emerald-600 text-center font-medium">
                  Balance cleared. Ready for early or scheduled check-out.
                </p>
              )}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">
              Select a guest to view their folio.
            </p>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-800">
                Record Payment
              </h2>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Amount (₦)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, amount: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentForm.method}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, method: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card (POS)</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-lg font-medium hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-medium hover:bg-emerald-700 disabled:bg-slate-300"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && checkoutData && (
        <div className="fixed inset-0 bg-slate-900/80 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl my-8">
            <div className="flex justify-between items-center p-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-800">
                Checkout Receipt
              </h2>
              <button
                onClick={() => {
                  setShowReceiptModal(false);
                  setCheckoutData(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <HiOutlineX className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 max-h-[80vh] overflow-y-auto bg-slate-100">
              {/* The component that will be printed */}
              <CheckoutReceipt
                ref={componentRef}
                stay={checkoutData.stay}
                folio={checkoutData.folio}
              />
              0
            </div>

            <div className="p-4 border-t border-slate-200 flex justify-end gap-3 bg-white rounded-b-xl">
              <button
                onClick={() => {
                  setShowReceiptModal(false);
                  setCheckoutData(null);
                }}
                className="px-4 py-2 text-slate-700 font-medium hover:bg-slate-100 rounded-lg"
              >
                Close
              </button>
              <button
                onClick={handlePrint}
                className="px-6 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 flex items-center gap-2"
              >
                <HiOutlinePrinter /> Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
