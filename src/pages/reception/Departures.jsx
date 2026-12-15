import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { stayService } from "../../services/reception/stayService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

export default function Departures() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [page, setPage] = useState(1);
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await stayService.getDepartures({
          page,
          limit: 10,
          overdue: overdueOnly ? "true" : undefined,
        });
        setData(res.data.data);
      } catch (error) {
        toast.error(errorMessage(error, "Failed to load departures"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, overdueOnly]);

  return (
    <div>
      <PageHeader
        title="Today's departures"
        description="Guests leaving today, with the amount each guest still owes."
        actions={
          <button
            type="button"
            className={overdueOnly ? buttonPrimary : buttonSecondary}
            onClick={() => {
              setPage(1);
              setOverdueOnly((value) => !value);
            }}
          >
            {overdueOnly ? "Showing overdue" : "Show overdue only"}
          </button>
        }
      />

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Guest</th>
                <th className={thClass}>Room</th>
                <th className={thClass}>Check-in</th>
                <th className={thClass}>Expected out</th>
                <th className={thClass}>Charges</th>
                <th className={thClass}>Balance</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={7} message="Loading departures…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={7} message="No departures for this selection." />
              ) : (
                data.records.map((stay) => (
                  <tr key={stay._id} className="hover:bg-slate-50">
                    <td className={tdClass}>
                      <div className="font-medium text-slate-800">
                        {stay.guest?.firstName} {stay.guest?.lastName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {stay.guest?.phone || "No phone"}
                      </div>
                    </td>
                    <td className={tdClass}>
                      {stay.room ? `Room ${stay.room.roomNumber}` : "—"}
                    </td>
                    <td className={tdClass}>{shortDate(stay.checkInDate)}</td>
                    <td className={tdClass}>
                      {shortDate(stay.expectedCheckOutDate)}
                    </td>
                    <td className={tdClass}>
                      {formatCurrency(stay.folio?.totalCharges || 0)}
                    </td>
                    <td className={tdClass}>
                      <span
                        className={
                          (stay.balance || 0) > 0
                            ? "font-semibold text-rose-600"
                            : "font-semibold text-emerald-600"
                        }
                      >
                        {formatCurrency(stay.balance || 0)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          className={buttonSecondary}
                          to={`/reception/folios/${stay._id}`}
                        >
                          Guest bill
                        </Link>
                        <Link
                          className={buttonPrimary}
                          to={`/reception/check-out?stayId=${stay._id}`}
                        >
                          Check out
                        </Link>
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
