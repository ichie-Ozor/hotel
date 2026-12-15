import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { guestService } from "../../services/reception/guestService";
import { errorMessage } from "../../services/reception/http";
import { useAuth } from "../../context/AuthContext";
import GuestFormModal from "./components/GuestFormModal";
import {
  PageHeader,
  Panel,
  SearchInput,
  StatusBadge,
  EmptyRow,
  EmptyState,
  thClass,
  tdClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";
import { HiOutlinePlus, HiOutlineUserAdd } from "react-icons/hi";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "Never";

export default function GuestList() {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();
  const [guests, setGuests] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const canCreate = hasPermission("reception.guest.update");
  const canCheckIn = hasPermission("reception.checkin");

  const load = async () => {
    setLoading(true);
    try {
      const res = await guestService.getGuests();
      setGuests(res.data.data || []);
    } catch (error) {
      toast.error(errorMessage(error, "Could not load guests"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return guests;
    return guests.filter((guest) =>
      [
        `${guest.firstName || ""} ${guest.lastName || ""}`,
        guest.phone,
        guest.email,
        guest.guestId,
        guest.idNumber,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [guests, search]);

  return (
    <div>
      <PageHeader
        title="Guests"
        description="Find a guest quickly, or register a new one."
        actions={
          canCreate ? (
            <button
              type="button"
              className={buttonPrimary}
              onClick={() => setFormOpen(true)}
            >
              <HiOutlinePlus className="w-5 h-5" /> Register New Guest
            </button>
          ) : null
        }
      />

      <Panel>
        <div className="p-4 border-b border-slate-100">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search guest by name, phone number or ID..."
          />
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading guests…</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={search ? "No guest matches this search" : "No guests yet"}
            message={
              search
                ? "Check the spelling, or try the phone number."
                : "Register the first guest to start a booking."
            }
            action={
              canCreate ? (
                <button
                  type="button"
                  className={buttonPrimary}
                  onClick={() => setFormOpen(true)}
                >
                  <HiOutlineUserAdd className="w-5 h-5" /> Register New Guest
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thClass}>Guest name</th>
                  <th className={thClass}>Phone number</th>
                  <th className={thClass}>Guest ID</th>
                  <th className={thClass}>Last visit</th>
                  <th className={thClass}>Current status</th>
                  <th className={thClass}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((guest) => (
                  <tr key={guest._id} className="hover:bg-slate-50">
                    <td className={`${tdClass} font-semibold text-slate-900`}>
                      {guest.firstName} {guest.lastName}
                      {guest.isVip && (
                        <span className="ml-2 text-xs font-bold text-amber-700">
                          VIP
                        </span>
                      )}
                    </td>
                    <td className={tdClass}>{guest.phone}</td>
                    <td className={tdClass}>{guest.guestId || "—"}</td>
                    <td className={tdClass}>{shortDate(guest.lastVisit)}</td>
                    <td className={tdClass}>
                      {guest.inHouse ? (
                        <StatusBadge status="ACTIVE" />
                      ) : (
                        <span className="text-slate-500">Not staying</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <Link
                        to={`/reception/guests/${guest._id}`}
                        className={buttonSecondary}
                      >
                        View guest
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <GuestFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        canCheckIn={canCheckIn}
        onCreated={(guest, options) => {
          setFormOpen(false);
          if (options?.checkIn) {
            // Go straight to the walk-in check-in steps for this guest.
            navigate(
              `/reception/check-in?mode=walkin&guestId=${guest._id}`,
            );
            return;
          }
          toast.success(`${guest.firstName} ${guest.lastName} is ready`);
          load();
        }}
      />
    </div>
  );
}
