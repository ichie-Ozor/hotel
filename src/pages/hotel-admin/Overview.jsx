import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  StatCard,
  Badge,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonSecondary,
} from "../security/components/UI";

const TONES = {
  emerald: "emerald",
  rose: "rose",
  amber: "amber",
  indigo: "indigo",
  slate: "slate",
};

export default function HotelOverview() {
  const [propertyId, setPropertyId] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = (nextPropertyId = propertyId) => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getDashboard(nextPropertyId ? { propertyId: nextPropertyId } : {})
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load the overview")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(propertyId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  if (loading && !data)
    return <div className="text-center py-12 text-slate-500">Loading overview…</div>;
  if (error && !data)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  const properties = data?.properties?.records || [];
  const selected = data?.properties?.selected;
  const rooms = data?.rooms || {};
  const completion = data?.hotel?.completeness;

  const actions = (
    <>
      <select
        value={propertyId}
        onChange={(event) => setPropertyId(event.target.value)}
        className={`${inputClass} w-auto`}
      >
        <option value="">All properties</option>
        {properties.map((property) => (
          <option key={property._id} value={property._id}>
            {property.name} ({property.code})
          </option>
        ))}
      </select>
      <button type="button" className={buttonSecondary} onClick={() => load()}>
        Refresh
      </button>
    </>
  );

  return (
    <div>
      <PageHeader
        title={data?.hotel?.name || "Hotel overview"}
        subtitle={
          selected
            ? `Showing ${selected.name}${selected.address?.city ? ` • ${selected.address.city}` : ""}`
            : "Hotel-wide view of properties, staffing and today's front office"
        }
        actions={actions}
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {completion && !completion.complete && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-amber-800">
                Hotel profile is {completion.score}% complete
              </p>
              <p className="text-xs text-amber-700 mt-1">
                Missing: {completion.missing.map((field) => field.label).join(", ")}
              </p>
            </div>
            <Link
              to="/hotel-admin/profile"
              className="text-xs font-semibold text-amber-900 underline"
            >
              Complete profile
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        {(data?.metrics || []).map((metric) => (
          <div key={metric.key}>
            <StatCard
              label={metric.label}
              value={metric.value}
              tone={TONES[metric.tone] || "slate"}
              hint={metric.hint}
            />
            <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">
              {metric.scope === "PROPERTY" ? "Property" : "Hotel-wide"}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Panel className="lg:col-span-2">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 text-sm">Properties</h2>
            <Link
              to="/hotel-admin/properties"
              className="text-xs font-semibold text-primary-600"
            >
              Manage
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className={thClass}>Property</th>
                  <th className={thClass}>Code</th>
                  <th className={thClass}>City</th>
                  <th className={thClass}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!properties.length ? (
                  <EmptyRow colSpan={4} message="No properties yet." />
                ) : (
                  properties.map((property) => (
                    <tr key={property._id}>
                      <td className={tdClass}>
                        <span className="font-medium text-slate-800">
                          {property.name}
                        </span>
                        {property.isPrimary && (
                          <span className="ml-2 text-[10px] uppercase tracking-wide text-primary-600 font-semibold">
                            Primary
                          </span>
                        )}
                      </td>
                      <td className={tdClass}>{property.code}</td>
                      <td className={tdClass}>{property.address?.city || "—"}</td>
                      <td className={tdClass}>
                        <Badge value={property.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              Configuration attention
            </h2>
          </div>
          <div className="p-4 space-y-2 text-sm text-slate-600">
            {!(data?.attention || []).length ? (
              <p className="text-emerald-600">Everything looks configured.</p>
            ) : (
              data.attention.map((item) => (
                <p key={item} className="flex gap-2">
                  <span className="text-amber-500">•</span>
                  {item}
                </p>
              ))
            )}
            {(data?.notes || []).map((note) => (
              <p key={note} className="text-[11px] text-slate-400 pt-2">
                {note}
              </p>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Panel className="lg:col-span-2">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              {selected ? `Staff assigned to ${selected.name}` : "Active staff by role"}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className={thClass}>Role</th>
                  <th className={thClass}>Active staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!(data?.staff?.byRole || []).length ? (
                  <EmptyRow colSpan={2} message="No active staff in this scope." />
                ) : (
                  data.staff.byRole.map((row) => (
                    <tr key={row.role}>
                      <td className={tdClass}>{String(row.role).replace(/_/g, " ")}</td>
                      <td className={tdClass}>{row.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            {data?.staff?.active || 0} active of {data?.staff?.total || 0} staff accounts
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Rooms</h2>
          </div>
          <div className="p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-bold text-slate-800">{rooms.total || 0}</p>
              <p className="text-xs text-slate-500">
                {rooms.roomTypes || 0} room types
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {Object.entries(rooms.byStatus || {}).map(([status, count]) => (
                <div
                  key={status}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                >
                  <span className="text-slate-500">
                    {status.replace(/_/g, " ").toLowerCase()}
                  </span>
                  <span className="font-semibold text-slate-700">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <Panel>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800 text-sm">
            Recent configuration changes
          </h2>
          <Link
            to="/hotel-admin/settings/history"
            className="text-xs font-semibold text-primary-600"
          >
            Full history
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>Entity</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Fields</th>
                <th className={thClass}>By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!(data?.recentChanges || []).length ? (
                <EmptyRow colSpan={5} message="No configuration changes recorded yet." />
              ) : (
                data.recentChanges.map((row) => (
                  <tr key={row._id}>
                    <td className={tdClass}>
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className={tdClass}>
                      {String(row.entityType).replace(/_/g, " ")}
                    </td>
                    <td className={tdClass}>
                      <Badge value={row.action} />
                    </td>
                    <td className={tdClass}>
                      {(row.changedFields || []).join(", ") || "—"}
                    </td>
                    <td className={tdClass}>{row.changedByName || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
