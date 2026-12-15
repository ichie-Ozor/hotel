import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useReactToPrint } from "react-to-print";
import { reservationService } from "../../services/reception/reservationService";
import { roomTypeService } from "../../services/adminService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency, parseKobo } from "../../utils/formatCurrency";
import { useAuth } from "../../context/AuthContext";
import GuestPicker from "./components/GuestPicker";
import {
  PageHeader,
  Panel,
  Field,
  Notice,
  EmptyState,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const STEPS = [
  "Select guest",
  "Select dates",
  "Select room",
  "Booking details",
  "Review and confirm",
];

const nightsBetween = (arrival, departure) => {
  if (!arrival || !departure) return 0;
  const diff = new Date(departure) - new Date(arrival);
  return diff > 0 ? Math.ceil(diff / 86400000) : 0;
};

const today = () => new Date().toISOString().slice(0, 10);

export default function NewReservation() {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [guest, setGuest] = useState(null);
  const [dates, setDates] = useState({
    checkInDate: today(),
    checkOutDate: "",
    numberOfAdults: 1,
    numberOfChildren: 0,
  });
  const [roomTypes, setRoomTypes] = useState([]);
  const [roomType, setRoomType] = useState(null);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [roomLoading, setRoomLoading] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [rate, setRate] = useState("");
  const [discount, setDiscount] = useState("");
  const [deposit, setDeposit] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const printRef = useRef();

  const canDiscount = hasPermission("reception.discount");
  const canChangeRate = hasPermission("reception.rate.change");

  const nights = nightsBetween(dates.checkInDate, dates.checkOutDate);
  const rateKobo = Math.round(Number(rate) * 100) || 0;
  const subtotal = nights * rateKobo;
  const discountKobo = Math.round(Number(discount) * 100) || 0;
  const total = Math.max(0, subtotal - discountKobo);
  const depositKobo = Math.round(Number(deposit) * 100) || 0;
  const balance = Math.max(0, total - depositKobo);

  useEffect(() => {
    roomTypeService
      .getRoomTypes()
      .then((res) => setRoomTypes(res.data.data || []))
      .catch(() => toast.error("Could not load room types"));
  }, []);

  const chooseRoomType = async (type) => {
    setRoomType(type);
    setSelectedRoom(null);
    setRate((type.baseRate / 100).toString());
    setRoomLoading(true);
    setError("");
    try {
      const res = await reservationService.getAvailableRooms({
        roomTypeId: type._id,
        checkIn: dates.checkInDate,
        checkOut: dates.checkOutDate,
      });
      setAvailableRooms(res.data.data || []);
    } catch (err) {
      setAvailableRooms([]);
      setError(errorMessage(err, "Could not check room availability"));
    } finally {
      setRoomLoading(false);
    }
  };

  const canContinue = useMemo(() => {
    if (step === 0) return Boolean(guest);
    if (step === 1) return nights > 0;
    if (step === 2) return Boolean(selectedRoom);
    if (step === 3) return rateKobo > 0;
    return true;
  }, [step, guest, nights, selectedRoom, rateKobo]);

  const goNext = async () => {
    if (step === 2 && roomType && availableRooms.length === 0) {
      await chooseRoomType(roomType);
    }
    if (canContinue) setStep((value) => Math.min(value + 1, STEPS.length - 1));
  };

  const submit = async (asPending) => {
    setBusy(true);
    setError("");
    try {
      const payload = {
        guest: guest._id,
        roomTypeId: roomType._id,
        checkInDate: dates.checkInDate,
        checkOutDate: dates.checkOutDate,
        numberOfAdults: Number(dates.numberOfAdults) || 1,
        numberOfChildren: Number(dates.numberOfChildren) || 0,
        rate: rateKobo,
        discount: discountKobo,
        deposit: depositKobo,
      };
      if (!asPending && selectedRoom) payload.room = selectedRoom._id;

      const res = await reservationService.createReservation(payload);
      toast.success(
        asPending ? "Booking saved as pending" : "Reservation confirmed",
      );
      setCreated(res.data.data);
    } catch (err) {
      setError(errorMessage(err, "The reservation could not be saved"));
    } finally {
      setBusy(false);
    }
  };

  const printConfirmation = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `Reservation_${created?.reservationNumber || ""}`,
  });

  const startAnother = () => {
    setCreated(null);
    setStep(0);
    setGuest(null);
    setRoomType(null);
    setSelectedRoom(null);
    setAvailableRooms([]);
    setDiscount("");
    setDeposit("");
    setRate("");
    setDates({
      checkInDate: today(),
      checkOutDate: "",
      numberOfAdults: 1,
      numberOfChildren: 0,
    });
  };

  if (created) {
    return (
      <div>
        <PageHeader
          title="Reservation created successfully"
          description="Give this summary to the guest."
        />
        <Panel className="max-w-3xl">
          <div className="p-5 space-y-4">
            <Notice tone="success">
              Booking {created.reservationNumber} is saved for{" "}
              {guest?.firstName} {guest?.lastName}.
            </Notice>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                ["Reservation number", created.reservationNumber],
                ["Guest", `${guest?.firstName || ""} ${guest?.lastName || ""}`],
                [
                  "Room",
                  created.room?.roomNumber
                    ? `Room ${created.room.roomNumber}`
                    : "No room yet (pending)",
                ],
                [
                  "Arrival",
                  new Date(created.checkInDate).toLocaleDateString("en-NG"),
                ],
                [
                  "Departure",
                  new Date(created.checkOutDate).toLocaleDateString("en-NG"),
                ],
                ["Total amount", formatCurrency(total)],
                ["Deposit paid", formatCurrency(depositKobo)],
                ["Amount remaining", formatCurrency(balance)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-slate-500">{label}</p>
                  <p className="font-semibold text-slate-900">{value}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonPrimary} onClick={printConfirmation}>
                Print confirmation
              </button>
              <Link
                className={buttonSecondary}
                to={`/reception/reservations/${created._id}`}
              >
                View reservation
              </Link>
              <button type="button" className={buttonSecondary} onClick={startAnother}>
                New reservation
              </button>
              <Link className={buttonSecondary} to="/reception/dashboard">
                Back to dashboard
              </Link>
            </div>
          </div>
        </Panel>

        <div className="hidden">
          <div ref={printRef} className="p-8 text-slate-900">
            <h1 className="text-2xl font-bold">Reservation confirmation</h1>
            <p className="mt-1">Booking {created.reservationNumber}</p>
            <table className="mt-6 text-sm">
              <tbody>
                <tr><td className="pr-6 py-1">Guest</td><td>{guest?.firstName} {guest?.lastName}</td></tr>
                <tr><td className="pr-6 py-1">Phone</td><td>{guest?.phone || "—"}</td></tr>
                <tr><td className="pr-6 py-1">Room</td><td>{created.room?.roomNumber ? `Room ${created.room.roomNumber}` : "Not assigned"}</td></tr>
                <tr><td className="pr-6 py-1">Arrival</td><td>{new Date(created.checkInDate).toLocaleDateString("en-NG")}</td></tr>
                <tr><td className="pr-6 py-1">Departure</td><td>{new Date(created.checkOutDate).toLocaleDateString("en-NG")}</td></tr>
                <tr><td className="pr-6 py-1">Total</td><td>{formatCurrency(total)}</td></tr>
                <tr><td className="pr-6 py-1">Deposit</td><td>{formatCurrency(depositKobo)}</td></tr>
                <tr><td className="pr-6 py-1">Remaining</td><td>{formatCurrency(balance)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="New reservation"
        description="Five short steps. You can go back at any time."
        actions={
          <Link to="/reception/reservations" className={buttonSecondary}>
            All reservations
          </Link>
        }
      />

      <ol className="flex flex-wrap gap-2 mb-5 text-xs font-semibold">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className={`px-3 py-1.5 rounded-full ${
              index === step
                ? "bg-primary-600 text-white"
                : index < step
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-500"
            }`}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      {error && (
        <div className="mb-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      <Panel>
        <div className="p-5">
          {step === 0 && (
            <GuestPicker
              guest={guest}
              onSelect={setGuest}
              canRegister={hasPermission("reception.guest.update")}
            />
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
              <Field label="Arrival date" required>
                <input
                  type="date"
                  className={inputClass}
                  min={today()}
                  value={dates.checkInDate}
                  onChange={(event) =>
                    setDates({ ...dates, checkInDate: event.target.value })
                  }
                />
              </Field>
              <Field label="Departure date" required>
                <input
                  type="date"
                  className={inputClass}
                  min={dates.checkInDate || today()}
                  value={dates.checkOutDate}
                  onChange={(event) =>
                    setDates({ ...dates, checkOutDate: event.target.value })
                  }
                />
              </Field>
              <Field label="Adults" required>
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={dates.numberOfAdults}
                  onChange={(event) =>
                    setDates({ ...dates, numberOfAdults: event.target.value })
                  }
                />
              </Field>
              <Field label="Children">
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={dates.numberOfChildren}
                  onChange={(event) =>
                    setDates({ ...dates, numberOfChildren: event.target.value })
                  }
                />
              </Field>
              <div className="sm:col-span-2">
                <Notice tone={nights > 0 ? "info" : "warning"}>
                  {nights > 0
                    ? `The guest will stay ${nights} night${nights === 1 ? "" : "s"}.`
                    : "Choose a departure date after the arrival date."}
                </Notice>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <p className="font-semibold text-slate-900 mb-2">
                  Choose a room type
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {roomTypes.map((type) => (
                    <button
                      type="button"
                      key={type._id}
                      onClick={() => chooseRoomType(type)}
                      className={`text-left rounded-lg border-2 p-4 transition ${
                        roomType?._id === type._id
                          ? "border-primary-500 bg-primary-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <p className="font-semibold text-slate-900">{type.name}</p>
                      <p className="text-sm text-slate-600">
                        {formatCurrency(type.baseRate)} per night
                      </p>
                    </button>
                  ))}
                  {roomTypes.length === 0 && (
                    <p className="text-sm text-slate-500">
                      No room types are set up yet. Ask an administrator.
                    </p>
                  )}
                </div>
              </div>

              {roomType && (
                <div>
                  <p className="font-semibold text-slate-900 mb-2">
                    Free {roomType.name} rooms for these dates
                  </p>
                  {roomLoading ? (
                    <p className="text-sm text-slate-500">Checking rooms…</p>
                  ) : availableRooms.length === 0 ? (
                    <Notice tone="warning">
                      No {roomType.name} room is free for these dates. Choose
                      another room type or change the dates.
                    </Notice>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {availableRooms.map((room) => (
                        <button
                          type="button"
                          key={room._id}
                          onClick={() => {
                            setSelectedRoom(room);
                            setRate(
                              (
                                (room.roomType?.baseRate || roomType.baseRate) / 100
                              ).toString(),
                            );
                          }}
                          className={`text-left rounded-lg border-2 p-3 ${
                            selectedRoom?._id === room._id
                              ? "border-primary-500 bg-primary-50"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <p className="font-bold text-slate-900">
                            Room {room.roomNumber}
                          </p>
                          <p className="text-xs text-slate-600">
                            Floor {room.floor} · {roomType.name}
                          </p>
                          <p className="text-xs font-semibold text-emerald-700">
                            Available
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-4">
                <Field
                  label="Rate per night (₦)"
                  required
                  hint={
                    canChangeRate
                      ? "You may change the rate."
                      : "Only a manager can lower the rate below the room type price."
                  }
                >
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputClass}
                    value={rate}
                    onChange={(event) => setRate(event.target.value)}
                  />
                </Field>

                {canDiscount && (
                  <Field
                    label="Discount (₦)"
                    hint="The hotel sets a maximum discount. An error will show if it is too high."
                  >
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={discount}
                      onChange={(event) => setDiscount(event.target.value)}
                    />
                  </Field>
                )}

                <Field label="Deposit received (₦)" hint="Optional.">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputClass}
                    value={deposit}
                    onChange={(event) => setDeposit(event.target.value)}
                  />
                </Field>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm space-y-2 h-fit">
                <div className="flex justify-between">
                  <span className="text-slate-600">Nights</span>
                  <span className="font-medium">{nights}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Rate per night</span>
                  <span className="font-medium">{formatCurrency(rateKobo)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Discount</span>
                  <span className="font-medium">−{formatCurrency(discountKobo)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="font-semibold text-slate-800">Total amount</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Deposit</span>
                  <span className="font-medium">{formatCurrency(depositKobo)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="font-semibold text-slate-800">
                    Amount remaining
                  </span>
                  <span className="font-bold text-rose-700">
                    {formatCurrency(balance)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 max-w-2xl">
              <p className="text-sm text-slate-600">
                Check the details below, then confirm the booking.
              </p>
              <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 text-sm">
                {[
                  [
                    "Guest",
                    `${guest?.firstName || ""} ${guest?.lastName || ""}${
                      guest?.phone ? ` · ${guest.phone}` : ""
                    }`,
                  ],
                  ["Room type", roomType?.name || "—"],
                  [
                    "Room",
                    selectedRoom
                      ? `Room ${selectedRoom.roomNumber} (floor ${selectedRoom.floor})`
                      : "No room chosen",
                  ],
                  [
                    "Arrival",
                    dates.checkInDate
                      ? new Date(dates.checkInDate).toLocaleDateString("en-NG")
                      : "—",
                  ],
                  [
                    "Departure",
                    dates.checkOutDate
                      ? new Date(dates.checkOutDate).toLocaleDateString("en-NG")
                      : "—",
                  ],
                  ["Nights", nights],
                  ["Guests", `${dates.numberOfAdults} adult(s), ${dates.numberOfChildren} child(ren)`],
                  ["Total amount", formatCurrency(total)],
                  ["Deposit paid", formatCurrency(depositKobo)],
                  ["Amount remaining", formatCurrency(balance)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 px-3 py-2">
                    <span className="text-slate-600">{label}</span>
                    <span className="font-medium text-slate-900 text-right">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-slate-100 flex flex-wrap justify-between gap-2">
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setStep((value) => value - 1)}
                disabled={busy}
              >
                Back
              </button>
            )}
            <Link to="/reception/reservations" className={buttonSecondary}>
              Cancel
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {step === STEPS.length - 1 ? (
              <>
                <button
                  type="button"
                  className={buttonSecondary}
                  onClick={() => submit(true)}
                  disabled={busy}
                >
                  Save as pending
                </button>
                <button
                  type="button"
                  className={buttonPrimary}
                  onClick={() => submit(false)}
                  disabled={busy || !selectedRoom}
                >
                  {busy ? "Saving…" : "Confirm Reservation"}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={buttonPrimary}
                onClick={goNext}
                disabled={!canContinue}
              >
                Continue
              </button>
            )}
          </div>
        </div>
      </Panel>

      {step === 2 && roomType && availableRooms.length === 0 && !roomLoading && (
        <div className="mt-4">
          <EmptyState
            title="No free rooms for this choice"
            message="Change the room type or the dates to see rooms."
          />
        </div>
      )}
    </div>
  );
}
