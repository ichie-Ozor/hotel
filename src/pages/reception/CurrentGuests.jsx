import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { stayService } from "../../services/reception/stayService";
import { roomService } from "../../services/reception/roomService";
import { paymentService } from "../../services/reception/paymentService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency, parseKobo } from "../../utils/formatCurrency";
import { useAuth } from "../../context/AuthContext";
import {
  PageHeader,
  Panel,
  SearchInput,
  StatusBadge,
  Modal,
  Field,
  Notice,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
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

export default function CurrentGuests() {
  const { hasPermission } = useAuth();
  const [stays, setStays] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [managed, setManaged] = useState(null);

  const [paymentStay, setPaymentStay] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "CASH",
    reference: "",
    notes: "",
  });

  const [transferStay, setTransferStay] = useState(null);
  const [targetRoom, setTargetRoom] = useState("");
  const [transferReason, setTransferReason] = useState("");

  const [extendStay, setExtendStay] = useState(null);
  const [newCheckOut, setNewCheckOut] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const staysRes = await stayService.getCurrentGuests();
      setStays(staysRes.data.data || []);
    } catch (error) {
      toast.error(errorMessage(error, "Could not load current guests"));
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableRooms = async () => {
    try {
      const res = await roomService.getRooms();
      setRooms(
        (res.data.data || []).filter((room) => room.status === "AVAILABLE"),
      );
    } catch {
      setRooms([]);
    }
  };

  useEffect(() => {
    load();
    loadAvailableRooms();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return stays;
    return stays.filter((stay) =>
      [
        stay.guest?.firstName,
        stay.guest?.lastName,
        stay.guest?.phone,
        stay.room?.roomNumber,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [stays, search]);

  const openPayment = (stay) => {
    setManaged(null);
    setPaymentStay(stay);
    setPaymentForm({ amount: "", method: "CASH", reference: "", notes: "" });
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0)
      return toast.error("Enter the amount the guest is paying");
    const folioId = paymentStay.folio?._id || paymentStay.folio;
    if (!folioId) return toast.error("This guest has no open bill");
    setBusy(true);
    try {
      await paymentService.payFolio(folioId, {
        folioId,
        amount: parseKobo(paymentForm.amount),
        paymentMethod: paymentForm.method,
        reference: paymentForm.reference,
        notes: paymentForm.notes,
      });
      toast.success("Money received and saved");
      setPaymentStay(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "The payment could not be saved"));
    } finally {
      setBusy(false);
    }
  };

  const submitTransfer = async () => {
    if (!targetRoom) return toast.error("Choose the new room");
    setBusy(true);
    try {
      await stayService.transferRoom(transferStay._id, {
        newRoomId: targetRoom,
        reason: transferReason,
      });
      toast.success("Guest moved to the new room");
      setTransferStay(null);
      setTargetRoom("");
      setTransferReason("");
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "The guest could not be moved"));
    } finally {
      setBusy(false);
    }
  };

  const submitExtension = async () => {
    if (!newCheckOut) return toast.error("Choose the new departure date");
    setBusy(true);
    try {
      const res = await stayService.extendStay(extendStay._id, {
        newCheckOutDate: newCheckOut,
      });
      toast.success(
        `Stay extended by ${res.data.data.extraNights} night(s) · ${formatCurrency(
          res.data.data.extraCharge,
        )} added to the bill`,
      );
      setExtendStay(null);
      setNewCheckOut("");
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "The stay could not be extended"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Current guests"
        description="Everyone staying in the hotel right now."
      />

      <Panel>
        <div className="p-4 border-b border-slate-100">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by guest name, phone number or room number..."
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className={thClass}>Guest name</th>
                <th className={thClass}>Room</th>
                <th className={thClass}>Check-in</th>
                <th className={thClass}>Expected checkout</th>
                <th className={thClass}>Amount remaining</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={7} message="Loading current guests…" />
              ) : filtered.length === 0 ? (
                <EmptyRow
                  colSpan={7}
                  message={
                    search
                      ? "No guest matches this search."
                      : "No guests are checked in right now."
                  }
                />
              ) : (
                filtered.map((stay) => (
                  <tr key={stay._id} className="hover:bg-slate-50">
                    <td className={`${tdClass} font-semibold text-slate-900`}>
                      {stay.guest?.firstName} {stay.guest?.lastName}
                      <div className="text-xs font-normal text-slate-500">
                        {stay.guest?.phone || "No phone"}
                      </div>
                    </td>
                    <td className={tdClass}>
                      <Link
                        to={`/reception/rooms/${stay.room?._id}`}
                        className="font-medium text-primary-700 hover:underline"
                      >
                        Room {stay.room?.roomNumber || "—"}
                      </Link>
                    </td>
                    <td className={tdClass}>{shortDate(stay.checkInDate)}</td>
                    <td className={tdClass}>
                      {shortDate(stay.expectedCheckOutDate)}
                    </td>
                    <td className={tdClass}>
                      <span
                        className={`font-semibold ${
                          (stay.balance || 0) > 0
                            ? "text-rose-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {formatCurrency(stay.balance || 0)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <StatusBadge status="ACTIVE" />
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={buttonPrimary}
                          onClick={() => setManaged(stay)}
                        >
                          Manage Stay
                        </button>
                        {hasPermission("reception.checkout") && (
                          <Link
                            className={buttonSecondary}
                            to={`/reception/check-out?stayId=${stay._id}`}
                          >
                            Check out
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Manage stay panel */}
      <Modal
        open={Boolean(managed)}
        title={
          managed
            ? `${managed.guest?.firstName} ${managed.guest?.lastName} · Room ${
                managed.room?.roomNumber || "—"
              }`
            : "Manage stay"
        }
        onClose={() => setManaged(null)}
        footer={
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setManaged(null)}
          >
            Close
          </button>
        }
      >
        {managed && (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm space-y-1">
              <p className="text-slate-600">
                Checked in {shortDate(managed.checkInDate)} · leaves{" "}
                {shortDate(managed.expectedCheckOutDate)}
              </p>
              <p className="text-slate-600">
                Rate {formatCurrency(managed.roomRate || 0)} per night
              </p>
              <p className="font-semibold text-slate-900">
                Amount remaining {formatCurrency(managed.balance || 0)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Link
                className={buttonSecondary}
                to={`/reception/guests/${managed.guest?._id}`}
              >
                View guest details
              </Link>
              <Link
                className={buttonSecondary}
                to={`/reception/folios/${managed._id}`}
              >
                View guest bill
              </Link>
              {hasPermission("reception.payment.create") && (
                <button
                  type="button"
                  className={buttonPrimary}
                  onClick={() => openPayment(managed)}
                >
                  Receive payment
                </button>
              )}
              {hasPermission("reception.transfer") && (
                <button
                  type="button"
                  className={buttonSecondary}
                  onClick={() => {
                    setTransferStay(managed);
                    setTargetRoom("");
                    setTransferReason("");
                    setManaged(null);
                  }}
                >
                  Transfer room
                </button>
              )}
              {hasPermission("reception.extend") && (
                <button
                  type="button"
                  className={buttonSecondary}
                  onClick={() => {
                    setExtendStay(managed);
                    setNewCheckOut("");
                    setManaged(null);
                  }}
                >
                  Extend stay
                </button>
              )}
              {hasPermission("reception.checkout") && (
                <Link
                  className={buttonSecondary}
                  to={`/reception/check-out?stayId=${managed._id}`}
                >
                  Check out
                </Link>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Receive payment */}
      <Modal
        open={Boolean(paymentStay)}
        title="Receive payment"
        onClose={() => setPaymentStay(null)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setPaymentStay(null)}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="current-guest-payment"
              className={buttonPrimary}
              disabled={busy}
            >
              {busy ? "Saving…" : "Save payment"}
            </button>
          </>
        }
      >
        <form id="current-guest-payment" onSubmit={submitPayment} className="space-y-4">
          <Field label="Guest">
            <input
              className={inputClass}
              readOnly
              value={`${paymentStay?.guest?.firstName || ""} ${
                paymentStay?.guest?.lastName || ""
              }`}
            />
          </Field>
          <Field
            label="Amount to receive (₦)"
            required
            hint={`Amount remaining: ${formatCurrency(paymentStay?.balance || 0)}`}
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
          <Field label="Reference" hint="POS slip number or transfer reference.">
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

      {/* Transfer room */}
      <Modal
        open={Boolean(transferStay)}
        title="Transfer room"
        onClose={() => setTransferStay(null)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setTransferStay(null)}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className={buttonPrimary}
              disabled={busy || !targetRoom}
              onClick={submitTransfer}
            >
              {busy ? "Moving…" : "Transfer Guest"}
            </button>
          </>
        }
      >
        {transferStay && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              {transferStay.guest?.firstName} {transferStay.guest?.lastName} is
              in room {transferStay.room?.roomNumber}. The old room goes to
              housekeeping.
            </p>
            <Field label="New room" required>
              <select
                className={inputClass}
                value={targetRoom}
                onChange={(event) => setTargetRoom(event.target.value)}
              >
                <option value="">Choose a free room…</option>
                {rooms
                  .filter(
                    (room) =>
                      String(room._id) !== String(transferStay.room?._id),
                  )
                  .map((room) => (
                    <option key={room._id} value={room._id}>
                      Room {room.roomNumber} · floor {room.floor}
                    </option>
                  ))}
              </select>
            </Field>
            {rooms.length === 0 && (
              <Notice tone="warning">
                No other room is free right now. Mark a room available after
                housekeeping, then try again.
              </Notice>
            )}
            <Field label="Reason">
              <input
                className={inputClass}
                value={transferReason}
                onChange={(event) => setTransferReason(event.target.value)}
                placeholder="For example: air-conditioning fault"
              />
            </Field>
          </div>
        )}
      </Modal>

      {/* Extend stay */}
      <Modal
        open={Boolean(extendStay)}
        title="Extend stay"
        onClose={() => setExtendStay(null)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setExtendStay(null)}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className={buttonPrimary}
              disabled={busy || !newCheckOut}
              onClick={submitExtension}
            >
              {busy ? "Extending…" : "Extend Stay"}
            </button>
          </>
        }
      >
        {extendStay && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              Current departure:{" "}
              <strong>{shortDate(extendStay.expectedCheckOutDate)}</strong> ·
              rate {formatCurrency(extendStay.roomRate || 0)} per night.
            </p>
            <Field label="New departure date" required>
              <input
                type="date"
                className={inputClass}
                value={newCheckOut}
                onChange={(event) => setNewCheckOut(event.target.value)}
              />
            </Field>
            <p className="text-sm text-slate-500">
              Extra nights are added to the guest bill automatically.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
