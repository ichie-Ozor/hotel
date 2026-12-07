import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { HiOutlineDownload, HiOutlinePlay, HiOutlineTrash } from "react-icons/hi";
import { reportService } from "../../services/reports/reportService";
import { downloadFile, errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
  confirmAction,
} from "../security/components/UI";
import { ReportRenderer } from "./components/ReportRenderer";
import { formatDateTime, formatPeriod } from "./format";
import { useAuth } from "../../context/AuthContext";

export default function SavedReports() {
  const { hasPermission } = useAuth();
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [runningId, setRunningId] = useState(null);
  const [result, setResult] = useState(null);

  const load = (nextPage = page) => {
    setLoading(true);
    reportService
      .getSaved({ page: nextPage, limit: 20 })
      .then((res) => {
        setRecords(res.data.data.records || []);
        setPagination(res.data.data.pagination);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load saved reports")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const run = async (record) => {
    setRunningId(record._id);
    try {
      const res = await reportService.runSaved(record._id);
      setResult(res.data.data);
      toast.success(`${record.name} generated`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not run the saved report"));
    } finally {
      setRunningId(null);
    }
  };

  const remove = async (record) => {
    if (!confirmAction(`Delete the saved report "${record.name}"?`)) return;
    try {
      await reportService.deleteSaved(record._id);
      toast.success("Saved report deleted");
      load(page);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the saved report"));
    }
  };

  const downloadSnapshot = async () => {
    try {
      await downloadFile(
        reportService.runDownloadUrl(result.runId),
        `${result.report.name.replace(/[^a-z0-9.-]+/gi, "-")}.csv`,
      );
    } catch (err) {
      toast.error(errorMessage(err, "Snapshot download failed"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Saved reports"
        subtitle="Re-open a report with the period it was saved with, or archive a snapshot"
        actions={
          <Link to="/reports/catalog" className={buttonSecondary}>
            Browse library
          </Link>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Name</th>
                <th className={thClass}>Report</th>
                <th className={thClass}>Module</th>
                <th className={thClass}>Last run</th>
                <th className={thClass}>Runs</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Loading saved reports…
                  </td>
                </tr>
              ) : !records.length ? (
                <EmptyRow colSpan={6} message="No saved reports yet." />
              ) : (
                records.map((record) => (
                  <tr key={record._id}>
                    <td className={tdClass}>
                      <p className="font-medium text-slate-800">{record.name}</p>
                      {record.description && (
                        <p className="text-[11px] text-slate-400">{record.description}</p>
                      )}
                    </td>
                    <td className={tdClass}>{record.reportKey}</td>
                    <td className={tdClass}>{record.module}</td>
                    <td className={tdClass}>{formatDateTime(record.lastRunAt)}</td>
                    <td className={tdClass}>{record.runCount || 0}</td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={buttonPrimary}
                          onClick={() => run(record)}
                          disabled={runningId === record._id}
                        >
                          <HiOutlinePlay className="w-3.5 h-3.5" />
                          {runningId === record._id ? "Running…" : "Run"}
                        </button>
                        {hasPermission("reports.saved.manage") && (
                          <button
                            type="button"
                            className={buttonDanger}
                            onClick={() => remove(record)}
                          >
                            <HiOutlineTrash className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onChange={setPage} />
      </Panel>

      {result?.report && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-semibold text-slate-800">{result.report.name}</h2>
              <p className="text-xs text-slate-500">
                {formatPeriod(result.report.period)} • snapshot archived
              </p>
            </div>
            {hasPermission("reports.export") && (
              <button
                type="button"
                className={buttonSecondary}
                onClick={downloadSnapshot}
              >
                <HiOutlineDownload className="w-4 h-4" /> Download snapshot
              </button>
            )}
          </div>
          <ReportRenderer report={result.report} />
        </>
      )}
    </div>
  );
}
