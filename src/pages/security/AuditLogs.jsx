import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { securityService } from "../../services/security/securityService";
import { errorMessage, downloadFile } from "../../services/http";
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
} from "./components/UI";

const MODULES = [
  "",
  "SECURITY",
  "RECEPTION",
  "RESTAURANT",
  "BAR",
  "KITCHEN",
  "INVENTORY",
  "FINANCE",
  "HR",
  "REPORTS",
  "SYSTEM",
];

const SEVERITIES = ["", "INFO", "NOTICE", "WARNING", "CRITICAL"];

const initialFilters = {
  q: "",
  module: "",
  action: "",
  severity: "",
  status: "",
  from: "",
  to: "",
};

export default function AuditLogs() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await securityService.getAuditLogs({
        ...filters,
        page,
        limit: 25,
      });
      setData(res.data.data);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load audit logs"));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    securityService
      .getAuditSummary()
      .then((res) => setSummary(res.data.data))
      .catch(() => setSummary(null));
  }, []);

  const setFilter = (key, value) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const exportCsv = async () => {
    try {
      await downloadFile(
        securityService.auditExportUrl(filters),
        `audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
      );
      toast.success("Export downloaded");
    } catch (error) {
      toast.error(errorMessage(error, "Export failed"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Audit logs"
        subtitle="Append-only record of every important action across the hotel"
        actions={
          <>
            <button className={buttonSecondary} onClick={load}>
              Refresh
            </button>
            <button className={buttonPrimary} onClick={exportCsv}>
              Export CSV
            </button>
          </>
        }
      />

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3">
            <p className="text-xs text-slate-500 uppercase">Total entries</p>
            <p className="text-xl font-bold text-slate-800">{summary.total}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-3">
            <p className="text-xs text-slate-500 uppercase">Warning / critical (7d)</p>
            <p className="text-xl font-bold text-rose-600">{summary.recentCritical}</p>
          </div>
          {(summary.last7Days?.byStatus || []).slice(0, 2).map((row) => (
            <div key={row._id} className="bg-white border border-slate-200 rounded-xl p-3">
              <p className="text-xs text-slate-500 uppercase">{row._id} (7d)</p>
              <p className="text-xl font-bold text-slate-800">{row.count}</p>
            </div>
          ))}
        </div>
      )}

      <Panel className="mb-4">
        <div className="p-3 grid grid-cols-1 md:grid-cols-4 gap-2">
          <input
            className={inputClass}
            placeholder="Search action, user or description"
            value={filters.q}
            onChange={(event) => setFilter("q", event.target.value)}
          />
          <select
            className={inputClass}
            value={filters.module}
            onChange={(event) => setFilter("module", event.target.value)}
          >
            {MODULES.map((module) => (
              <option key={module || "all"} value={module}>
                {module || "All modules"}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={filters.severity}
            onChange={(event) => setFilter("severity", event.target.value)}
          >
            {SEVERITIES.map((severity) => (
              <option key={severity || "all"} value={severity}>
                {severity || "All severities"}
              </option>
            ))}
          </select>
          <input
            className={inputClass}
            placeholder="Action contains…"
            value={filters.action}
            onChange={(event) => setFilter("action", event.target.value)}
          />
          <input
            type="date"
            className={inputClass}
            value={filters.from}
            onChange={(event) => setFilter("from", event.target.value)}
          />
          <input
            type="date"
            className={inputClass}
            value={filters.to}
            onChange={(event) => setFilter("to", event.target.value)}
          />
          <button
            className={buttonSecondary}
            onClick={() => {
              setFilters(initialFilters);
              setPage(1);
            }}
          >
            Clear filters
          </button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Timestamp</th>
                <th className={thClass}>User</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Module</th>
                <th className={thClass}>Description</th>
                <th className={thClass}>Severity</th>
                <th className={thClass}></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={7} message="Loading audit logs…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={7} message="No audit entries match these filters." />
              ) : (
                data.records.map((entry) => (
                  <tr key={entry._id} className="hover:bg-slate-50">
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {new Date(entry.timestamp).toLocaleString("en-NG")}
                    </td>
                    <td className={tdClass}>
                      <div className="text-slate-800">
                        {entry.userName ||
                          `${entry.userId?.firstName || ""} ${entry.userId?.lastName || ""}`.trim() ||
                          "System"}
                      </div>
                      <div className="text-[11px] text-slate-400">{entry.userRole}</div>
                    </td>
                    <td className={tdClass}>
                      <span className="font-medium">{entry.action}</span>
                    </td>
                    <td className={tdClass}>{entry.module}</td>
                    <td className={`${tdClass} max-w-xs`}>
                      <span className="line-clamp-2">{entry.description}</span>
                    </td>
                    <td className={tdClass}>
                      <Badge value={entry.severity} />
                    </td>
                    <td className={tdClass}>
                      <button
                        className="text-xs font-semibold text-primary-700 hover:underline"
                        onClick={() => setDetail(entry)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </Panel>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">Audit entry</h2>
              <button
                className="text-slate-400 hover:text-slate-600"
                onClick={() => setDetail(null)}
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm max-h-[70vh] overflow-y-auto">
              <dl className="grid grid-cols-2 gap-3">
                {[
                  ["Timestamp", new Date(detail.timestamp).toLocaleString("en-NG")],
                  ["User", detail.userName || detail.userId?.email || "System"],
                  ["Role", detail.userRole || "—"],
                  ["Action", detail.action],
                  ["Module", detail.module],
                  ["Resource", `${detail.resourceType || "—"} ${detail.resourceId || ""}`],
                  ["Status", detail.status],
                  ["Severity", detail.severity],
                  ["IP address", detail.ipAddress || "—"],
                  ["Correlation", detail.correlationId || "—"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[11px] uppercase text-slate-500">{label}</dt>
                    <dd className="text-slate-800 break-words">{String(value)}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <p className="text-[11px] uppercase text-slate-500">Description</p>
                <p className="text-slate-800">{detail.description}</p>
              </div>
              {detail.previousValues && (
                <div>
                  <p className="text-[11px] uppercase text-slate-500">Previous values</p>
                  <pre className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs overflow-x-auto">
                    {JSON.stringify(detail.previousValues, null, 2)}
                  </pre>
                </div>
              )}
              {detail.newValues && (
                <div>
                  <p className="text-[11px] uppercase text-slate-500">New values</p>
                  <pre className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs overflow-x-auto">
                    {JSON.stringify(detail.newValues, null, 2)}
                  </pre>
                </div>
              )}
              <p className="text-[11px] text-slate-400">
                Audit entries cannot be edited or deleted from the application.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
