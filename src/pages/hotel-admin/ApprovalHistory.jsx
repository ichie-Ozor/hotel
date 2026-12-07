import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineArrowLeft } from "react-icons/hi";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Badge,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "../security/components/UI";

const ACTIONS = [
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "COMMENTED",
  "CLOSED",
  "RECONFIGURED",
];

const REQUEST_TYPES = [
  "EXPENSE",
  "PAYROLL",
  "BUDGET",
  "PURCHASE_ORDER",
  "STOCK_COUNT",
  "REFUND",
  "DISCOUNT",
  "LEAVE",
];

const money = (value) =>
  Number(value || 0).toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  });

const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

/**
 * Append-only approval trail. The endpoint narrows rows to requests the actor
 * is allowed to see, so this page shows the same slice the approval centre does.
 */
export default function ApprovalHistory() {
  const [filters, setFilters] = useState({
    action: "",
    requestType: "",
    q: "",
    from: "",
    to: "",
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(
    (nextPage = 1) => {
      setLoading(true);
      setError("");
      hotelAdminService
        .getApprovalHistory({ ...filters, page: nextPage, limit: 25 })
        .then((res) => {
          setData(res.data.data);
          setPage(nextPage);
        })
        .catch((err) => setError(errorMessage(err, "Failed to load approval history")))
        .finally(() => setLoading(false));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters],
  );

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const records = data?.records || [];

  return (
    <div>
      <PageHeader
        title="Approval History"
        subtitle="Every submission, decision and comment, kept as an append-only trail"
        actions={
          <Link to="/hotel-admin/approvals" className={buttonSecondary}>
            <HiOutlineArrowLeft className="w-4 h-4" /> Approval centre
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-slate-600">
          Action
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.action}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, action: event.target.value }))
            }
          >
            <option value="">All actions</option>
            {ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Request type
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.requestType}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, requestType: event.target.value }))
            }
          >
            <option value="">All request types</option>
            {REQUEST_TYPES.map((type) => (
              <option key={type} value={type}>
                {type.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          From
          <input
            type="date"
            className={`${inputClass} mt-1 w-auto`}
            value={filters.from}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, from: event.target.value }))
            }
          />
        </label>
        <label className="text-xs font-medium text-slate-600">
          To
          <input
            type="date"
            className={`${inputClass} mt-1 w-auto`}
            value={filters.to}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, to: event.target.value }))
            }
          />
        </label>
        <label className="text-xs font-medium text-slate-600 flex-1 min-w-[160px]">
          Search
          <input
            className={`${inputClass} mt-1`}
            placeholder="Comment or actor"
            value={filters.q}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, q: event.target.value }))
            }
          />
        </label>
        <button
          type="button"
          className={buttonPrimary}
          onClick={() => load(1)}
          disabled={loading}
        >
          {loading ? "Loading…" : "Apply"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 mb-6">
          {error}
        </div>
      )}

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Request</th>
                <th className={thClass}>Actor</th>
                <th className={thClass}>Comment</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!records.length ? (
                <EmptyRow colSpan={6} message="No approval activity matches this filter." />
              ) : (
                records.map((row) => (
                  <tr key={row._id}>
                    <td className={tdClass}>{formatDateTime(row.createdAt)}</td>
                    <td className={tdClass}>
                      <Badge value={row.action} />
                    </td>
                    <td className={tdClass}>
                      <p className="font-medium text-slate-800">
                        {row.requestType
                          ? row.requestType.replace(/_/g, " ")
                          : "—"}
                      </p>
                      <p className="text-xs text-slate-500">{row.reference || "—"}</p>
                      {Number(row.amount) > 0 && (
                        <p className="text-xs text-slate-500">{money(row.amount)}</p>
                      )}
                    </td>
                    <td className={tdClass}>
                      <p className="text-slate-800">{row.actorName || "—"}</p>
                      <p className="text-xs text-slate-500">
                        {row.actorRole || "—"}
                        {row.level ? ` • level ${row.level}` : ""}
                      </p>
                    </td>
                    <td className={`${tdClass} max-w-xs`}>{row.comment || "—"}</td>
                    <td className={tdClass}>
                      <Badge value={row.requestStatus} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data?.pagination} onChange={(next) => load(next)} />
      </Panel>
    </div>
  );
}
