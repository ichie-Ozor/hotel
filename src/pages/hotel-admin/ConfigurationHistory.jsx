import { useEffect, useState } from "react";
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
  buttonSecondary,
} from "../security/components/UI";

const ENTITY_TYPES = [
  { value: "", label: "All entities" },
  { value: "HOTEL_PROFILE", label: "Hotel profile" },
  { value: "HOTEL_SETTINGS", label: "Hotel settings" },
  { value: "PROPERTY", label: "Properties" },
  { value: "DEPARTMENT", label: "Departments" },
  { value: "OUTLET", label: "Outlets" },
  { value: "FINANCE_SETTINGS", label: "Finance settings" },
];

const renderValues = (values) => {
  if (!values) return "—";
  const entries = Object.entries(values);
  if (!entries.length) return "—";
  return entries
    .map(([key, value]) => {
      const display =
        value === null || value === undefined || value === "" ? "empty" : String(value);
      return `${key.split(".").pop()}: ${display}`;
    })
    .join(" · ");
};

export default function ConfigurationHistory() {
  const [filters, setFilters] = useState({
    entityType: "",
    q: "",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = (nextPage = page) => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getHistory({ ...filters, page: nextPage, limit: 25 })
      .then((res) => {
        setData(res.data.data);
        setPage(nextPage);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load configuration history")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (event) => {
    event.preventDefault();
    load(1);
  };

  return (
    <div>
      <PageHeader
        title="Configuration history"
        subtitle="Append-only record of every hotel profile, settings and property change"
      />

      <Panel className="mb-6">
        <form
          onSubmit={submit}
          className="p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
        >
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Entity
            </span>
            <select
              className={inputClass}
              value={filters.entityType}
              onChange={(event) =>
                setFilters((current) => ({ ...current, entityType: event.target.value }))
              }
            >
              {ENTITY_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Search
            </span>
            <input
              className={inputClass}
              value={filters.q}
              onChange={(event) =>
                setFilters((current) => ({ ...current, q: event.target.value }))
              }
              placeholder="Field, reason or user"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">From</span>
            <input
              type="date"
              className={inputClass}
              value={filters.from}
              onChange={(event) =>
                setFilters((current) => ({ ...current, from: event.target.value }))
              }
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">To</span>
            <input
              type="date"
              className={inputClass}
              value={filters.to}
              onChange={(event) =>
                setFilters((current) => ({ ...current, to: event.target.value }))
              }
            />
          </label>
          <button type="submit" className={buttonSecondary} disabled={loading}>
            {loading ? "Loading…" : "Apply filters"}
          </button>
        </form>
      </Panel>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>Entity</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Previous</th>
                <th className={thClass}>New</th>
                <th className={thClass}>By</th>
                <th className={thClass}>Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!(data?.records || []).length ? (
                <EmptyRow colSpan={7} message="No configuration changes recorded yet." />
              ) : (
                data.records.map((row) => (
                  <tr key={row._id}>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className={tdClass}>
                      {String(row.entityType).replace(/_/g, " ")}
                    </td>
                    <td className={tdClass}>
                      <Badge value={row.action} />
                    </td>
                    <td className={tdClass}>{renderValues(row.previousValues)}</td>
                    <td className={tdClass}>{renderValues(row.newValues)}</td>
                    <td className={tdClass}>{row.changedByName || "—"}</td>
                    <td className={tdClass}>{row.reason || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data?.pagination} onChange={load} />
      </Panel>
    </div>
  );
}
