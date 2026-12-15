import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useReactToPrint } from "react-to-print";
import { stayService } from "../../services/reception/stayService";
import { paymentService } from "../../services/reception/paymentService";
import { reservationService } from "../../services/reception/reservationService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency, parseKobo } from "../../utils/formatCurrency";
import { useAuth } from "../../context/AuthContext";
import CheckoutReceipt from "../../components/CheckoutReceipt";
import {
  PageHeader,
  Panel,
  SectionTitle,
  StatusBadge,
  SearchInput,
  Modal,
  ConfirmDialog,
  Field,
  Notice,
  EmptyState,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonQuiet,
} from "./components/ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

const METHODS = [
  ["CASH", "Cash"],
  ["POS", "POS machine"],
  ["CARD", "Card"],
  ["BANK_TRANSFER", "Bank transfer"],
  ["OTHER", "Other"],
];

export default function CheckOutPage() {
  const { hasPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [departures, setDepartures] = useState([]);
  const [currentGuests, setCurrentGuests] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedStay, setSelectedStay] = useState(null);
  const [folio, setFolio] = useState(null);
  const [items, setItems] = useState([]);
  const [reservation, setReservation] = useState(null);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [allowBalance, setAllowBalance] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "CASH",
    reference: "",
    notes: "",
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [completed, setCompleted] = useState(null);
  const receiptRef = useRef();

  const canOverride = hasPermission("reception.checkoutWithBalance");

  const loadLists = async () => {
    setLoading(true);
    setError("");
    try {
      const [departuresRes, guestsRes] = await Promise.all([
        stayService.getTodaysDepartures(),
        stayService.getCurrentGuests(),
      ]);
      setDepartures(departuresRes.data.data || []);
      setCurrentGuests(guestsRes.data.data || []);
    } catch (err) {
      setError(errorMessage(err, "Could not load today's departures"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadStay = async (stay) => {
    setBusy(true);
    setError("");
    setFolio(null);
    setItems([]);
    setReservation(null);
    setQuote(null);
    setAllowBalance(false);
    try {
      // Move the bill to the full checkout amount (rate × nights spent)
      // before it is shown, so the guest can pay the accumulated total.
      try {
        await stayService.syncCheckoutCharges(stay._id);
      } catch (syncError) {
        // The bill and the preview still load if this step fails.
      }
      const [folioRes, itemsRes, quoteRes] = await Promise.all([
        stayService.getFolio(stay._id),
        stayService.getFolioItems(stay._id),
        stayService.getCheckoutPreview(stay._id),
      ]);
      setSelectedStay(stay);
      setFolio(folioRes.data.data);
      setItems(itemsRes.data.data || []);
      setQuote(quoteRes.data.data?.quote || null);

      const reservationId = stay.reservation?._id || stay.reservation || null;
      if (reservationId) {
        const res = await reservationService.getReservation(reservationId);
        setReservation(res.data.data || null);
      }
    } catch (err) {
      setError(errorMessage(err, "Could not load the guest bill"));
    } finally {
      setBusy(false);
    }
  };

  // Open a stay named in the address bar (from the dashboard or departures).
  useEffect(() => {
    const stayId = searchParams.get("stayId");
    if (!stayId || selectedStay) return;
    const match = [...departures, ...currentGuests].find(
      (stay) => String(stay._id) === String(stayId),
    );
    if (match) {
      loadStay(match);
      const next = new URLSearchParams(searchParams);
      next.delete("stayId");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departures, currentGuests]);

  const list = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return departures;
    return currentGuests.filter((stay) =>
      [
        stay.guest?.firstName,
        stay.guest?.lastName,
        stay.guest?.phone,
        stay.room?.roomNumber,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, departures, currentGuests]);

  const roomCharges = items
    .filter((item) => item.sourceType === "ROOM" && !item.voided)
    .reduce((sum, item) => sum + item.amount, 0);
  const otherCharges = (folio?.totalCharges || 0) - roomCharges;
  const discount = reservation?.discount || 0;
  const balance = folio?.balance || 0;

  // The checkout amount is the accumulated amount still owed on the bill.
  // It is filled in so the guest can pay the full bill in one step.
  const openPayment = () => {
    setPaymentForm({
      amount: balance > 0 ? (balance / 100).toFixed(2) : "",
      method: "CASH",
      reference: "",
      notes: "",
    });
    setPaymentOpen(true);
  };

  const handlePayment = async (event) => {
    event.preventDefault();
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0)
      return toast.error("Enter the amount the guest is paying");
    setBusy(true);
    try {
      await paymentService.payFolio(folio._id, {
        folioId: folio._id,
        amount: parseKobo(paymentForm.amount),
        paymentMethod: paymentForm.method,
        reference: paymentForm.reference,
        notes: paymentForm.notes,
      });
      toast.success("Money received and saved");
      setPaymentOpen(false);
      setPaymentForm({ amount: "", method: "CASH", reference: "", notes: "" });
      const [folioRes, itemsRes, quoteRes] = await Promise.all([
        stayService.getFolio(selectedStay._id),
        stayService.getFolioItems(selectedStay._id),
        stayService.getCheckoutPreview(selectedStay._id),
      ]);
      setFolio(folioRes.data.data);
      setItems(itemsRes.data.data || []);
      setQuote(quoteRes.data.data?.quote || null);
    } catch (err) {
      toast.error(errorMessage(err, "The payment could not be saved"));
    } finally {
      setBusy(false);
    }
  };

  const completeCheckout = async () => {
    setBusy(true);
    try {
      const res = await stayService.checkOut({
        stayId: selectedStay._id,
        actualCheckOutDate: new Date().toISOString(),
        allowOutstandingBalance: allowBalance && canOverride,
      });
      const data = res.data.data || {};
      setCompleted({
        stay: selectedStay,
        folio: data.folio || folio,
        invoice: data.invoice || null,
      });
      setConfirmOpen(false);
      toast.success("Guest checked out successfully");
      setSelectedStay(null);
      setFolio(null);
      setItems([]);
      setReservation(null);
      await loadLists();
    } catch (err) {
      toast.error(errorMessage(err, "Checkout could not be completed"));
    } finally {
      setBusy(false);
    }
  };

  const printReceipt = useReactToPrint({
    content: () => receiptRef.current,
    documentTitle: `Checkout_${completed?.stay?.guest?.lastName || "Guest"}`,
  });

  if (completed) {
    return (
      <div>
        <PageHeader
          title="Guest checked out successfully"
          description="The room is now marked for housekeeping."
        />
        <Panel className="max-w-3xl">
          <div className="p-5 space-y-4">
            <Notice tone="success">
              {completed.stay?.guest?.firstName}{" "}
              {completed.stay?.guest?.lastName} has left room{" "}
              {completed.stay?.room?.roomNumber || "—"}.
            </Notice>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-slate-500">Total charges</p>
                <p className="font-bold text-slate-900">
                  {formatCurrency(completed.folio?.totalCharges || 0)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-slate-500">Money received</p>
                <p className="font-bold text-slate-900">
                  {formatCurrency(completed.folio?.totalPayments || 0)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-slate-500">Amount remaining</p>
                <p className="font-bold text-slate-900">
                  {formatCurrency(completed.folio?.balance || 0)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonPrimary}
                onClick={printReceipt}
              >
                Print receipt
              </button>
              {completed.invoice?._id && (
                <Link
                  className={buttonSecondary}
                  to={`/reception/invoices/${completed.invoice._id}`}
                >
                  View invoice
                </Link>
              )}
              <Link className={buttonSecondary} to="/reception/current-guests">
                Current guests
              </Link>
              <Link className={buttonSecondary} to="/reception/dashboard">
                Back to dashboard
              </Link>
            </div>
          </div>
        </Panel>

        <div className="hidden">
          <div ref={receiptRef}>
            <CheckoutReceipt stay={completed.stay} folio={completed.folio} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Check out a guest"
        description="Find the guest, check the bill, receive money, then complete the checkout."
      />

      {error && (
        <div className="mb-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <Panel className="lg:col-span-2">
          <SectionTitle>Guests leaving today</SectionTitle>
          <div className="p-3 border-b border-slate-100">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Find guest by name, phone or room number"
            />
          </div>
          {loading ? (
            <p className="p-4 text-sm text-slate-500">Loading departures…</p>
          ) : list.length === 0 ? (
            <EmptyState
              title={
                search ? "No guest matches this search" : "No departures today"
              }
              message={
                search
                  ? "Check the spelling, or search with the room number."
                  : "You can still find a guest with the search box above."
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[28rem] overflow-y-auto">
              {list.map((stay) => (
                <li key={stay._id}>
                  <button
                    type="button"
                    onClick={() => loadStay(stay)}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 ${
                      selectedStay?._id === stay._id ? "bg-primary-50" : ""
                    }`}
                  >
                    <p className="font-semibold text-slate-900">
                      {stay.guest?.firstName} {stay.guest?.lastName}
                    </p>
                    <p className="text-sm text-slate-600">
                      Room {stay.room?.roomNumber || "—"} · leaves{" "}
                      {shortDate(stay.expectedCheckOutDate)}
                    </p>
                    <p
                      className={`text-sm font-semibold ${
                        (stay.balance || 0) > 0
                          ? "text-rose-700"
                          : "text-emerald-700"
                      }`}
                    >
                      Amount remaining {formatCurrency(stay.balance || 0)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-3">
          <SectionTitle>Guest bill</SectionTitle>
          {!selectedStay ? (
            <EmptyState
              title="Choose a guest"
              message="Press a guest on the left to see the bill."
            />
          ) : busy && !folio ? (
            <p className="p-4 text-sm text-slate-500">Loading the bill…</p>
          ) : (
            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {selectedStay.guest?.firstName}{" "}
                    {selectedStay.guest?.lastName}
                  </p>
                  <p className="text-sm text-slate-600">
                    Room {selectedStay.room?.roomNumber || "—"} · checked in{" "}
                    {shortDate(selectedStay.checkInDate)} · leaves{" "}
                    {shortDate(selectedStay.expectedCheckOutDate)}
                  </p>
                </div>
                <StatusBadge status="ACTIVE" />
              </div>

              <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 text-sm">
                <div className="flex justify-between px-3 py-2">
                  <span className="text-slate-600">Room charges</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(roomCharges)}
                  </span>
                </div>
                <div className="flex justify-between px-3 py-2">
                  <span className="text-slate-600">Other charges</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(Math.max(0, otherCharges))}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-600">Discount on booking</span>
                    <span className="font-medium text-slate-900">
                      −{formatCurrency(discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between px-3 py-2 bg-slate-50">
                  <span className="font-semibold text-slate-800">
                    Total charges
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(folio?.totalCharges || 0)}
                  </span>
                </div>
                <div className="flex justify-between px-3 py-2">
                  <span className="text-slate-600">Money received</span>
                  <span className="font-medium text-emerald-700">
                    {formatCurrency(folio?.totalPayments || 0)}
                  </span>
                </div>
              </div>

              <div
                className={`rounded-lg border-2 p-4 ${
                  balance > 0
                    ? "border-rose-300 bg-rose-50"
                    : "border-emerald-300 bg-emerald-50"
                }`}
              >
                <p className="text-sm font-medium text-slate-700">
                  Amount remaining
                </p>
                <p
                  className={`text-3xl font-bold ${
                    balance > 0 ? "text-rose-700" : "text-emerald-700"
                  }`}
                >
                  {formatCurrency(balance)}
                </p>
                {balance > 0 && (
                  <p className="text-sm text-rose-800 mt-1">
                    Receive the money, or ask a manager to allow checkout with a
                    balance.
                  </p>
                )}
              </div>

              {quote && quote.projectedBalance !== balance && (
                <Notice tone="info">
                  After the checkout calculation the balance will be{" "}
                  <strong>{formatCurrency(quote.projectedBalance)}</strong>.
                  {quote.earlyCheckout && " This is an early checkout."}
                  {quote.lateCheckout && " A late checkout may apply."}
                </Notice>
              )}

              {balance > 0 && canOverride && (
                <label className="flex items-start gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={allowBalance}
                    onChange={(event) => setAllowBalance(event.target.checked)}
                  />
                  I am allowed to check out this guest with money still owing.
                </label>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={buttonPrimary}
                  onClick={openPayment}
                  disabled={busy || balance <= 0}
                >
                  Receive payment
                </button>
                <Link
                  className={buttonSecondary}
                  to={`/reception/folios/${selectedStay._id}`}
                >
                  View full bill
                </Link>
                <button
                  type="button"
                  className={buttonSecondary}
                  onClick={() => setConfirmOpen(true)}
                  disabled={busy || (balance > 0 && !allowBalance)}
                >
                  Complete checkout
                </button>
              </div>
              {balance > 0 && !allowBalance && (
                <p className="text-sm text-rose-700">
                  Checkout is blocked until the balance is paid, or a manager
                  allows it.
                </p>
              )}
            </div>
          )}
        </Panel>
      </div>

      <Modal
        open={paymentOpen}
        title="Receive payment"
        onClose={() => setPaymentOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setPaymentOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="checkout-payment-form"
              className={buttonPrimary}
              disabled={busy}
            >
              {busy ? "Saving…" : "Save payment"}
            </button>
          </>
        }
      >
        <form
          id="checkout-payment-form"
          onSubmit={handlePayment}
          className="space-y-4"
        >
          <Notice tone={balance > 0 ? "warning" : "success"}>
            Amount remaining: <strong>{formatCurrency(balance)}</strong>
          </Notice>
          <Field label="Guest">
            <input
              className={inputClass}
              value={`${selectedStay?.guest?.firstName || ""} ${
                selectedStay?.guest?.lastName || ""
              }`}
              readOnly
            />
          </Field>
          <Field
            label="Amount to receive (₦)"
            required
            hint="The accumulated amount remaining is filled in."
          >
            <input
              type="number"
              min="1"
              step="0.01"
              required
              className={inputClass}
              value={paymentForm.amount}
              onChange={(event) =>
                setPaymentForm({ ...paymentForm, amount: event.target.value })
              }
              placeholder="0.00"
            />
          </Field>
          <Field label="Payment method" required>
            <select
              className={inputClass}
              value={paymentForm.method}
              onChange={(event) =>
                setPaymentForm({ ...paymentForm, method: event.target.value })
              }
            >
              {METHODS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Reference"
            hint="POS slip number or transfer reference."
          >
            <input
              className={inputClass}
              value={paymentForm.reference}
              onChange={(event) =>
                setPaymentForm({
                  ...paymentForm,
                  reference: event.target.value,
                })
              }
            />
          </Field>
          <Field label="Notes">
            <input
              className={inputClass}
              value={paymentForm.notes}
              onChange={(event) =>
                setPaymentForm({ ...paymentForm, notes: event.target.value })
              }
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title="Complete checkout?"
        message={`${selectedStay?.guest?.firstName || "This guest"} ${
          selectedStay?.guest?.lastName || ""
        } will leave room ${selectedStay?.room?.roomNumber || "—"}. The room will be marked for housekeeping.`}
        confirmLabel="Yes, complete checkout"
        busy={busy}
        onConfirm={completeCheckout}
        onCancel={() => setConfirmOpen(false)}
      >
        {balance > 0 && (
          <div className="mt-3">
            <Notice tone="warning">
              {formatCurrency(balance)} is still owed. A manager must allow this
              checkout.
            </Notice>
          </div>
        )}
      </ConfirmDialog>

      <p className="mt-4 text-xs text-slate-500">
        Need a printed invoice?{" "}
        <Link to="/reception/invoices" className={buttonQuiet}>
          Open invoices and receipts
        </Link>
      </p>
    </div>
  );
}
