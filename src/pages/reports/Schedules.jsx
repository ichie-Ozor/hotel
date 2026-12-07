import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  HiOutlineDownload,
  HiOutlinePlay,
  HiOutlinePlus,
  HiOutlineTrash,
} from "react-icons/hi";
import { reportService } from "../../services/reports/reportService";
import { downloadFile, errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Modal,
  Badge,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
  confirmAction,
} from "../security/components/UI";
import { formatDateTime } from "./format";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const emptyForm = {
  name: "",
  reportKey: "",
  frequency: "WEEKLY",
  dayOfWeek: 1,
  dayOfMonth: 1,
  timeOfDay: "06:00",
  isActive: true,
};

const frequencyLabel = (schedule) => {
  if (schedule.frequency === "DAILY") return `Daily at ${schedule.timeOfDay}`;
  if (schedule.frequency === "WEEKLY") {
    return `Weekly on ${DAYS[schedule.dayOfWeek] || "Monday"} at ${schedule.timeOfDay}`;
  }
  return `Monthly on day ${schedule.dayOfMonth} at ${schedule.timeOfDay}`;
};

export default function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [schedulePagination, setSchedulePagination] = useState(null);
  const [page, setPage] = useState(1);
  const [runs, setRuns] = useState([]);
  const [runPagination, setRunPagination] = useState(null);
  const [runPage, setRunPage] = useState(1);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadSchedules = (nextPage = page) => {
    return reportService
      .getSchedules({ page: nextPage, limit: 20 })
      .then((res) => {
        setSchedules(res.data.data.records || []);
        setSchedulePagination(res.data.data.pagination);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load schedules")));
  };

  const loadRuns = (nextPage = runPage) => {
    return reportService
      .getRuns({ page: nextPage, limit: 20 })
      .then((res) => {
        setRuns(res.data.data.records || []);
        setRunPagination(res.data.data.pagination);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load snapshots")));
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([
      reportService
        .getCatalog()
        .then((res) => setCatalog(res.data.data.catalog || []))
        .catch(() => setCatalog([])),
      loadSchedules(page),
      loadRuns(runPage),
    ]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, runPage]);

  useEffect(() => {
    if (!form.reportKey && catalog.length) {
      setForm((prev) => ({ ...prev, reportKey: catalog[0].key }));
    }
  }, [catalog, form.reportKey]);

  const create = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await reportService.createSchedule({
        name: form.name,
        reportKey: form.reportKey,
        frequency: form.frequency,
        dayOfWeek: Number(form.dayOfWeek),
        dayOfMonth: Number(form.dayOfMonth),
        timeOfDay: form.timeOfDay,
        isActive: form.isActive,
        filters: { range: "LAST_30" },
      });
      toast.success("Schedule created");
      setModalOpen(false);
      setForm({ ...emptyForm, reportKey: catalog[0]?.key || "" });
      loadSchedules(1);
      setPage(1);
    } catch (err) {
      toast.error(errorMessage(err, "Could not create the schedule"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (schedule) => {
    try {
      await reportService.setScheduleStatus(schedule._id, !schedule.isActive);
      toast.success(schedule.isActive ? "Schedule paused" : "Schedule enabled");
      loadSchedules(page);
    } catch (err) {
      toast.error(errorMessage(err, "Could not update the schedule"));
    }
  };

  const runNow = async (schedule) => {
    try {
      await reportService.runSchedule(schedule._id);
      toast.success(`${schedule.name} generated`);
      loadSchedules(page);
      loadRuns(1);
      setRunPage(1);
    } catch (err) {
      toast.error(errorMessage(err, "Schedule run failed"));
    }
  };

  const remove = async (schedule) => {
    if (!confirmAction(`Delete the schedule "${schedule.name}"?`)) return;
    try {
      await reportService.deleteSchedule(schedule._id);
      toast.success("Schedule deleted");
      loadSchedules(page);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the schedule"));
    }
  };

  const download = async (run) => {
    try {
      await downloadFile(
        reportService.runDownloadUrl(run._id),
        `${(run.reportName || run.reportKey).replace(/[^a-z0-9.-]+/gi, "-")}.csv`,
      );
    } catch (err) {
      toast.error(errorMessage(err, "Download failed"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Schedules and snapshots"
        subtitle="Recurring reports are generated in the background and archived here for download"
        actions={
          <button
            type="button"
            className={buttonPrimary}
            onClick={() => setModalOpen(true)}
            disabled={!catalog.length}
          >
            <HiOutlinePlus className="w-4 h-4" /> New schedule
          </button>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel className="mb-6">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-sm">Schedules</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Name</th>
                <th className={thClass}>Report</th>
                <th className={thClass}>Cadence</th>
                <th className={thClass}>Next run</th>
                <th className={thClass}>Last result</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Loading schedules…
                  </td>
                </tr>
              ) : !schedules.length ? (
                <EmptyRow colSpan={6} message="No schedules created yet." />
              ) : (
                schedules.map((schedule) => (
                  <tr key={schedule._id}>
                    <td className={tdClass}>
                      <p className="font-medium text-slate-800">{schedule.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {schedule.isActive ? "Active" : "Paused"}
                      </p>
                    </td>
                    <td className={tdClass}>
                      {catalog.find((entry) => entry.key === schedule.reportKey)?.name ||
                        schedule.reportKey}
                    </td>
                    <td className={tdClass}>{frequencyLabel(schedule)}</td>
                    <td className={tdClass}>
                      {schedule.isActive ? formatDateTime(schedule.nextRunAt) : "—"}
                    </td>
                    <td className={tdClass}>
                      {schedule.lastStatus ? (
                        <>
                          <Badge value={schedule.lastStatus} />
                          <p className="text-[11px] text-slate-400 mt-1">
                            {formatDateTime(schedule.lastRunAt)}
                          </p>
                          {schedule.lastError && (
                            <p className="text-[11px] text-rose-600 mt-1 max-w-[220px]">
                              {schedule.lastError}
                            </p>
                          )}
                        </>
                      ) : (
                        "Never run"
                      )}
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => runNow(schedule)}
                        >
                          <HiOutlinePlay className="w-3.5 h-3.5" /> Run now
                        </button>
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => toggle(schedule)}
                        >
                          {schedule.isActive ? "Pause" : "Resume"}
                        </button>
                        <button
                          type="button"
                          className={buttonDanger}
                          onClick={() => remove(schedule)}
                        >
                          <HiOutlineTrash className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={schedulePagination} onChange={setPage} />
      </Panel>

      <Panel>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800 text-sm">Report snapshots</h2>
          <span className="text-[11px] text-slate-400">Archived for 90 days</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Report</th>
                <th className={thClass}>Period</th>
                <th className={thClass}>Rows</th>
                <th className={thClass}>Generated</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!runs.length ? (
                <EmptyRow colSpan={6} message="No snapshots generated yet." />
              ) : (
                runs.map((run) => (
                  <tr key={run._id}>
                    <td className={tdClass}>{run.reportName || run.reportKey}</td>
                    <td className={tdClass}>
                      {run.period?.start
                        ? `${new Date(run.period.start).toLocaleDateString("en-NG")} – ${new Date(
                            run.period.end,
                          ).toLocaleDateString("en-NG")}`
                        : "—"}
                    </td>
                    <td className={tdClass}>{run.rowCount || 0}</td>
                    <td className={tdClass}>{formatDateTime(run.createdAt)}</td>
                    <td className={tdClass}>
                      <Badge value={run.status} />
                      {run.error && (
                        <p className="text-[11px] text-rose-600 mt-1 max-w-[220px]">
                          {run.error}
                        </p>
                      )}
                    </td>
                    <td className={tdClass}>
                      {run.status === "SUCCESS" ? (
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => download(run)}
                        >
                          <HiOutlineDownload className="w-3.5 h-3.5" /> CSV
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={runPagination} onChange={setRunPage} />
      </Panel>

      <Modal
        open={modalOpen}
        title="New report schedule"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="schedule-form"
              className={buttonPrimary}
              disabled={saving}
            >
              {saving ? "Saving…" : "Create schedule"}
            </button>
          </>
        }
      >
        <form id="schedule-form" onSubmit={create} className="space-y-4">
          <label className="block text-xs font-medium text-slate-600">
            Name
            <input
              className={`${inputClass} mt-1`}
              value={form.name}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, name: event.target.value }))
              }
              required
              maxLength={120}
            />
          </label>
          <label className="block text-xs font-medium text-slate-600">
            Report
            <select
              className={`${inputClass} mt-1`}
              value={form.reportKey}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, reportKey: event.target.value }))
              }
            >
              {catalog.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-600">
              Frequency
              <select
                className={`${inputClass} mt-1`}
                value={form.frequency}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, frequency: event.target.value }))
                }
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Time (24h)
              <input
                type="time"
                className={`${inputClass} mt-1`}
                value={form.timeOfDay}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, timeOfDay: event.target.value }))
                }
                required
              />
            </label>
            {form.frequency === "WEEKLY" && (
              <label className="block text-xs font-medium text-slate-600">
                Day of week
                <select
                  className={`${inputClass} mt-1`}
                  value={form.dayOfWeek}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, dayOfWeek: event.target.value }))
                  }
                >
                  {DAYS.map((day, index) => (
                    <option key={day} value={index}>
                      {day}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {form.frequency === "MONTHLY" && (
              <label className="block text-xs font-medium text-slate-600">
                Day of month
                <input
                  type="number"
                  min={1}
                  max={28}
                  className={`${inputClass} mt-1`}
                  value={form.dayOfMonth}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, dayOfMonth: event.target.value }))
                  }
                />
              </label>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, isActive: event.target.checked }))
              }
            />
            Start running immediately
          </label>
          <p className="text-[11px] text-slate-400">
            Snapshots are generated inside the application every few minutes when a schedule
            is due, and are downloadable from the table below. No email provider is
            configured, so nothing is emailed.
          </p>
        </form>
      </Modal>
    </div>
  );
}
