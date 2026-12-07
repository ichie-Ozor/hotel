import { useEffect, useState } from "react";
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

const RANGES = [
  { value: "MONTH", label: "This month" },
  { value: "LAST_30", label: "Last 30 days" },
  { value: "QUARTER", label: "This quarter" },
  { value: "YEAR", label: "This year" },
];

const money = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

const personName = (manager) => manager?.name || "—";

export default function HotelDepartmentOverview() {
  const [propertyId, setPropertyId] = useState("");
  const [range, setRange] = useState("MONTH");
  const [properties, setProperties] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([
      hotelAdminService.getDepartmentOverview({
        range,
        ...(propertyId ? { propertyId } : {}),
      }),
      hotelAdminService.getProperties(),
    ])
      .then(([overviewRes, propertyRes]) => {
        setData(overviewRes.data.data);
        setProperties(propertyRes.data.data.records || []);
      })
      .catch((err) =>
        setError(errorMessage(err, "Failed to load the department overview")),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId, range]);

  if (loading && !data)
    return <div className="text-center py-12 text-slate-500">Loading department overview…</div>;
  if (error && !data)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  const summary = data?.summary || {};
  const departments = data?.departments || [];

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
      <select
        value={range}
        onChange={(event) => setRange(event.target.value)}
        className={`${inputClass} w-auto`}
      >
        {RANGES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button type="button" className={buttonSecondary} onClick={load}>
        Refresh
      </button>
    </>
  );

  return (
    <div>
      <PageHeader
        title="Department overview"
        subtitle={
          data
            ? `Managers, headcount, approvals and posted money from ${new Date(
                data.period.start,
              ).toLocaleDateString()} to ${new Date(data.period.end).toLocaleDateString()}`
            : "Central view of every department"
        }
        actions={actions}
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        <StatCard
          label="Active departments"
          value={`${summary.departments?.active || 0}/${summary.departments?.total || 0}`}
          hint={`${summary.departments?.withoutManager || 0} without a manager`}
          tone={summary.departments?.withoutManager ? "amber" : "slate"}
        />
        <StatCard
          label="Department assignments"
          value={summary.staff?.assignments || 0}
          hint={`${summary.staff?.withoutDepartment || 0} staff with no department`}
        />
        <StatCard
          label="Pending approvals"
          value={summary.pendingApprovals?.count || 0}
          hint={`${money(summary.pendingApprovals?.amount)} awaiting approval`}
          tone={summary.pendingApprovals?.count ? "amber" : "slate"}
        />
        <StatCard
          label="Posted revenue"
          value={money(summary.financial?.revenue)}
          tone="emerald"
          hint="Posted journals only"
        />
        <StatCard
          label="Posted expenses"
          value={money(summary.financial?.expenses)}
          tone="rose"
          hint="Cost of sales and expenses"
        />
        <StatCard
          label="Profit"
          value={money(summary.financial?.profit)}
          tone={(summary.financial?.profit || 0) >= 0 ? "emerald" : "rose"}
        />
      </div>

      <Panel className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Department</th>
                <th className={thClass}>Manager</th>
                <th className={thClass}>Staff</th>
                <th className={thClass}>Outlets</th>
                <th className={thClass}>Approvals</th>
                <th className={thClass}>Revenue</th>
                <th className={thClass}>Expenses</th>
                <th className={thClass}>Profit</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!departments.length ? (
                <EmptyRow colSpan={9} message="No departments in this scope." />
              ) : (
                departments.map((department) => (
                  <tr key={department._id}>
                    <td className={tdClass}>
                      <span className="font-medium text-slate-800">
                        {department.name}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {department.code}
                        {department.property ? ` • ${department.property.name}` : " • Hotel-wide"}
                        {department.subDepartments
                          ? ` • ${department.subDepartments} sub-department(s)`
                          : ""}
                      </span>
                    </td>
                    <td className={tdClass}>
                      {department.manager ? (
                        <>
                          <span className="text-slate-700">{personName(department.manager)}</span>
                          {department.manager.email && (
                            <span className="block text-xs text-slate-400">
                              {department.manager.email}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-amber-600 text-xs">Unassigned</span>
                      )}
                    </td>
                    <td className={tdClass}>{department.staffCount}</td>
                    <td className={tdClass}>{department.activeOutlets}</td>
                    <td className={tdClass}>
                      {department.pendingApprovals.count ? (
                        <>
                          <span className="font-medium text-slate-700">
                            {department.pendingApprovals.count}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {money(department.pendingApprovals.amount)}
                          </span>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={tdClass}>{money(department.financial.revenue)}</td>
                    <td className={tdClass}>{money(department.financial.totalExpenses)}</td>
                    <td className={tdClass}>
                      <span
                        className={
                          department.financial.profit >= 0
                            ? "text-emerald-600 font-medium"
                            : "text-rose-600 font-medium"
                        }
                      >
                        {money(department.financial.profit)}
                      </span>
                      <span className="block text-xs text-slate-400">
                        {department.financial.margin}% margin
                      </span>
                    </td>
                    <td className={tdClass}>
                      <Badge value={department.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      {Boolean((data?.unassigned?.financial || []).length) && (
        <Panel className="mb-6">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              Unassigned postings
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Ledger tags that match no department, or match several, are kept apart
              instead of being guessed into a department.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className={thClass}>Ledger department tag</th>
                  <th className={thClass}>Revenue</th>
                  <th className={thClass}>Expenses</th>
                  <th className={thClass}>Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.unassigned.financial.map((row) => (
                  <tr key={row.department}>
                    <td className={tdClass}>{row.department}</td>
                    <td className={tdClass}>{money(row.revenue)}</td>
                    <td className={tdClass}>{money(row.totalExpenses)}</td>
                    <td className={tdClass}>{money(row.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
