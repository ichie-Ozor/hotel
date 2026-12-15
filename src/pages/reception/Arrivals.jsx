import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  httpPost,
  errorMessage,
} from "../../services/reception/http";
import { stayService } from "../../services/reception/stayService";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  StatusBadge,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

export default function Arrivals() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [page, setPage] = useState(1);
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await stayService.getArrivals({ page, limit: 10, date });
      setData(res.data.data);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load arrivals"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, date]);

  const checkIn = async (reservation) => {
    setBusyId(reservation._id);
    try {
      await httpPost(`/reception/reservations/${reservation._id}/check-in`, {});
      toast.success("Guest checked in");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Today's arrivals"
        description="Bookings due to arrive. Press Check in when the guest reaches the desk."
        actions={
          <input
            type="date"
            value={date}
            onChange={(event) => {
              setPage(1);
              setDate(event.target.value);
            }}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        }
      />

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Guest</th>
                <th className={thClass}>Reservation</th>
                <th className={thClass}>Room</th>
                <th className={thClass}>Check-in</th>
                <th className={thClass}>Nights</th>
                <th className={thClass}>Rate</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={8} message="Loading arrivals…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={8} message="No arrivals for this date." />
              ) : (
                data.records.map((reservation) => (
                  <tr key={reservation._id} className="hover:bg-slate-50">
                    <td className={tdClass}>
                      <div className="font-medium text-slate-800">
                        {reservation.guest?.firstName} {reservation.guest?.lastName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {reservation.guest?.phone || "No phone"}
                      </div>
                    </td>
                    <td className={tdClass}>{reservation.reservationNumber}</td>
                    <td className={tdClass}>
                      {reservation.room
                        ? `Room ${reservation.room.roomNumber}`
                        : "Unassigned"}
                      <div className="text-xs text-slate-500">
                        {reservation.roomTypeId?.name || ""}
                      </div>
                    </td>
                    <td className={tdClass}>{shortDate(reservation.checkInDate)}</td>
                    <td className={tdClass}>{reservation.numberOfNights}</td>
                    <td className={tdClass}>{formatCurrency(reservation.rate)}</td>
                    <td className={tdClass}>
                      <StatusBadge status={reservation.status} />
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          className={buttonSecondary}
                          to={`/reception/reservations/${reservation._id}`}
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          className={buttonPrimary}
                          disabled={busyId === reservation._id || !reservation.room}
                          onClick={() => checkIn(reservation)}
                          title={
                            reservation.room
                              ? "Check the guest in"
                              : "Assign a room first"
                          }
                        >
                          {busyId === reservation._id ? "Checking in…" : "Check in"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </Panel>
    </div>
  );
}
