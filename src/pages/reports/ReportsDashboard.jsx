import { useEffect, useState } from "react";
import { reportService } from "../../services/reports/reportService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  StatCard,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonSecondary,
} from "../security/components/UI";
import { DistributionChart } from "./components/ReportRenderer";
import { formatValue, formatDateTime, RANGE_OPTIONS } from "./format";

const TONES = {
  emerald: "emerald",
  rose: "rose",
  amber: "amber",
  indigo: "indigo",
  slate: "slate",
};

const compactOptions = RANGE_OPTIONS.filter((option) =>
  ["TODAY", "LAST_7", "LAST_30", "MONTH", "QUARTER", "YEAR"].includes(option.value),
);

export default function ReportsDashboard() {
  const [range, setRange] = useState("LAST_30");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = (nextRange = range) => {
    setLoading(true);
    setError("");
    reportService
      .getDashboard({ range: nextRange })
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load analytics")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(range);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const actions = (
    <>
      <select
        value={range}
        onChange={(event) => setRange(event.target.value)}
        className={`${inputClass} w-auto`}
      >
        {compactOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button type="button" className={buttonSecondary} onClick={() => load()}>
        Refresh
      </button>
    </>
  );

  if (loading && !data)
    return <div className="text-center py-12 text-slate-500">Loading analytics…</div>;
  if (error && !data)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  const alerts = data?.alerts || {};

  return (
    <div>
      <PageHeader
        title="Analytics dashboard"
        subtitle={
          data
            ? `Live hotel performance • showing ${formatValue(data.period.start, "date")} to ${formatValue(data.period.end, "date")}`
            : "Live hotel performance"
        }
        actions={actions}
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {(data?.kpis || []).map((item) => (
          <StatCard
            key={item.key}
            label={item.label}
            value={formatValue(item.value, item.format)}
            tone={TONES[item.tone] || "slate"}
            hint={item.hint}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <DistributionChart
          chart={{
            type: "line",
            label: "Posted revenue by day",
            data: (data?.trend || []).map((row) => ({
              label: row.day.slice(5),
              value: row.revenue,
            })),
          }}
        />
        <DistributionChart
          chart={{
            type: "line",
            label: "Occupancy % by day",
            data: (data?.occupancyTrend || []).map((row) => ({
              label: row.day.slice(5),
              value: row.occupancy,
            })),
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              Posted revenue by department
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className={thClass}>Department</th>
                  <th className={thClass}>Revenue</th>
                  <th className={thClass}>Entries</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!(data?.revenueByDepartment || []).length ? (
                  <EmptyRow colSpan={3} message="No posted revenue in this period." />
                ) : (
                  data.revenueByDepartment.map((row) => (
                    <tr key={row.department}>
                      <td className={tdClass}>{row.department}</td>
                      <td className={tdClass}>{formatValue(row.amount, "currency")}</td>
                      <td className={tdClass}>{row.entries}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Outlet mix</h2>
          </div>
          <div className="p-4 space-y-3">
            {(data?.outlets || []).map((outlet) => {
              const max = Math.max(
                ...(data?.outlets || []).map((row) => Math.abs(row.amount) || 0),
                1,
              );
              return (
                <div key={outlet.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-600">{outlet.name}</span>
                    <span className="text-slate-700 font-semibold">
                      {formatValue(outlet.amount, "currency")}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded">
                    <div
                      className="h-2 rounded bg-indigo-500"
                      style={{
                        width: `${Math.max(2, (Math.abs(outlet.amount) / max) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs text-slate-600">
              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px]">ADR</p>
                <p className="font-semibold text-slate-800">
                  {formatValue(data?.occupancy?.adr, "currency")}
                </p>
              </div>
              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px]">RevPAR</p>
                <p className="font-semibold text-slate-800">
                  {formatValue(data?.occupancy?.revpar, "currency")}
                </p>
              </div>
              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px]">
                  Restaurant avg check
                </p>
                <p className="font-semibold text-slate-800">
                  {formatValue(data?.restaurant?.averageCheck, "currency")}
                </p>
              </div>
              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px]">
                  Kitchen prep (avg)
                </p>
                <p className="font-semibold text-slate-800">
                  {formatValue(data?.kitchen?.averagePreparationMinutes, "minutes")}
                </p>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Panel className="lg:col-span-2">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              Best-selling items
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className={thClass}>Item</th>
                  <th className={thClass}>Outlet</th>
                  <th className={thClass}>Quantity</th>
                  <th className={thClass}>Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!(data?.topItems || []).length ? (
                  <EmptyRow colSpan={4} message="No sales recorded in this period." />
                ) : (
                  data.topItems.map((item) => (
                    <tr key={`${item.outlet}-${item.name}`}>
                      <td className={tdClass}>{item.name}</td>
                      <td className={tdClass}>{item.outlet}</td>
                      <td className={tdClass}>{formatValue(item.quantity, "number")}</td>
                      <td className={tdClass}>{formatValue(item.revenue, "currency")}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Operational alerts</h2>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {[
              {
                label: "Overdue receivables",
                value: formatValue(alerts.overdueReceivables, "currency"),
                hint: `${alerts.overdueInvoices || 0} invoice(s) past due`,
              },
              {
                label: "Items at reorder level",
                value: formatValue(alerts.lowStockCount, "number"),
              },
              {
                label: "Open kitchen tickets",
                value: formatValue(alerts.openKitchenTickets, "number"),
                hint: `${alerts.delayedKitchenTickets || 0} delayed`,
              },
              {
                label: "Rooms out of order",
                value: formatValue(alerts.outOfOrderRooms, "number"),
              },
              {
                label: "Arrivals today",
                value: formatValue(alerts.arrivalsToday, "number"),
              },
              {
                label: "Departures today",
                value: formatValue(alerts.departuresToday, "number"),
              },
            ].map((row) => (
              <div key={row.label} className="px-4 py-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-slate-600">{row.label}</p>
                  {row.hint && <p className="text-[11px] text-slate-400 mt-0.5">{row.hint}</p>}
                </div>
                <p className="font-semibold text-slate-800 whitespace-nowrap">{row.value}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {data?.alerts?.lowStock?.length > 0 && (
        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              Stock below reorder level
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  <th className={thClass}>Item</th>
                  <th className={thClass}>Store</th>
                  <th className={thClass}>On hand</th>
                  <th className={thClass}>Reorder level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.alerts.lowStock.map((item) => (
                  <tr key={`${item.store}-${item.itemName}`}>
                    <td className={tdClass}>{item.itemName}</td>
                    <td className={tdClass}>{item.store}</td>
                    <td className={tdClass}>
                      {formatValue(item.quantity, "number")} {item.unit}
                    </td>
                    <td className={tdClass}>{formatValue(item.reorderLevel, "number")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <p className="text-[11px] text-slate-400 mt-6">
        Reporting window closes {formatDateTime(data?.period?.end)}. Financial figures come
        from posted journals only; operational figures come from their module records.
      </p>
    </div>
  );
}
