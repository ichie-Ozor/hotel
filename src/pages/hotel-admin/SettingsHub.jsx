import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Badge,
  inputClass,
  buttonSecondary,
} from "../security/components/UI";

export default function HotelSettingsHub() {
  const [propertyId, setPropertyId] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getSettingsHub(propertyId ? { propertyId } : {})
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load the settings hub")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  if (loading && !data)
    return <div className="text-center py-12 text-slate-500">Loading settings hub…</div>;
  if (error && !data)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  const operations = data?.operations || {};
  const hotel = data?.hotel || {};
  const properties = data?.properties?.records || [];
  const selected = data?.properties?.selected;
  const context = data?.propertyContext;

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
      <button type="button" className={buttonSecondary} onClick={load}>
        Refresh
      </button>
      <Link
        to="/hotel-admin/settings"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700"
      >
        General settings
      </Link>
    </>
  );

  return (
    <div>
      <PageHeader
        title="Operational settings"
        subtitle={
          selected
            ? `Hotel-wide policies with ${selected.name} selected`
            : "One place to reach each module's own settings page"
        }
        actions={actions}
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel className="mb-6">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-sm">
            Hotel operational defaults
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Set in General Settings; every module reads these values.
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 p-4 text-sm">
          {[
            ["Timezone", hotel.timezone || "—"],
            ["Currency", hotel.currency || "—"],
            ["Check-in", operations.checkInTime || "—"],
            ["Check-out", operations.checkOutTime || "—"],
            [
              "Backdated entries",
              operations.allowBackdatedEntries ? "Allowed" : "Blocked",
            ],
            [
              "Default property",
              operations.defaultProperty?.name ||
                (operations.defaultPropertyMissing ? "Missing" : "Not set"),
            ],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">
                {label}
              </p>
              <p className="font-medium text-slate-800 truncate">{value}</p>
            </div>
          ))}
        </div>
        {operations.defaultPropertyMissing && (
          <p className="px-4 pb-4 text-xs text-amber-700">
            The configured default property no longer exists. Choose another one in
            General Settings.
          </p>
        )}
      </Panel>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {(data?.modules || []).map((entry) => (
          <Panel key={entry.module} className="p-4 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-slate-800 text-sm">{entry.label}</h3>
              <Badge value={entry.scope} />
            </div>
            <p className="text-xs text-slate-500 flex-1">{entry.description}</p>
            {entry.accessible ? (
              <Link
                to={entry.path}
                className="text-xs font-semibold text-primary-600 hover:text-primary-700"
              >
                Open {entry.label.toLowerCase()} settings →
              </Link>
            ) : (
              <span className="text-xs text-slate-400">
                Needs {entry.permission}
              </span>
            )}
          </Panel>
        ))}
      </div>

      {context && (
        <Panel className="mb-6">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              {selected?.name} operational footprint
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-3 p-4 text-sm">
            {[
              ["Departments", context.departments],
              ["Outlets", context.outlets],
              ["Staff", context.staff],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-[11px] uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="text-lg font-bold text-slate-800">{value}</p>
              </div>
            ))}
          </div>
          <p className="px-4 pb-4 text-xs text-slate-500">{context.note}</p>
        </Panel>
      )}

      <Panel>
        <div className="p-4 space-y-2 text-xs text-slate-500">
          {(data?.notes || []).map((note) => (
            <p key={note}>• {note}</p>
          ))}
        </div>
      </Panel>
    </div>
  );
}
