import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { searchService } from "../services/reception/searchService";
import { HiOutlineSearch } from "react-icons/hi";

const emptyResults = { guests: [], reservations: [], rooms: [], stays: [] };

export default function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(emptyResults);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const ref = useRef();

  useEffect(() => {
    if (!query.trim()) {
      setResults(emptyResults);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchService.globalSearch(query.trim());
        setResults({ ...emptyResults, ...(res.data.data || {}) });
        setOpen(true);
      } catch {
        setResults(emptyResults);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const go = (path) => {
    navigate(path);
    setOpen(false);
    setQuery("");
  };

  const total =
    results.guests.length +
    results.reservations.length +
    results.rooms.length +
    results.stays.length;

  const Row = ({ label, primary, secondary, onClick }) => (
    <button
      onClick={onClick}
      className="w-full text-left p-3 hover:bg-slate-50 border-b border-slate-100 last:border-0"
    >
      <span className="text-[10px] uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <p className="font-medium text-sm text-slate-800">{primary}</p>
      <p className="text-xs text-slate-500">{secondary}</p>
    </button>
  );

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <div className="relative">
        <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Search guests, rooms, reservations..."
          className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none focus:bg-white"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => total > 0 && setOpen(true)}
        />
      </div>

      {open && (
        <div className="absolute top-full mt-2 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-96 overflow-y-auto z-50">
          {loading && (
            <p className="p-3 text-xs text-slate-500">Searching…</p>
          )}
          {!loading && total === 0 && (
            <p className="p-3 text-xs text-slate-500">No matches found</p>
          )}

          {results.guests.map((guest) => (
            <Row
              key={guest._id}
              label="Guest"
              primary={`${guest.firstName} ${guest.lastName}`}
              secondary={`${guest.phone || "No phone"} • ${
                guest.email || "No email"
              }`}
              onClick={() => go(`/reception/guests/${guest._id}`)}
            />
          ))}

          {results.reservations.map((reservation) => (
            <Row
              key={reservation._id}
              label="Reservation"
              primary={reservation.reservationNumber}
              secondary={`${reservation.guest?.firstName || ""} ${
                reservation.guest?.lastName || ""
              } • ${reservation.status}`}
              onClick={() => go(`/reception/reservations/${reservation._id}`)}
            />
          ))}

          {results.rooms.map((room) => (
            <Row
              key={room._id}
              label="Room"
              primary={`Room ${room.roomNumber}`}
              secondary={`Floor ${room.floor} • ${room.status}`}
              onClick={() => go(`/reception/rooms/${room._id}`)}
            />
          ))}

          {results.stays.map((stay) => (
            <Row
              key={stay._id}
              label="In-house guest"
              primary={`${stay.guest?.firstName || ""} ${
                stay.guest?.lastName || ""
              }`}
              secondary={`Room ${stay.room?.roomNumber || "—"}`}
              onClick={() => go("/reception/current-guests")}
            />
          ))}
        </div>
      )}
    </div>
  );
}
