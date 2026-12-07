import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { HiOutlineDownload } from "react-icons/hi";
import { reportService } from "../../services/reports/reportService";
import { downloadFile, errorMessage } from "../../services/http";
import {
  PageHeader,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "../security/components/UI";
import { ReportRenderer } from "./components/ReportRenderer";
import { RANGE_OPTIONS, formatPeriod } from "./format";
import { useAuth } from "../../context/AuthContext";

const buildParams = (filters) => {
  const params = { range: filters.range };
  if (filters.range === "CUSTOM") {
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
  }
  if (filters.includeInactive) params.includeInactive = "true";
  return params;
};

/**
 * Posted revenue, cost and contribution side by side for every property.
 * Figures come from the same posted ledger records as the financial reports;
 * the hotel-level remainder appears as its own row so the columns reconcile.
 */
export default function PropertyComparison() {
  const { hasPermission } = useAuth();
  const [filters, setFilters] = useState({
    range: "MONTH",
    startDate: "",
    endDate: "",
    includeInactive: false,
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback((nextFilters) => {
    setLoading(true);
    setError("");
    reportService
      .compare(buildParams(nextFilters))
      .then((res) => setReport(res.data.data))
      .catch((err) =>
        setError(errorMessage(err, "Failed to build the property comparison")),
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExport = async (format) => {
    try {
      await downloadFile(
        reportService.comparisonExportUrl({ ...buildParams(filters), format }),
        `property-comparison.${format}`,
      );
      toast.success(`Comparison exported as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error(errorMessage(err, "Export failed"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Property Comparison"
        subtitle={
          report
            ? `Posted revenue, cost and contribution per property • ${formatPeriod(report.period)}`
            : "Building comparison…"
        }
        actions={
          hasPermission("reports.export") && (
            <>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => handleExport("csv")}
              >
                <HiOutlineDownload className="w-4 h-4" /> CSV
              </button>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => handleExport("xlsx")}
              >
                <HiOutlineDownload className="w-4 h-4" /> Excel
              </button>
              <button
                type="button"
                className={buttonPrimary}
                onClick={() => handleExport("pdf")}
              >
                <HiOutlineDownload className="w-4 h-4" /> PDF
              </button>
            </>
          )
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-slate-600">
          Period
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.range}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, range: event.target.value }))
            }
          >
            {RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {filters.range === "CUSTOM" && (
          <>
            <label className="text-xs font-medium text-slate-600">
              From
              <input
                type="date"
                className={`${inputClass} mt-1 w-auto`}
                value={filters.startDate}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, startDate: event.target.value }))
                }
              />
            </label>
            <label className="text-xs font-medium text-slate-600">
              To
              <input
                type="date"
                className={`${inputClass} mt-1 w-auto`}
                value={filters.endDate}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, endDate: event.target.value }))
                }
              />
            </label>
          </>
        )}
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 pb-2">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-primary-600"
            checked={filters.includeInactive}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, includeInactive: event.target.checked }))
            }
          />
          Include inactive properties
        </label>
        <button
          type="button"
          className={buttonPrimary}
          onClick={() => load(filters)}
          disabled={loading}
        >
          {loading ? "Running…" : "Compare"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 mb-6">
          {error}
        </div>
      )}

      {loading && !report && (
        <div className="text-center py-12 text-slate-500">Building comparison…</div>
      )}

      <ReportRenderer report={report} />

      {report?.notes?.length > 0 && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 space-y-1">
          {report.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      )}
    </div>
  );
}
