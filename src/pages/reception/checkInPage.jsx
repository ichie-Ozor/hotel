import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useReactToPrint } from "react-to-print";
import { stayService } from "../../services/reception/stayService";
import { guestService } from "../../services/reception/guestService";
import { reservationService } from "../../services/reception/reservationService";
import { paymentService } from "../../services/reception/paymentService";
import { roomTypeService } from "../../services/adminService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency, parseKobo } from "../../utils/formatCurrency";
import { useAuth } from "../../context/AuthContext";
import GuestPicker from "./components/GuestPicker";
import {
  PageHeader,
  Panel,
  SectionTitle,
  StatusBadge,
  statusLabel,
  SearchInput,
  Field,
  Notice,
  EmptyState,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

const today = () => new Date().toISOString().slice(0, 10);
const tomorrow = () =>
  new Date(Date.now() + 86400000).toISOString().slice(0, 10);

const nightsBetween = (arrival, departure) => {
  if (!arrival || !departure) return 0;
  const diff = new Date(departure) - new Date(arrival);
  return diff > 0 ? Math.ceil(diff / 86400000) : 0;
};

export default function CheckInPage() {
  const { hasPermission } = useAuth();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(
    searchParams.get("mode") === "walkin" ? "walkin" : "reserved",
  );

  const [reservations, setReservations] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const [walkStep, setWalkStep] = useState(0);
  const [guest, setGuest] = useState(null);
  const [walk, setWalk] = useState({
    expectedCheckOutDate: tomorrow(),
    numberOfAdults: 1,
    numberOfChildren: 0,
  });
  const [roomTypes, setRoomTypes] = useState([]);
  const [roomType, setRoomType] = useState(null);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [roomLoading, setRoomLoading] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [rate, setRate] = useState("");
  const [deposit, setDeposit] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const printRef = useRef();

  const canCheckIn = hasPermission("reception.checkin");

  const loadReservations = async () => {
    setLoading(true);
    try {
      const res = await stayService.getTodaysArrivals();
      setReservations(res.data.data || []);
    } catch (err) {
      setError(errorMessage(err, "Could not load today's arrivals"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
    roomTypeService
      .getRoomTypes()
      .then((res) => setRoomTypes(res.data.data || []))
      .catch(() => setRoomTypes([]));
  }, []);

  useEffect(() => {
    const reservationId = searchParams.get("reservation");
    if (!reservationId) return;
    reservationService
      .getReservation(reservationId)
      .then((res) => {
        setSelected(res.data.data);
        setMode("reserved");
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A new guest saved with "Save & Check In" opens here ready for a room.
  useEffect(() => {
    const guestId = searchParams.get("guestId");
    if (!guestId) return;
    setMode("walkin");
    guestService
      .getGuest(guestId)
      .then((res) => {
        const found = res.data.data;
        if (!found) return;
        setGuest(found);
        setWalkStep(1);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const term = search.trim();
    if (!term) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await reservationService.getReservations({ q: term });
        const found = (res.data.data || []).filter((item) =>
          ["CONFIRMED", "PENDING"].includes(item.status),
        );
        if (!active) return;
        setReservations((current) => {
          const map = new Map(current.map((item) => [item._id, item]));
          found.forEach((item) => map.set(item._id, item));
          return Array.from(map.values());
        });
      } catch {
        /* the today list still works */
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const reservationList = useMemo(() => {
    const term = search.trim().toLowerCase();
    const open = reservations.filter((item) =>
      ["CONFIRMED", "PENDING"].includes(item.status),
    );
    if (!term) return open;
    return open.filter((item) =>
      [
        item.reservationNumber,
        item.guest?.firstName,
        item.guest?.lastName,
        item.guest?.phone,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [reservations, search]);

  const checkInReservation = async () => {
    if (!selected?.room?._id && !selected?.room) {
      setError(
        "This booking has no room yet. Open the reservation and choose a room first.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await stayService.checkIn({
        reservationId: selected._id,
        roomId: selected.room?._id || selected.room,
        checkInDate: new Date().toISOString(),
        expectedCheckOutDate: selected.checkOutDate,
      });
      const data = res.data.data || {};
      setDone({
        stay: data.stay,
        folio: data.folio,
        room: data.room,
        guest: selected.guest,
      });
      toast.success("Guest checked in successfully");
      setSelected(null);
      loadReservations();
    } catch (err) {
      setError(errorMessage(err, "The guest could not be checked in"));
    } finally {
      setBusy(false);
    }
  };

  const chooseRoomType = async (type) => {
    setRoomType(type);
    setSelectedRoom(null);
    setRate((type.baseRate / 100).toString());
    setRoomLoading(true);
    try {
      const res = await reservationService.getAvailableRooms({
        roomTypeId: type._id,
        checkIn: today(),
        checkOut: walk.expectedCheckOutDate,
      });
      // Check-in only accepts rooms that are AVAILABLE or RESERVED.
      setAvailableRooms(
        (res.data.data || []).filter((room) =>
          ["AVAILABLE", "RESERVED"].includes(room.status),
        ),
      );
    } catch (err) {
      setAvailableRooms([]);
      setError(errorMessage(err, "Could not check room availability"));
    } finally {
      setRoomLoading(false);
    }
  };

  const completeWalkIn = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await stayService.checkIn({
        guestId: guest._id,
        roomId: selectedRoom._id,
        checkInDate: new Date().toISOString(),
        expectedCheckOutDate: walk.expectedCheckOutDate,
        roomRate: Math.round(Number(rate) * 100),
        numberOfAdults: Number(walk.numberOfAdults) || 1,
        numberOfChildren: Number(walk.numberOfChildren) || 0,
      });
      const data = res.data.data || {};
      let folio = data.folio;

      if (Number(deposit) > 0 && folio?._id) {
        try {
          await paymentService.payFolio(folio._id, {
            folioId: folio._id,
            amount: parseKobo(deposit),
            paymentMethod: "CASH",
          });
          const refreshed = await stayService.getFolio(data.stay._id);
          folio = refreshed.data.data || folio;
        } catch (paymentError) {
          toast.error(
            errorMessage(
              paymentError,
              "The guest is checked in, but the deposit was not saved",
            ),
          );
        }
      }

      setDone({
        stay: data.stay,
        folio,
        room: data.room,
        guest,
      });
      toast.success("Guest checked in successfully");
    } catch (err) {
      setError(errorMessage(err, "The guest could not be checked in"));
    } finally {
      setBusy(false);
    }
  };

  const resetWalkIn = () => {
    setGuest(null);
    setRoomType(null);
    setSelectedRoom(null);
    setAvailableRooms([]);
    setRate("");
    setDeposit("");
    setWalk({
      expectedCheckOutDate: tomorrow(),
      numberOfAdults: 1,
      numberOfChildren: 0,
    });
    setWalkStep(0);
  };

  const printCheckIn = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `CheckIn_${done?.guest?.lastName || "Guest"}`,
  });

  if (done) {
    return (
      <div>
        <PageHeader
          title="Guest checked in successfully"
          description="The room is now occupied and the guest bill is open."
        />
        <Panel className="max-w-3xl">
          <div className="p-5 space-y-4">
            <Notice tone="success">
              {done.guest?.firstName} {done.guest?.lastName} is in room{" "}
              {done.room?.roomNumber || "—"}.
            </Notice>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-slate-500">Arrival</p>
                <p className="font-semibold text-slate-900">
                  {shortDate(done.stay?.checkInDate)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-slate-500">Expected departure</p>
                <p className="font-semibold text-slate-900">
                  {shortDate(done.stay?.expectedCheckOutDate)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-slate-500">Amount remaining</p>
                <p className="font-semibold text-slate-900">
                  {formatCurrency(done.folio?.balance || 0)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {done.guest?._id && (
                <Link
                  className={buttonSecondary}
                  to={`/reception/guests/${done.guest._id}`}
                >
                  View guest profile
                </Link>
              )}
              {done.stay?._id && (
                <Link
                  className={buttonSecondary}
                  to={`/reception/folios/${done.stay._id}`}
                >
                  View guest bill
                </Link>
              )}
              <button
                type="button"
                className={buttonPrimary}
                onClick={printCheckIn}
              >
                Print check-in details
              </button>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => {
                  setDone(null);
                  resetWalkIn();
                  setMode("reserved");
                }}
              >
                Check in another guest
              </button>
              <Link className={buttonSecondary} to="/reception/dashboard">
                Return to dashboard
              </Link>
            </div>
          </div>
        </Panel>

        <div className="hidden">
          <div ref={printRef} className="p-8 text-slate-900">
            <h1 className="text-2xl font-bold">Check-in details</h1>
            <table className="mt-4 text-sm">
              <tbody>
                <tr><td className="pr-6 py-1">Guest</td><td>{done.guest?.firstName} {done.guest?.lastName}</td></tr>
                <tr><td className="pr-6 py-1">Phone</td><td>{done.guest?.phone || "—"}</td></tr>
                <tr><td className="pr-6 py-1">Room</td><td>{done.room?.roomNumber || "—"}</td></tr>
                <tr><td className="pr-6 py-1">Arrival</td><td>{shortDate(done.stay?.checkInDate)}</td></tr>
                <tr><td className="pr-6 py-1">Departure</td><td>{shortDate(done.stay?.expectedCheckOutDate)}</td></tr>
                <tr><td className="pr-6 py-1">Rate</td><td>{formatCurrency(done.stay?.roomRate || 0)}</td></tr>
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
        title="Check in a guest"
        description="Choose a booking, or check in a guest who arrived without a booking."
      />

      <div className="flex flex-wrap gap-2 mb-5">
        <button
          type="button"
          onClick={() => setMode("reserved")}
          className={mode === "reserved" ? buttonPrimary : buttonSecondary}
        >
          Check In Reserved Guest
        </button>
        <button
          type="button"
          onClick={() => setMode("walkin")}
          className={mode === "walkin" ? buttonPrimary : buttonSecondary}
        >
          Check In Walk-in Guest
        </button>
      </div>

      {!canCheckIn && (
        <div className="mb-4">
          <Notice tone="warning">
            You can look at this page, but your account cannot check guests in.
            Ask a manager for the check-in permission.
          </Notice>
        </div>
      )}

      {error && (
        <div className="mb-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      {mode === "reserved" ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <Panel className="lg:col-span-2">
            <SectionTitle>Bookings for today</SectionTitle>
            <div className="p-3 border-b border-slate-100">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search reservation number, guest name or phone..."
              />
            </div>
            {loading ? (
              <p className="p-4 text-sm text-slate-500">Loading bookings…</p>
            ) : reservationList.length === 0 ? (
              <EmptyState
                title="No booking matches"
                message="Check the number, or use the walk-in option for a guest without a booking."
              />
            ) : (
              <ul className="divide-y divide-slate-100 max-h-[28rem] overflow-y-auto">
                {reservationList.map((reservation) => (
                  <li key={reservation._id}>
                    <button
                      type="button"
                      onClick={() => setSelected(reservation)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 ${
                        selected?._id === reservation._id ? "bg-primary-50" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {reservation.guest?.firstName}{" "}
                          {reservation.guest?.lastName}
                        </span>
                        <StatusBadge status={reservation.status} />
                      </div>
                      <p className="text-sm text-slate-600">
                        {reservation.reservationNumber} · Room{" "}
                        {reservation.room?.roomNumber || "not chosen"}
                      </p>
                      <p className="text-sm text-slate-600">
                        Arrives {shortDate(reservation.checkInDate)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel className="lg:col-span-3">
            <SectionTitle>Booking summary</SectionTitle>
            {!selected ? (
              <EmptyState
                title="Choose a booking"
                message="Press a guest on the left to see the booking."
              />
            ) : (
              <div className="p-4 space-y-4">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {selected.guest?.firstName} {selected.guest?.lastName}
                  </p>
                  <p className="text-sm text-slate-600">
                    {selected.guest?.phone || "No phone"} · booking{" "}
                    {selected.reservationNumber}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-500">Room</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">
                        {selected.room?.roomNumber
                          ? `Room ${selected.room.roomNumber}`
                          : "No room chosen"}
                      </p>
                      {selected.room?.status && (
                        <StatusBadge status={selected.room.status} />
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-500">Guests</p>
                    <p className="font-semibold text-slate-900">
                      {selected.numberOfAdults} adult(s)
                      {selected.numberOfChildren
                        ? `, ${selected.numberOfChildren} child(ren)`
                        : ""}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-500">Arrival</p>
                    <p className="font-semibold text-slate-900">
                      {shortDate(selected.checkInDate)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-500">Departure</p>
                    <p className="font-semibold text-slate-900">
                      {shortDate(selected.checkOutDate)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-500">Deposit paid</p>
                    <p className="font-semibold text-slate-900">
                      {formatCurrency(selected.deposit || 0)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-500">Amount remaining</p>
                    <p className="font-semibold text-rose-700">
                      {formatCurrency(
                        Math.max(
                          0,
                          (selected.rate || 0) *
                            (selected.numberOfNights || 0) -
                            (selected.discount || 0) -
                            (selected.deposit || 0),
                        ),
                      )}
                    </p>
                  </div>
                </div>

                {!selected.room && (
                  <Notice tone="warning">
                    This booking has no room.{" "}
                    <Link
                      className="font-semibold underline"
                      to={`/reception/reservations/${selected._id}`}
                    >
                      Open the reservation
                    </Link>{" "}
                    to choose one.
                  </Notice>
                )}

                {selected.room &&
                  !["AVAILABLE", "RESERVED"].includes(selected.room.status) && (
                    <Notice tone="warning">
                      This room is not ready for check-in. Its status is{" "}
                      {statusLabel(selected.room.status)}. Choose another room in
                      the reservation first.
                    </Notice>
                  )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonPrimary}
                    onClick={checkInReservation}
                    disabled={
                      busy ||
                      !selected.room ||
                      !["AVAILABLE", "RESERVED"].includes(
                        selected.room.status,
                      ) ||
                      !canCheckIn
                    }
                  >
                    {busy ? "Checking in…" : "Complete Check-In"}
                  </button>
                  <Link
                    className={buttonSecondary}
                    to={`/reception/reservations/${selected._id}`}
                  >
                    Open reservation
                  </Link>
                </div>
              </div>
            )}
          </Panel>
        </div>
      ) : (
        <Panel>
          <SectionTitle>Walk-in guest · step {walkStep + 1} of 4</SectionTitle>
          <div className="p-5 space-y-4">
            {walkStep === 0 && (
              <GuestPicker
                guest={guest}
                onSelect={(picked, options) => {
                  setGuest(picked);
                  // "Save & Check In" skips the guest step.
                  if (options?.checkIn) setWalkStep(1);
                }}
                canRegister={hasPermission("reception.guest.update")}
                canCheckIn={canCheckIn}
              />
            )}

            {walkStep === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl">
                  <Field label="Arrival date">
                    <input className={inputClass} value={today()} readOnly />
                  </Field>
                  <Field label="Expected departure" required>
                    <input
                      type="date"
                      className={inputClass}
                      min={today()}
                      value={walk.expectedCheckOutDate}
                      onChange={(event) =>
                        setWalk({
                          ...walk,
                          expectedCheckOutDate: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Adults" required>
                    <input
                      type="number"
                      min="1"
                      className={inputClass}
                      value={walk.numberOfAdults}
                      onChange={(event) =>
                        setWalk({ ...walk, numberOfAdults: event.target.value })
                      }
                    />
                  </Field>
                </div>

                <Notice tone="info">
                  {nightsBetween(today(), walk.expectedCheckOutDate)} night(s)
                </Notice>

                <div>
                  <p className="font-semibold text-slate-900 mb-2">Room type</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {roomTypes.map((type) => (
                      <button
                        type="button"
                        key={type._id}
                        onClick={() => chooseRoomType(type)}
                        className={`text-left rounded-lg border-2 p-4 ${
                          roomType?._id === type._id
                            ? "border-primary-500 bg-primary-50"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <p className="font-semibold text-slate-900">
                          {type.name}
                        </p>
                        <p className="text-sm text-slate-600">
                          {formatCurrency(type.baseRate)} per night
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {roomType && (
                  <div>
                    <p className="font-semibold text-slate-900 mb-2">
                      Free {roomType.name} rooms
                    </p>
                    {roomLoading ? (
                      <p className="text-sm text-slate-500">Checking rooms…</p>
                    ) : availableRooms.length === 0 ? (
                      <Notice tone="warning">
                        No room of this type is free. Choose another type.
                      </Notice>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {availableRooms.map((room) => (
                          <button
                            type="button"
                            key={room._id}
                            onClick={() => {
                              setSelectedRoom(room);
                              setRate((roomType.baseRate / 100).toString());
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
                              Floor {room.floor}
                            </p>
                            <div className="mt-1">
                              <StatusBadge status={room.status} />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {walkStep === 2 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="space-y-4">
                  <Field label="Rate per night (₦)" required>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={rate}
                      onChange={(event) => setRate(event.target.value)}
                    />
                  </Field>
                  <Field
                    label="Deposit or payment received (₦)"
                    hint="Leave empty if the guest pays later."
                  >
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
                    <span className="font-medium">
                      {nightsBetween(today(), walk.expectedCheckOutDate)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Room total</span>
                    <span className="font-semibold">
                      {formatCurrency(
                        (Number(rate) || 0) *
                          100 *
                          nightsBetween(today(), walk.expectedCheckOutDate),
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2">
                    <span className="text-slate-600">Deposit</span>
                    <span className="font-medium">
                      {formatCurrency(parseKobo(deposit || 0))}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {walkStep === 3 && (
              <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 text-sm max-w-2xl">
                {[
                  ["Guest", `${guest?.firstName || ""} ${guest?.lastName || ""}`],
                  ["Phone", guest?.phone || "—"],
                  ["Room", selectedRoom ? `Room ${selectedRoom.roomNumber}` : "—"],
                  ["Arrival", shortDate(today())],
                  ["Departure", shortDate(walk.expectedCheckOutDate)],
                  ["Rate per night", formatCurrency(parseKobo(rate || 0))],
                  ["Deposit", formatCurrency(parseKobo(deposit || 0))],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between px-3 py-2">
                    <span className="text-slate-600">{label}</span>
                    <span className="font-medium text-slate-900">{value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-5 py-4 border-t border-slate-100 flex flex-wrap justify-between gap-2">
            <button
              type="button"
              className={buttonSecondary}
              onClick={() =>
                walkStep === 0 ? resetWalkIn() : setWalkStep((value) => value - 1)
              }
              disabled={busy}
            >
              {walkStep === 0 ? "Clear" : "Back"}
            </button>

            {walkStep < 3 ? (
              <button
                type="button"
                className={buttonPrimary}
                disabled={
                  busy ||
                  (walkStep === 0 && !guest) ||
                  (walkStep === 1 &&
                    (!selectedRoom ||
                      nightsBetween(today(), walk.expectedCheckOutDate) <= 0)) ||
                  (walkStep === 2 && !(Number(rate) > 0))
                }
                onClick={() => setWalkStep((value) => value + 1)}
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                className={buttonPrimary}
                onClick={completeWalkIn}
                disabled={busy || !canCheckIn}
              >
                {busy ? "Checking in…" : "Complete Check-In"}
              </button>
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}
