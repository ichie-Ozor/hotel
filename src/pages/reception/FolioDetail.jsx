import { useState, useEffect } from "react";
import { getApi, postApi } from "../../utils/api";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { stayService } from "../../services/reception/stayService";
import { paymentService } from "../../services/reception/paymentService";
import { formatCurrency } from "../../utils/formatCurrency";
import { HiOutlinePlus, HiOutlineX } from "react-icons/hi";

export default function FolioDetail() {
  const { stayId } = useParams();
  const navigate = useNavigate();
  const [folio, setFolio] = useState(null);
  const [items, setItems] = useState([]); // Will hold CHARGES
  const [payments, setPayments] = useState([]); // Will hold PAYMENTS
  const [showAddCharge, setShowAddCharge] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [stayId]);

  const loadData = () => {
    setLoading(true);

    // 1. Fetch the Folio Summary
    getApi(
      `/reception/folios/${stayId}`,
      (folioRes) => {
        const folioData = folioRes.data.data;
        console.log(folioData, "folio data");
        setFolio(folioData);

        // 2. Fetch ALL Folio Items
        getApi(
          `/reception/folios/${stayId}/items`,
          (itemsRes) => {
            const allItems = itemsRes.data.data || [];

            // Filter strictly based on sourceType (case-insensitive for safety)
            const chargesList = allItems.filter(
              (item) => item.sourceType?.toUpperCase() !== "PAYMENT",
            );
            const itemsAsPayments = allItems.filter(
              (item) => item.sourceType?.toUpperCase() === "PAYMENT",
            );

            setItems(chargesList);

            // 3. Also fetch from the dedicated payments endpoint (if your backend uses one)
            getApi(
              `/reception/payment?folio=${folioData._id}`,
              (payRes) => {
                // Combine payments from FolioItems and the dedicated Payment endpoint
                const dedicatedPayments = payRes.data.data || [];
                setPayments([...itemsAsPayments, ...dedicatedPayments]);
                setLoading(false);
              },
              () => {
                // If the dedicated endpoint doesn't exist, just use the filtered FolioItems
                setPayments(itemsAsPayments);
                setLoading(false);
              },
            );
          },
          (err) => {
            console.log(err, "error fetching items");
            setLoading(false);
          },
        );
      },
      (err) => {
        console.log(err, "error fetching folio");
        setLoading(false);
      },
    );
  };

  const handleVoidItem = async (itemId) => {
    if (!window.confirm("Are you sure you want to void this charge?")) return;
    const reason = window.prompt("Reason for voiding:");
    if (!reason) return;
    try {
      await stayService.voidFolioItem(stayId, itemId, reason);
      toast.success("Item voided");
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to void");
    }
  };

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">Loading folio...</div>
    );
  if (!folio)
    return (
      <div className="text-center py-12 text-rose-600">Folio not found</div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="text-sm text-slate-500 hover:text-slate-700 mb-1"
          >
            ← Back
          </button>
          <h1 className="text-[16px] font-bold text-slate-800">
            Guest Folio{" "}
            <span className="text-[28px] text-emerald-600">
              {folio.guest.firstName.charAt(0).toUpperCase() +
                folio.guest.firstName.slice(1)}{" "}
              {folio.guest.lastName.charAt(0).toUpperCase() +
                folio.guest.lastName.slice(1)}
            </span>
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddCharge(true)}
            className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-200 flex items-center gap-2"
          >
            <HiOutlinePlus /> Add Charge
          </button>
          <button
            onClick={() => setShowPayment(true)}
            className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center gap-2"
          >
            <HiOutlinePlus /> Record Payment
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 uppercase tracking-wide">
            Total Charges
          </p>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {formatCurrency(folio.totalCharges)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 uppercase tracking-wide">
            Total Payments
          </p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {formatCurrency(folio.totalPayments)}
          </p>
        </div>
        <div
          className={`rounded-xl border p-5 ${
            folio.balance > 0
              ? "bg-rose-50 border-rose-200"
              : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <p className="text-xs text-slate-600 uppercase tracking-wide">
            Balance
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${
              folio.balance > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {formatCurrency(folio.balance)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Charges Column */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-semibold text-slate-800">Charges</h2>
            <span className="text-xs text-slate-500">{items.length} items</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-125 overflow-y-auto">
            {items.length === 0 ? (
              <p className="p-6 text-center text-slate-500 text-sm">
                No charges recorded yet
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item._id}
                  className={`p-4 ${item.voided ? "opacity-50 bg-slate-50" : ""}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-slate-800 text-sm">
                        {item.description}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.department} • {item.sourceType?.replace("_", " ")}{" "}
                        • Qty: {item.quantity} ×{" "}
                        {formatCurrency(item.unitPrice)}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-800">
                        {formatCurrency(item.amount)}
                      </p>
                      {item.voided ? (
                        <span className="text-xs text-rose-600 font-bold">
                          VOIDED
                        </span>
                      ) : (
                        <button
                          onClick={() => handleVoidItem(item._id)}
                          className="text-xs text-slate-400 hover:text-rose-600 mt-1 transition-colors"
                        >
                          Void
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Payments Column */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-semibold text-slate-800">Payments</h2>
            <span className="text-xs text-slate-500">
              {payments.length} payments
            </span>
          </div>
          <div className="divide-y divide-slate-100 max-h-125 overflow-y-auto">
            {payments.length === 0 ? (
              <p className="p-6 text-center text-slate-500 text-sm">
                No payments recorded yet
              </p>
            ) : (
              payments.map((pay) => (
                <div key={pay._id} className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-emerald-700 text-sm">
                        Payment Received
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {pay.method || pay.sourceType || "PAYMENT"} •{" "}
                        {pay.department || "Front Office"}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {pay.description || pay.reference || "No reference"}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {new Date(pay.createdAt || pay.date).toLocaleString()}
                      </p>
                    </div>
                    <p className="font-semibold text-emerald-600">
                      -{formatCurrency(pay.amount)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Charge Modal */}
      {showAddCharge && (
        <AddChargeModal
          stayId={stayId}
          folioId={folio._id}
          onClose={() => setShowAddCharge(false)}
          onSuccess={() => {
            setShowAddCharge(false);
            loadData();
          }}
        />
      )}

      {/* Payment Modal */}
      {showPayment && (
        <PaymentModal
          folioId={folio._id}
          balance={folio.balance}
          onClose={() => setShowPayment(false)}
          onSuccess={() => {
            setShowPayment(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function AddChargeModal({ stayId, folioId, onClose, onSuccess }) {
  const [form, setForm] = useState({
    department: "Front Office",
    description: "",
    quantity: 1,
    unitPrice: 0,
    sourceType: "OTHER",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await stayService.addFolioItem(stayId, { ...form, folioId });
      toast.success("Charge added");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add charge");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-slate-800">Add Charge</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <input
              required
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Quantity
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) =>
                  setForm({ ...form, quantity: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Unit Price (₦)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.unitPrice}
                onChange={(e) =>
                  setForm({ ...form, unitPrice: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Source Type
            </label>
            <select
              value={form.sourceType}
              onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
            >
              <option value="ROOM">Room</option>
              <option value="RESTAURANT">Restaurant</option>
              <option value="BAR">Bar</option>
              <option value="LAUNDRY">Laundry</option>
              <option value="ROOM_SERVICE">Room Service</option>
              <option value="MINIBAR">Minibar</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div className="bg-slate-50 p-3 rounded-lg text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Total:</span>{" "}
              <span className="font-bold text-slate-800">
                {formatCurrency(form.quantity * form.unitPrice)}
              </span>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 text-white py-2.5 rounded-lg font-medium hover:bg-primary-700 disabled:bg-slate-300"
          >
            {loading ? "Adding..." : "Add Charge"}
          </button>
        </form>
      </div>
    </div>
  );
}

function PaymentModal({ folioId, balance, onClose, onSuccess }) {
  const [form, setForm] = useState({
    // Adjust the division by 100 if your frontend already receives Naira instead of Kobo
    amount: balance > 0 ? balance.toFixed(2) : 0,
    method: "CASH",
    reference: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("submit");
    setLoading(true);
    try {
      const amountInBaseUnit = Math.round(Number(form.amount));

      // await paymentService.createPayment({
      //   folioId,
      //   amount: amountInBaseUnit,
      //   method: form.method,
      //   reference: form.reference,
      //   notes: form.notes,
      // });
      postApi(
        "/reception/payment",
        {
          folioId,
          amount: amountInBaseUnit,
          method: form.method,
          reference: form.reference,
          notes: form.notes,
        },
        (res) => {
          console.log(res, "payment recorded");
          toast.success("Payment recorded");
          onSuccess();
        },
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to record payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-slate-800">
            Record Payment
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>
        <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg mb-4 text-sm">
          <span className="text-rose-700">Outstanding Balance:</span>{" "}
          <span className="font-bold text-rose-800">
            {formatCurrency(balance)}
          </span>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Amount (₦)
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) =>
                setForm({ ...form, amount: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Payment Method
            </label>
            <select
              value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
            >
              <option value="CASH">Cash</option>
              <option value="POS">POS</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CARD">Card</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Reference (optional)
            </label>
            <input
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              placeholder="Transaction ID, POS slip #, etc."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-700 disabled:bg-slate-300"
          >
            {loading ? "Processing..." : "Record Payment"}
          </button>
        </form>
      </div>
    </div>
  );
}
