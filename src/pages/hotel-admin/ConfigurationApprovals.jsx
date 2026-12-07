import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  PageHeader,
  Panel,
  Badge,
  inputClass,
  buttonSecondary,
} from "../security/components/UI";
import { departmentSettingsService } from "../../services/hotelAdmin/departmentSettingsService";
import { errorMessage } from "../../services/http";

const STATUSES = ["PENDING", "APPROVED", "REJECTED", "WITHDRAWN"];

export default function ConfigurationApprovals() {
  const [status, setStatus] = useState("PENDING");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = (nextStatus = status) => {
    setLoading(true);
    setError("");
    departmentSettingsService
      .listChanges({ status: nextStatus, limit: 50 })
      .then((response) => setData(response.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load change requests")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const decide = async (change, decision) => {
    if (decision === "REJECTED" && note.trim().length < 5) {
      toast.error("A rejection reason of at least 5 characters is required");
      return;
    }
    setBusy(true);
    try {
      const response = await departmentSettingsService.decideChange(change._id, {
        decision,
        ...(note.trim() ? { comments: note.trim() } : {}),
      });
      toast.success(response.data?.message || "Decision recorded");
      setExpanded("");
      setNote("");
      load(status);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to record the decision"));
    } finally {
      setBusy(false);
    }
  };

  const records = data?.records || [];

  return (
    <div>
      <PageHeader
        title="Configuration approvals"
        subtitle="Sensitive department setting changes waiting for a decision. Nothing is applied until you approve it."
        actions={
          <>
            <select
              className={`${inputClass} w-auto`}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {STATUSES.map((entry) => (
                <option key={entry} value={entry}>
                  {entry.charAt(0) + entry.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => load(status)}
            >
              Refresh
            </button>
          </>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel className="mb-4 p-3">
        <p className="text-xs text-slate-500">
          {data?.summary?.pending ?? 0} pending request
          {(data?.summary?.pending ?? 0) === 1 ? "" : "s"} visible to you.
          Approving applies the change and records it against your name; a
          rejection leaves the department untouched.
        </p>
      </Panel>

      <div className="space-y-3">
        {loading && !records.length && (
          <Panel className="p-6 text-sm text-slate-500">Loading requests…</Panel>
        )}
        {!loading && !records.length && (
          <Panel className="p-6 text-sm text-slate-500">
            No {status.toLowerCase()} change requests.
          </Panel>
        )}

        {records.map((change) => {
          const open = expanded === change._id;
          return (
            <Panel key={change._id}>
              <button
                type="button"
                onClick={() => {
                  setExpanded(open ? "" : change._id);
                  setNote("");
                }}
                className="w-full text-left px-4 py-3 hover:bg-slate-50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {change.reference} · {change.department?.name || "Department"}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {change.requestedByName || "Unknown"} ·{" "}
                      {new Date(change.createdAt).toLocaleString()} ·{" "}
                      {change.changes.length} setting
                      {change.changes.length === 1 ? "" : "s"}
                      {change.scope === "PROPERTY" ? " · property override" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge value={change.status} />
                    {change.status === "PENDING" && change.canDecide && (
                      <span className="text-[11px] font-semibold text-primary-700">
                        Awaiting your decision
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-2">{change.reason}</p>
              </button>

              {open && (
                <div className="border-t border-slate-100 p-4 space-y-3">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="text-slate-500 uppercase">
                        <tr>
                          <th className="text-left py-1.5">Setting</th>
                          <th className="text-left py-1.5">From</th>
                          <th className="text-left py-1.5">To</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {change.changes.map((item) => (
                          <tr key={item.path}>
                            <td className="py-1.5 text-slate-700">
                              {item.label}
                              <span className="block text-[10px] text-slate-400">
                                {item.path}
                              </span>
                            </td>
                            <td className="py-1.5 text-slate-500">
                              {Array.isArray(item.from)
                                ? item.from.join(", ")
                                : String(item.from ?? "—")}
                            </td>
                            <td className="py-1.5 font-medium text-slate-800">
                              {Array.isArray(item.to)
                                ? item.to.join(", ")
                                : String(item.to ?? "—")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {change.status === "PENDING" && change.canDecide && (
                    <>
                      <textarea
                        className={`${inputClass} min-h-[70px]`}
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder="Decision note (required when rejecting)"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
                          onClick={() => decide(change, "REJECTED")}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                          onClick={() => decide(change, "APPROVED")}
                        >
                          Approve and apply
                        </button>
                      </div>
                    </>
                  )}

                  {change.status === "PENDING" && !change.canDecide && (
                    <p className="text-xs text-amber-700">
                      {change.blockedReason}
                    </p>
                  )}

                  {change.status !== "PENDING" && (
                    <p className="text-xs text-slate-500">
                      {change.decidedByName
                        ? `Decided by ${change.decidedByName} on ${new Date(
                            change.decidedAt,
                          ).toLocaleString()}`
                        : "Closed"}
                      {change.decisionNote ? ` · ${change.decisionNote}` : ""}
                    </p>
                  )}
                </div>
              )}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
