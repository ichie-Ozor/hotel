import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { HiOutlineDownload, HiOutlineBookmark, HiOutlinePlay } from "react-icons/hi";
import { reportService } from "../../services/reports/reportService";
import { downloadFile, errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Modal,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "../security/components/UI";
import { ReportRenderer } from "./components/ReportRenderer";
import { RANGE_OPTIONS, formatPeriod } from "./format";
import { useAuth } from "../../context/AuthContext";

export default function CustomReport() {
  const { hasPermission } = useAuth();
  const [datasets, setDatasets] = useState([]);
  const [form, setForm] = useState({
    dataset: "",
    dimension: "",
    range: "LAST_30",
    startDate: "",
    endDate: "",
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveForm, setSaveForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    reportService
      .getDatasets()
      .then((res) => {
        const list = res.data.data || [];
        setDatasets(list);
        if (list.length) {
          setForm((prev) => ({
            ...prev,
            dataset: list[0].key,
            dimension: list[0].dimensions[0]?.key || "",
          }));
        }
      })
      .catch((err) => setError(errorMessage(err, "Failed to load datasets")));
  }, []);

  const selected = datasets.find((entry) => entry.key === form.dataset);

  const payload = () => {
    const body = { dataset: form.dataset, dimension: form.dimension, range: form.range };
    if (form.range === "CUSTOM") {
      if (form.startDate) body.startDate = form.startDate;
      if (form.endDate) body.endDate = form.endDate;
    }
    return body;
  };

  const run = async (event) => {
    event?.preventDefault();
    if (!form.dataset || !form.dimension) {
      toast.error("Choose a dataset and a grouping");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await reportService.runCustom(payload());
      setReport(res.data.data);
    } catch (err) {
      setError(errorMessage(err, "Could not build the report"));
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      await downloadFile(
        reportService.customExportUrl(payload()),
        `custom-${form.dataset}-${form.dimension}.csv`,
      );
      toast.success("Report exported");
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
        reportKey: "custom",
        filters: { ...payload(), custom: { dataset: form.dataset, dimension: form.dimension } },
      });
      toast.success("Custom report saved");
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
        title="Custom report builder"
        subtitle="Pick a whitelisted dataset, group it, and compare any period"
        actions={
          <>
            {hasPermission("reports.saved.manage") && report && (
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => {
                  setSaveForm({
                    name: report.name,
                    description: report.description || "",
                  });
                  setSaveOpen(true);
                }}
              >
                <HiOutlineBookmark className="w-4 h-4" /> Save
              </button>
            )}
            {hasPermission("reports.export") && report && (
              <button type="button" className={buttonSecondary} onClick={handleExport}>
                <HiOutlineDownload className="w-4 h-4" /> Export CSV
              </button>
            )}
          </>
        }
      />

      <Panel className="mb-6">
        <form onSubmit={run} className="p-4 flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium text-slate-600">
            Dataset
            <select
              className={`${inputClass} mt-1 w-auto min-w-[220px]`}
              value={form.dataset}
              onChange={(event) => {
                const next = datasets.find((entry) => entry.key === event.target.value);
                setForm((prev) => ({
                  ...prev,
                  dataset: event.target.value,
                  dimension: next?.dimensions[0]?.key || "",
                }));
              }}
            >
              {datasets.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-slate-600">
            Group by
            <select
              className={`${inputClass} mt-1 w-auto`}
              value={form.dimension}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, dimension: event.target.value }))
              }
            >
              {(selected?.dimensions || []).map((dimension) => (
                <option key={dimension.key} value={dimension.key}>
                  {dimension.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-slate-600">
            Period
            <select
              className={`${inputClass} mt-1 w-auto`}
              value={form.range}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, range: event.target.value }))
              }
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {form.range === "CUSTOM" && (
            <>
              <label className="text-xs font-medium text-slate-600">
                From
                <input
                  type="date"
                  className={`${inputClass} mt-1 w-auto`}
                  value={form.startDate}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, startDate: event.target.value }))
                  }
                />
              </label>
              <label className="text-xs font-medium text-slate-600">
                To
                <input
                  type="date"
                  className={`${inputClass} mt-1 w-auto`}
                  value={form.endDate}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, endDate: event.target.value }))
                  }
                />
              </label>
            </>
          )}

          <button type="submit" className={buttonPrimary} disabled={loading}>
            <HiOutlinePlay className="w-4 h-4" />
            {loading ? "Building…" : "Run report"}
          </button>
        </form>
      </Panel>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {report ? (
        <>
          <p className="text-xs text-slate-500 mb-4">
            {report.name} • {formatPeriod(report.period)}
          </p>
          <ReportRenderer report={report} />
        </>
      ) : (
        !loading && (
          <Panel>
            <p className="p-6 text-sm text-slate-500">
              Choose a dataset and grouping, then run the report. Only datasets your role
              can read are listed.
            </p>
          </Panel>
        )
      )}

      <Modal
        open={saveOpen}
        title="Save custom report"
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
              form="save-custom-form"
              className={buttonPrimary}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save report"}
            </button>
          </>
        }
      >
        <form id="save-custom-form" onSubmit={handleSave} className="space-y-4">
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
        </form>
      </Modal>
    </div>
  );
}
