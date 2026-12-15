import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { stayService } from "../../services/reception/stayService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  SearchInput,
  EmptyRow,
  EmptyState,
  thClass,
  tdClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

export default function FolioList() {
  const [stays, setStays] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await stayService.getActiveStays();
      setStays(res.data.data || []);
    } catch (error) {
      toast.error(errorMessage(error, "Could not load guest bills"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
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

  return (
    <div>
      <PageHeader
        title="Guest bills"
        description="Charges and money received for every guest who is still in the hotel."
      />

      <Panel>
        <div className="p-4 border-b border-slate-100">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by guest name, phone number or room number..."
          />
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading guest bills…</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={search ? "No bill matches this search" : "No open guest bills"}
            message={
              search
                ? "Check the spelling or the room number."
                : "A bill opens automatically when a guest checks in."
            }
            action={
              <Link className={buttonPrimary} to="/reception/check-in">
                Check in a guest
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thClass}>Guest</th>
                  <th className={thClass}>Room</th>
                  <th className={thClass}>Check-in</th>
                  <th className={thClass}>Expected checkout</th>
                  <th className={thClass}>Total charges</th>
                  <th className={thClass}>Amount remaining</th>
                  <th className={thClass}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((stay) => (
                  <tr key={stay._id} className="hover:bg-slate-50">
                    <td className={`${tdClass} font-semibold text-slate-900`}>
                      {stay.guest?.firstName} {stay.guest?.lastName}
                      <div className="text-xs font-normal text-slate-500">
                        {stay.guest?.phone || "No phone"}
                      </div>
                    </td>
                    <td className={tdClass}>{stay.room?.roomNumber || "—"}</td>
                    <td className={tdClass}>{shortDate(stay.checkInDate)}</td>
                    <td className={tdClass}>
                      {shortDate(stay.expectedCheckOutDate)}
                    </td>
                    <td className={tdClass}>
                      {formatCurrency(stay.folio?.totalCharges || 0)}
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
                      <div className="flex flex-wrap gap-2">
                        <Link
                          className={buttonPrimary}
                          to={`/reception/folios/${stay._id}`}
                        >
                          Open guest bill
                        </Link>
                        <Link
                          className={buttonSecondary}
                          to={`/reception/check-out?stayId=${stay._id}`}
                        >
                          Check out
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
