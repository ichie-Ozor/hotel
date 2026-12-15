import { useEffect, useState } from "react";
import { guestService } from "../../../services/reception/guestService";
import { errorMessage } from "../../../services/reception/http";
import GuestFormModal from "./GuestFormModal";
import {
  SearchInput,
  StatusBadge,
  Notice,
  buttonSecondary,
  buttonPrimary,
} from "./ReceptionWidgets";
import { HiOutlineUserAdd } from "react-icons/hi";

/**
 * Search an existing guest or register a new one.
 * Calls onSelect(guest) as soon as a guest is chosen.
 */
export default function GuestPicker({
  guest,
  onSelect,
  canRegister = true,
  canCheckIn = false,
}) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (!term.trim()) {
      setResults([]);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const res = await guestService.searchGuests(term.trim());
        if (active) setResults(res.data.data || []);
      } catch (err) {
        if (active) setError(errorMessage(err, "Search failed"));
      } finally {
        if (active) setLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term]);

  if (guest) {
    return (
      <div className="rounded-lg border-2 border-emerald-200 bg-emerald-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          Guest chosen
        </p>
        <p className="text-lg font-bold text-slate-900">
          {guest.firstName} {guest.lastName}
        </p>
        <p className="text-sm text-slate-700">
          {guest.phone || "No phone"} · {guest.guestId || "No guest ID"}
          {guest.email ? ` · ${guest.email}` : ""}
        </p>
        <button
          type="button"
          className={`${buttonSecondary} mt-3`}
          onClick={() => onSelect(null)}
        >
          Choose another guest
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <SearchInput
        value={term}
        onChange={setTerm}
        placeholder="Search guest by name, phone number or ID..."
      />

      {canRegister && (
        <button
          type="button"
          className={buttonSecondary}
          onClick={() => setFormOpen(true)}
        >
          <HiOutlineUserAdd className="w-5 h-5" /> Register New Guest
        </button>
      )}

      {error && <Notice tone="danger">{error}</Notice>}

      {loading && <p className="text-sm text-slate-500">Searching…</p>}

      {!loading && term.trim() && results.length === 0 && (
        <p className="text-sm text-slate-600">
          No guest matches “{term}”. Register the guest if this is a new
          visitor.
        </p>
      )}

      {results.length > 0 && (
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden max-h-64 overflow-y-auto">
          {results.map((item) => (
            <li key={item._id}>
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="w-full text-left px-3 py-2.5 hover:bg-slate-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {item.firstName} {item.lastName}
                  </span>
                  {item.isVip && <StatusBadge status="ACTIVE" />}
                </div>
                <span className="text-sm text-slate-600">
                  {item.phone} · {item.guestId || "No guest ID"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!term.trim() && (
        <p className="text-sm text-slate-500">
          Type a name, phone number or guest ID to search.
        </p>
      )}

      <GuestFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        canCheckIn={canCheckIn}
        onCreated={(created, options) => {
          setFormOpen(false);
          onSelect(created, options);
        }}
      />
    </div>
  );
}
