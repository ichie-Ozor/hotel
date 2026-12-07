import { useEffect, useState } from "react";
import {
  Panel,
  Badge,
  EmptyRow,
  thClass,
  tdClass,
  buttonSecondary,
} from "../../security/components/UI";
import { departmentSettingsService } from "../../../services/hotelAdmin/departmentSettingsService";
import { errorMessage } from "../../../services/http";

const renderValues = (values) => {
  if (!values) return "—";
  const entries = Object.entries(values);
  if (!entries.length) return "—";
  return entries
    .map(([key, value]) => {
      const display =
        value === null || value === undefined || value === ""
          ? "empty"
          : Array.isArray(value)
            ? value.join(", ")
            : String(value);
      return `${key.split(".").pop()}: ${display}`;
    })
    .join(" · ");
};

export default function ConfigurationAuditLog({ departmentId, canView }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    departmentSettingsService
      .getHistory(departmentId, { limit: 50 })
      .then((response) => setRows(response.data.data?.records || []))
      .catch((err) => setError(errorMessage(err, "Failed to load the history")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (canView) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departmentId, canView]);

  if (!canView) {
    return (
      <Panel className="p-4">
        <p className="text-sm text-slate-700">
          You are not delegated to view this department's configuration history.
        </p>
      </Panel>
    );
  }

  return (
    <Panel>
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">
            Configuration history
          </h3>
          <p className="text-[11px] text-slate-500">
            Append-only: every edit, request and decision, with who made it.
          </p>
        </div>
        <button type="button" className={buttonSecondary} onClick={load}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className={thClass}>When</th>
              <th className={thClass}>Action</th>
              <th className={thClass}>Settings</th>
              <th className={thClass}>Previous</th>
              <th className={thClass}>New</th>
              <th className={thClass}>By</th>
              <th className={thClass}>Approved by</th>
              <th className={thClass}>Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !rows.length ? (
              <EmptyRow colSpan={8} message="Loading history…" />
            ) : !rows.length ? (
              <EmptyRow colSpan={8} message="No configuration changes recorded yet." />
            ) : (
              rows.map((row) => (
                <tr key={row._id}>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                  <td className={tdClass}>
                    <Badge value={row.action} />
                  </td>
                  <td className={`${tdClass} text-xs`}>
                    {(row.changedFields || []).slice(0, 3).join(", ")}
                    {(row.changedFields || []).length > 3 ? "…" : ""}
                  </td>
                  <td className={`${tdClass} text-xs max-w-[180px]`}>
                    {renderValues(row.previousValues)}
                  </td>
                  <td className={`${tdClass} text-xs max-w-[180px]`}>
                    {renderValues(row.newValues)}
                  </td>
                  <td className={tdClass}>{row.changedByName || "—"}</td>
                  <td className={tdClass}>{row.approvedByName || "—"}</td>
                  <td className={`${tdClass} text-xs`}>{row.reason || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
