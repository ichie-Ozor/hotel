import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { HiOutlineDownload, HiOutlineBookmark, HiOutlineArrowLeft } from "react-icons/hi";
import { reportService } from "../../services/reports/reportService";
import { downloadFile, errorMessage } from "../../services/http";
import {
  PageHeader,
  Modal,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "../security/components/UI";
import { ReportRenderer } from "./components/ReportRenderer";
import { RANGE_OPTIONS, formatPeriod } from "./format";
import { useAuth } from "../../context/AuthContext";

const SCOPE_KEYS = ["propertyId", "department", "outlet", "staffId"];

const buildParams = (filters) => {
  const params = { range: filters.range };
  if (filters.range === "CUSTOM") {
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
  }
  SCOPE_KEYS.forEach((field) => {
    if (filters[field]) params[field] = filters[field];
  });
  return params;
};

const EMPTY_FILTERS = {
  range: "LAST_30",
  startDate: "",
  endDate: "",
  propertyId: "",
  department: "",
  outlet: "",
  staffId: "",
};

export default function ReportView() {
  const { key } = useParams();
  const { hasPermission } = useAuth();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [options, setOptions] = useState({
    properties: [],
    departments: [],
    outlets: [],
    staff: [],
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveForm, setSaveForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    (nextFilters = filters) => {
      setLoading(true);
      setError("");
      reportService
        .runReport(key, buildParams(nextFilters))
        .then((res) => setReport(res.data.data))
        .catch((err) => setError(errorMessage(err, "Failed to generate the report")))
        .finally(() => setLoading(false));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  useEffect(() => {
    load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    reportService
      .getFilters()
      .then((res) => setOptions(res.data.data || {}))
      .catch(() => {});
  }, []);

  // Departments and outlets are narrowed to the chosen property so a filter
  // combination that cannot match is not offered in the first place.
  const scopedDepartments = filters.propertyId
    ? (options.departments || []).filter(
        (row) => !row.propertyId || row.propertyId === filters.propertyId,
      )
    : options.departments || [];
  const scopedOutlets = filters.propertyId
    ? (options.outlets || []).filter(
        (row) => !row.propertyId || row.propertyId === filters.propertyId,
      )
    : options.outlets || [];

  const handleExport = async (format = "csv") => {
    try {
      await downloadFile(
        reportService.exportUrl(key, { ...buildParams(filters), format }),
        `${key.replace(/\./g, "-")}.${format}`,
      );
      toast.success(`Report exported as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error(errorMessage(err, "Export failed"));
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await reportService.createSaved({
        name: saveForm.name,
        description: saveForm.description,
        reportKey: key,
        filters: buildParams(filters),
      });
      toast.success("Report saved");
      setSaveOpen(false);
      setSaveForm({ name: "", description: "" });
    } catch (err) {
      toast.error(errorMessage(err, "Could not save the report"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={report?.name || "Report"}
        subtitle={
          report
            ? `${report.description} • ${formatPeriod(report.period)}`
            : "Generating report…"
        }
        actions={
          <>
            <Link to="/reports/catalog" className={buttonSecondary}>
              <HiOutlineArrowLeft className="w-4 h-4" /> Library
            </Link>
            {hasPermission("reports.saved.manage") && (
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => {
                  setSaveForm({ name: report?.name || "", description: "" });
                  setSaveOpen(true);
                }}
              >
                <HiOutlineBookmark className="w-4 h-4" /> Save
              </button>
            )}
            {hasPermission("reports.export") && (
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
            )}
          </>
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
        <label className="text-xs font-medium text-slate-600">
          Property
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.propertyId}
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                propertyId: event.target.value,
                department: "",
                outlet: "",
              }))
            }
          >
            <option value="">All properties</option>
            {(options.properties || []).map((option) => (
              <option key={option._id} value={option._id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Department
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.department}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, department: event.target.value }))
            }
          >
            <option value="">All departments</option>
            {scopedDepartments.map((option) => (
              <option key={option._id} value={option._id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Outlet
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.outlet}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, outlet: event.target.value }))
            }
          >
            <option value="">All outlets</option>
            {scopedOutlets.map((option) => (
              <option key={option._id} value={option._id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Staff
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.staffId}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, staffId: event.target.value }))
            }
          >
            <option value="">All staff</option>
            {(options.staff || []).map((option) => (
              <option key={option._id} value={option._id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={buttonPrimary}
          onClick={() => load(filters)}
          disabled={loading}
        >
          {loading ? "Running…" : "Run report"}
        </button>
        {SCOPE_KEYS.some((field) => filters[field]) && (
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => {
              const cleared = {
                ...filters,
                propertyId: "",
                department: "",
                outlet: "",
                staffId: "",
              };
              setFilters(cleared);
              load(cleared);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {report?.scope && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs mb-6 ${
            report.scope.applied === false
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          {report.scope.label && (
            <p className="font-medium">Filtered by {report.scope.label}</p>
          )}
          {report.scope.note && <p className="mt-1">{report.scope.note}</p>}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !report && (
        <div className="text-center py-12 text-slate-500">Generating report…</div>
      )}

      <ReportRenderer report={report} />

      <Modal
        open={saveOpen}
        title="Save this report"
        onClose={() => setSaveOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setSaveOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="save-report-form"
              className={buttonPrimary}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save report"}
            </button>
          </>
        }
      >
        <form id="save-report-form" onSubmit={handleSave} className="space-y-4">
          <label className="block text-xs font-medium text-slate-600">
            Name
            <input
              className={`${inputClass} mt-1`}
              value={saveForm.name}
              onChange={(event) =>
                setSaveForm((prev) => ({ ...prev, name: event.target.value }))
              }
              required
              maxLength={120}
            />
          </label>
          <label className="block text-xs font-medium text-slate-600">
            Description
            <textarea
              className={`${inputClass} mt-1`}
              rows={3}
              value={saveForm.description}
              onChange={(event) =>
                setSaveForm((prev) => ({ ...prev, description: event.target.value }))
              }
              maxLength={500}
            />
          </label>
          <p className="text-[11px] text-slate-400">
            The saved report stores the report and period, not the numbers. Each time it is
            run the figures are recalculated from live data.
          </p>
        </form>
      </Modal>
    </div>
  );
}
