import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { securityService } from "../../services/security/securityService";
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
  buttonSecondary,
  confirmAction,
} from "./components/UI";

const EVENT_TYPES = [
  "",
  "LOGIN_SUCCESS",
  "LOGIN_FAILED",
  "ACCOUNT_LOCKED",
  "PASSWORD_CHANGED",
  "PASSWORD_RESET_REQUESTED",
  "PASSWORD_RESET_COMPLETED",
  "PERMISSION_CHANGED",
  "USER_CREATED",
  "USER_DISABLED",
  "SESSION_REVOKED",
  "AUDIT_EXPORT",
];

export default function SecurityEvents() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    type: "",
    severity: "",
    resolved: "",
    q: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await securityService.getEvents({ ...filters, page, limit: 25 });
      setData(res.data.data);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load security events"));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    securityService
      .getEventSummary()
      .then((res) => setSummary(res.data.data))
      .catch(() => setSummary(null));
  }, []);

  const setFilter = (key, value) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const resolve = async (event) => {
    if (!confirmAction("Mark this event as resolved?")) return;
    try {
      await securityService.resolveEvent(event._id);
      toast.success("Event resolved");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Security events"
        subtitle="Sign-in anomalies, account changes and suspicious activity"
        actions={
          <button className={buttonSecondary} onClick={load}>
            Refresh
          </button>
        }
      />

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3">
            <p className="text-xs text-slate-500 uppercase">Total events (7d)</p>
            <p className="text-xl font-bold text-slate-800">{summary.totalLast7Days ?? 0}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-3">
            <p className="text-xs text-slate-500 uppercase">Unresolved</p>
            <p className="text-xl font-bold text-amber-600">{summary.unresolved ?? 0}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-3">
            <p className="text-xs text-slate-500 uppercase">Critical (7d)</p>
            <p className="text-xl font-bold text-rose-600">{summary.criticalLast7Days ?? 0}</p>
          </div>
        </div>
      )}

      <Panel className="mb-4">
        <div className="p-3 grid grid-cols-1 md:grid-cols-4 gap-2">
          <input
            className={inputClass}
            placeholder="Search message or email"
            value={filters.q}
            onChange={(event) => setFilter("q", event.target.value)}
          />
          <select
            className={inputClass}
            value={filters.type}
            onChange={(event) => setFilter("type", event.target.value)}
          >
            {EVENT_TYPES.map((type) => (
              <option key={type || "all"} value={type}>
                {type ? type.replace(/_/g, " ") : "All types"}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={filters.severity}
            onChange={(event) => setFilter("severity", event.target.value)}
          >
            <option value="">All severities</option>
            <option value="INFO">Info</option>
            <option value="WARNING">Warning</option>
            <option value="CRITICAL">Critical</option>
          </select>
          <select
            className={inputClass}
            value={filters.resolved}
            onChange={(event) => setFilter("resolved", event.target.value)}
          >
            <option value="">Any state</option>
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
          </select>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Severity</th>
                <th className={thClass}>User / email</th>
                <th className={thClass}>Message</th>
                <th className={thClass}>IP</th>
                <th className={thClass}>State</th>
                <th className={thClass}></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={8} message="Loading events…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={8} message="No security events match these filters." />
              ) : (
                data.records.map((event) => (
                  <tr key={event._id} className="hover:bg-slate-50">
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {new Date(event.timestamp).toLocaleString("en-NG")}
                    </td>
                    <td className={tdClass}>
                      <span className="font-medium">{event.type.replace(/_/g, " ")}</span>
                    </td>
                    <td className={tdClass}>
                      <Badge value={event.severity} />
                    </td>
                    <td className={tdClass}>
                      <div>
                        {`${event.userId?.firstName || ""} ${event.userId?.lastName || ""}`.trim() ||
                          "—"}
                      </div>
                      <div className="text-[11px] text-slate-400">{event.email}</div>
                    </td>
                    <td className={`${tdClass} max-w-xs`}>{event.message}</td>
                    <td className={tdClass}>{event.ipAddress || "—"}</td>
                    <td className={tdClass}>
                      <Badge value={event.resolved ? "SUCCESS" : "WARNING"} />
                      <span className="ml-1 text-[11px] text-slate-500">
                        {event.resolved ? "resolved" : "open"}
                      </span>
                    </td>
                    <td className={tdClass}>
                      {!event.resolved && (
                        <button
                          className="text-xs font-semibold text-primary-700 hover:underline"
                          onClick={() => resolve(event)}
                        >
                          Resolve
                        </button>
                      )}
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
