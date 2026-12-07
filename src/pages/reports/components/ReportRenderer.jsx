import { PageHeader, Panel, StatCard, EmptyRow, thClass, tdClass } from "../../security/components/UI";
import { formatValue } from "../format";

export function DistributionChart({ chart }) {
  if (!chart?.data?.length) return null;
  const max = Math.max(...chart.data.map((row) => Math.abs(row.value) || 0), 1);

  return (
    <Panel className="mb-6">
      <div className="p-4 border-b border-slate-100">
        <h2 className="font-semibold text-slate-800 text-sm">{chart.label}</h2>
      </div>
      <div className="p-3 space-y-2">
        {chart.data.map((row, index) => (
          <div key={`${row.label}-${index}`} className="flex items-center gap-3">
            <span className="w-40 text-xs font-medium text-slate-600 truncate" title={row.label}>
              {row.label}
            </span>
            <div className="flex-1 h-2.5 bg-slate-100 rounded">
              <div
                className={`h-2.5 rounded ${chart.type === "line" ? "bg-emerald-500" : "bg-primary-500"}`}
                style={{ width: `${Math.max(3, (Math.abs(row.value) / max) * 100)}%` }}
              />
            </div>
            <span className="w-28 text-right text-xs font-semibold text-slate-700">
              {formatValue(row.value, "number")}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function ReportSections({ sections }) {
  if (!sections?.length) return null;
  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <Panel key={section.key || section.title}>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 text-sm">{section.title}</h2>
            <span className="text-xs text-slate-400">
              {(section.rows || []).length} row{(section.rows || []).length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                <tr>
                  {(section.columns || []).map((column) => (
                    <th key={column.key} className={thClass}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!(section.rows || []).length ? (
                  <EmptyRow
                    colSpan={(section.columns || []).length || 1}
                    message="No activity recorded for this period."
                  />
                ) : (
                  section.rows.map((row, index) => (
                    <tr key={row._id || `${section.key}-${index}`}>
                      {(section.columns || []).map((column) => (
                        <td key={column.key} className={tdClass}>
                          {formatValue(row[column.key], column.format)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      ))}
    </div>
  );
}

export function ReportRenderer({ report }) {
  if (!report) return null;
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {(report.summary || []).map((item) => (
          <StatCard
            key={item.label}
            label={item.label}
            value={formatValue(item.value, item.format)}
            hint={item.hint}
          />
        ))}
      </div>
      <DistributionChart chart={report.chart} />
      <ReportSections sections={report.sections} />
    </div>
  );
}

export function ReportPageHeader({ report, actions }) {
  return (
    <PageHeader
      title={report?.name || "Report"}
      subtitle={
        report
          ? `${report.description || ""} Period: ${new Date(
              report.period.start,
            ).toLocaleDateString("en-NG")} – ${new Date(
              report.period.end,
            ).toLocaleDateString("en-NG")}`
          : undefined
      }
      actions={actions}
    />
  );
}
