import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { stayService } from "../../services/reception/stayService";
import { paymentService } from "../../services/reception/paymentService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency, parseKobo } from "../../utils/formatCurrency";
import { useAuth } from "../../context/AuthContext";
import {
  PageHeader,
  Panel,
  SectionTitle,
  StatusBadge,
  Modal,
  ConfirmDialog,
  Field,
  Notice,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
} from "./components/ReceptionWidgets";

const shortDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

const METHODS = [
  ["CASH", "Cash"],
  ["POS", "POS machine"],
  ["CARD", "Card"],
  ["BANK_TRANSFER", "Bank transfer"],
  ["OTHER", "Other"],
];

export default function FolioDetail() {
  const { stayId } = useParams();
  const { hasPermission } = useAuth();
  const [folio, setFolio] = useState(null);
  const [items, setItems] = useState([]);
  const [payments, setPayments] = useState([]);
  const [stay, setStay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [chargeOpen, setChargeOpen] = useState(false);
  const [chargeForm, setChargeForm] = useState({
    description: "",
    department: "Front Office",
    quantity: 1,
    unitPrice: "",
  });

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "CASH",
    reference: "",
    notes: "",
  });

  const [voidTarget, setVoidTarget] = useState(null);
  const [voidReason, setVoidReason] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [folioRes, itemsRes, stayRes] = await Promise.all([
        stayService.getFolio(stayId),
        stayService.getFolioItems(stayId),
        stayService.getStay(stayId).catch(() => null),
      ]);
      const folioData = folioRes.data.data;
      setFolio(folioData);
      setItems(itemsRes.data.data || []);
      setStay(stayRes?.data?.data?.stay || null);

      if (folioData?._id) {
        const byFolio = await paymentService
          .getPayments({ folio: folioData._id, limit: 100 })
          .catch(() => null);
        setPayments(byFolio?.data?.data?.records || []);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Could not load the guest bill"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stayId]);

  const addCharge = async (event) => {
    event.preventDefault();
    if (!chargeForm.description.trim())
      return toast.error("Write what the charge is for");
    if (!chargeForm.unitPrice || Number(chargeForm.unitPrice) <= 0)
      return toast.error("Enter the amount of the charge");
    setBusy(true);
    try {
      await stayService.addFolioItem(stayId, {
        description: chargeForm.description.trim(),
        department: chargeForm.department,
        quantity: Number(chargeForm.quantity) || 1,
        unitPrice: parseKobo(chargeForm.unitPrice),
        sourceType: "OTHER",
      });
      toast.success("Charge added to the bill");
      setChargeOpen(false);
      setChargeForm({
        description: "",
        department: "Front Office",
        quantity: 1,
        unitPrice: "",
      });
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "The charge could not be added"));
    } finally {
      setBusy(false);
    }
  };

  const receivePayment = async (event) => {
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
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "The payment could not be saved"));
    } finally {
      setBusy(false);
    }
  };

  const voidItem = async () => {
    if (!voidReason.trim()) return toast.error("Give the reason for voiding");
    setBusy(true);
    try {
      await stayService.voidFolioItem(stayId, voidTarget._id, voidReason.trim());
      toast.success("Charge removed from the bill");
      setVoidTarget(null);
      setVoidReason("");
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "The charge could not be voided"));
    } finally {
      setBusy(false);
    }
  };

  if (loading)
    return <div className="text-center py-16 text-slate-500">Loading guest bill…</div>;

  if (!folio)
    return (
      <div className="text-center py-16 text-slate-600">
        This guest bill was not found.
      </div>
    );

  const guestName = folio.guest
    ? `${folio.guest.firstName} ${folio.guest.lastName}`
    : "Guest";
  const visibleCharges = items.filter((item) => !item.voided);

  return (
    <div>
      <PageHeader
        title={`Guest bill · ${guestName}`}
        description={
          stay?.room?.roomNumber
            ? `Room ${stay.room.roomNumber} · in house`
            : "Guest bill"
        }
        actions={
          <>
            <Link className={buttonSecondary} to="/reception/current-guests">
              Current guests
            </Link>
            {hasPermission("reception.checkout") && stay?._id && (
              <Link
                className={buttonPrimary}
                to={`/reception/check-out?stayId=${stay._id}`}
              >
                Check out
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-600">Total charges</p>
          <p className="text-2xl font-bold text-slate-900">
            {formatCurrency(folio.totalCharges || 0)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-600">Money received</p>
          <p className="text-2xl font-bold text-emerald-700">
            {formatCurrency(folio.totalPayments || 0)}
          </p>
        </div>
        <div
          className={`rounded-xl border-2 p-4 ${
            (folio.balance || 0) > 0
              ? "bg-rose-50 border-rose-300"
              : "bg-emerald-50 border-emerald-300"
          }`}
        >
          <p className="text-sm text-slate-700">Amount remaining</p>
          <p
            className={`text-2xl font-bold ${
              (folio.balance || 0) > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {formatCurrency(folio.balance || 0)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {hasPermission("reception.update") && (
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setChargeOpen(true)}
          >
            Add charge
          </button>
        )}
        {hasPermission("reception.payment.create") && folio.status !== "CLOSED" && (
          <button
            type="button"
            className={buttonPrimary}
            onClick={() => setPaymentOpen(true)}
          >
            Receive payment
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel>
          <SectionTitle>
            Charges
            <span className="ml-2 text-sm font-normal text-slate-500">
              {visibleCharges.length} item{visibleCharges.length === 1 ? "" : "s"}
            </span>
          </SectionTitle>
          {items.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No charges yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[26rem] overflow-y-auto">
              {items.map((item) => (
                <li
                  key={item._id}
                  className={`px-4 py-3 flex items-start justify-between gap-3 ${
                    item.voided ? "opacity-60" : ""
                  }`}
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {item.description}
                      {item.voided && (
                        <span className="ml-2 text-xs font-bold text-rose-700">
                          Removed
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.department} · {shortDateTime(item.createdAt)}
                    </p>
                    {item.voidReason && (
                      <p className="text-xs text-rose-700">
                        Reason: {item.voidReason}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-slate-900">
                      {formatCurrency(item.amount)}
                    </p>
                    {!item.voided &&
                      hasPermission("reception.folio.void") &&
                      folio.status !== "CLOSED" && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-rose-700 hover:underline"
                          onClick={() => {
                            setVoidTarget(item);
                            setVoidReason("");
                          }}
                        >
                          Void
                        </button>
                      )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <SectionTitle>Money received</SectionTitle>
          {payments.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No payments yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[26rem] overflow-y-auto">
              {payments.map((payment) => (
                <li
                  key={payment._id}
                  className="px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {formatCurrency(payment.amount)}
                      <span className="ml-2 text-xs font-normal text-slate-500">
                        {String(payment.method || "").replace(/_/g, " ")}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {payment.paymentNumber} ·{" "}
                      {shortDateTime(payment.date || payment.createdAt)}
                    </p>
                    {payment.reference && (
                      <p className="text-xs text-slate-500">
                        Reference: {payment.reference}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <StatusBadge status={payment.status || "COMPLETED"} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Add charge */}
      <Modal
        open={chargeOpen}
        title="Add a charge to this bill"
        onClose={() => setChargeOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setChargeOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-charge-form"
              className={buttonPrimary}
              disabled={busy}
            >
              {busy ? "Adding…" : "Add charge"}
            </button>
          </>
        }
      >
        <form id="add-charge-form" onSubmit={addCharge} className="space-y-4">
          <Field label="What is the charge for?" required>
            <input
              className={inputClass}
              value={chargeForm.description}
              onChange={(event) =>
                setChargeForm({ ...chargeForm, description: event.target.value })
              }
              placeholder="For example: laundry"
            />
          </Field>
          <Field label="Department">
            <select
              className={inputClass}
              value={chargeForm.department}
              onChange={(event) =>
                setChargeForm({ ...chargeForm, department: event.target.value })
              }
            >
              {["Front Office", "Restaurant", "Bar", "Laundry", "Room Service", "Minibar", "Other"].map(
                (name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ),
              )}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity" required>
              <input
                type="number"
                min="1"
                className={inputClass}
                value={chargeForm.quantity}
                onChange={(event) =>
                  setChargeForm({ ...chargeForm, quantity: event.target.value })
                }
              />
            </Field>
            <Field label="Price each (₦)" required>
              <input
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                value={chargeForm.unitPrice}
                onChange={(event) =>
                  setChargeForm({ ...chargeForm, unitPrice: event.target.value })
                }
              />
            </Field>
          </div>
          <Notice tone="info">
            Total:{" "}
            {formatCurrency(
              parseKobo(
                (Number(chargeForm.quantity) || 0) *
                  (Number(chargeForm.unitPrice) || 0),
              ),
            )}
          </Notice>
        </form>
      </Modal>

      {/* Receive payment */}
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
              form="bill-payment-form"
              className={buttonPrimary}
              disabled={busy}
            >
              {busy ? "Saving…" : "Save payment"}
            </button>
          </>
        }
      >
        <form id="bill-payment-form" onSubmit={receivePayment} className="space-y-4">
          <Notice tone={(folio.balance || 0) > 0 ? "warning" : "success"}>
            Amount remaining: <strong>{formatCurrency(folio.balance || 0)}</strong>
          </Notice>
          <Field label="Amount to receive (₦)" required>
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
          <Field label="Reference">
            <input
              className={inputClass}
              value={paymentForm.reference}
              onChange={(event) =>
                setPaymentForm({ ...paymentForm, reference: event.target.value })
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

      {/* Void charge */}
      <ConfirmDialog
        open={Boolean(voidTarget)}
        title="Void this charge?"
        message={`The charge “${voidTarget?.description || ""}” will be removed from the bill. It stays in the records as voided.`}
        confirmLabel="Void charge"
        tone="danger"
        busy={busy}
        onConfirm={voidItem}
        onCancel={() => setVoidTarget(null)}
      >
        <div className="mt-3">
          <Field label="Reason" required>
            <input
              className={inputClass}
              value={voidReason}
              onChange={(event) => setVoidReason(event.target.value)}
              placeholder="For example: charged twice"
            />
          </Field>
        </div>
      </ConfirmDialog>
    </div>
  );
}
