import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import { useAuth } from "../../context/AuthContext";
import {
  PageHeader,
  Panel,
  StatCard,
  Badge,
  Modal,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
} from "../security/components/UI";

const money = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

const when = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

const STATUS_OPTIONS = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"];

const EMPTY_FILTERS = {
  status: "PENDING",
  requestType: "",
  q: "",
  onlyMine: false,
  from: "",
  to: "",
};

export default function ApprovalCenter() {
  const { hasPermission } = useAuth();
  const canConfigure = hasPermission("security.approvals.manage");

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [comment, setComment] = useState("");
  const [decision, setDecision] = useState({ mode: "", comments: "" });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(
    async (nextPage = 1, nextFilters = filters) => {
      setLoading(true);
      setError("");
      try {
        const res = await hotelAdminService.getApprovals({
          ...nextFilters,
          onlyMine: nextFilters.onlyMine ? "true" : "",
          page: nextPage,
          limit: 25,
        });
        setData(res.data.data);
        setPage(nextPage);
      } catch (err) {
        setError(errorMessage(err, "Failed to load the approval queue"));
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    load(1, EMPTY_FILTERS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDetail = async (id) => {
    setDetail({ id });
    setDetailLoading(true);
    setDetailError("");
    setActionError("");
    setComment("");
    setDecision({ mode: "", comments: "" });
    try {
      const res = await hotelAdminService.getApproval(id);
      setDetail(res.data.data);
    } catch (err) {
      setDetailError(errorMessage(err, "Failed to load this request"));
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshDetail = async () => {
    if (!detail?.request?._id) return;
    const res = await hotelAdminService.getApproval(detail.request._id);
    setDetail(res.data.data);
  };

  const submitDecision = async () => {
    if (!detail?.request) return;
    setBusy(true);
    setActionError("");
    try {
      await hotelAdminService.decideApproval(detail.request._id, {
        decision: decision.mode,
        comments: decision.comments,
      });
      setDecision({ mode: "", comments: "" });
      await refreshDetail();
      await load(page);
    } catch (err) {
      setActionError(errorMessage(err, "The decision could not be recorded"));
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async () => {
    if (!detail?.request || comment.trim().length < 2) return;
    setBusy(true);
    setActionError("");
    try {
      await hotelAdminService.commentApproval(detail.request._id, comment.trim());
      setComment("");
      await refreshDetail();
    } catch (err) {
      setActionError(errorMessage(err, "The comment could not be added"));
    } finally {
      setBusy(false);
    }
  };

  const records = data?.records || [];
  const summary = data?.summary || {};
  const types = data?.types || [];

  const typeOptions = useMemo(
    () => types.filter((type) => type.canView || type.canAct !== undefined),
    [types],
  );

  const request = detail?.request;
  const history = detail?.history || [];

  const levelProgress = useMemo(() => {
    const approved = {};
    history
      .filter((entry) => entry.action === "APPROVED" && entry.level)
      .forEach((entry) => {
        approved[entry.level] = entry;
      });
    return approved;
  }, [history]);

  const submitted = (event) => {
    event.preventDefault();
    load(1);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    load(1, EMPTY_FILTERS);
  };

  return (
    <div>
      <PageHeader
        title="Approval centre"
        subtitle="Every document waiting for a decision, its current level and its complete trail"
        actions={
          <>
            {canConfigure && (
              <Link to="/hotel-admin/approvals/workflows" className={buttonSecondary}>
                Approval routes
              </Link>
            )}
            <button type="button" className={buttonSecondary} onClick={() => load(page)}>
              Refresh
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Pending" value={summary.pendingCount ?? 0} tone="amber" />
        <StatCard
          label="Pending value"
          value={money(summary.pendingAmount)}
          tone="indigo"
          hint="Sum of the documents in the queue"
        />
        <StatCard label="Approved today" value={summary.approvedToday ?? 0} tone="emerald" />
        <StatCard label="Rejected today" value={summary.rejectedToday ?? 0} tone="rose" />
      </div>

      <Panel className="mb-4">
        <form onSubmit={submitted} className="p-4 grid gap-3 md:grid-cols-5">
          <select
            className={inputClass}
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
          >
            <option value="">Any status</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={filters.requestType}
            onChange={(event) => setFilters({ ...filters, requestType: event.target.value })}
          >
            <option value="">Any type</option>
            {typeOptions.map((type) => (
              <option key={type.key} value={type.key}>
                {type.label}
              </option>
            ))}
          </select>
          <input
            className={inputClass}
            placeholder="Reference, description or requester"
            value={filters.q}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
          />
          <input
            type="date"
            className={inputClass}
            value={filters.from}
            onChange={(event) => setFilters({ ...filters, from: event.target.value })}
          />
          <input
            type="date"
            className={inputClass}
            value={filters.to}
            onChange={(event) => setFilters({ ...filters, to: event.target.value })}
          />
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={filters.onlyMine}
              onChange={(event) => setFilters({ ...filters, onlyMine: event.target.checked })}
            />
            Only my requests
          </label>
          <div className="flex items-center gap-2 md:col-span-4 justify-end">
            <button type="button" className={buttonSecondary} onClick={resetFilters}>
              Clear
            </button>
            <button type="submit" className={buttonPrimary} disabled={loading}>
              {loading ? "Loading…" : "Apply filters"}
            </button>
          </div>
        </form>
      </Panel>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className={thClass}>Document</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Requester</th>
                <th className={thClass}>Department</th>
                <th className={thClass}>Amount</th>
                <th className={thClass}>Level</th>
                <th className={thClass}>Submitted</th>
                <th className={thClass}>Status</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((row) => (
                <tr key={row._id} className="hover:bg-slate-50">
                  <td className={tdClass}>
                    <p className="font-semibold text-slate-800">{row.reference}</p>
                    <p className="text-xs text-slate-500 truncate max-w-[260px]">
                      {row.description || "—"}
                    </p>
                  </td>
                  <td className={tdClass}>{row.typeLabel}</td>
                  <td className={tdClass}>
                    {row.requesterName || "—"}
                    {row.isRequester && (
                      <span className="ml-2 text-[10px] uppercase text-indigo-600">you</span>
                    )}
                  </td>
                  <td className={tdClass}>{row.department || "—"}</td>
                  <td className={tdClass}>{money(row.amount)}</td>
                  <td className={tdClass}>
                    {row.currentLevel}/{row.totalLevels}
                  </td>
                  <td className={tdClass}>{when(row.submittedAt)}</td>
                  <td className={tdClass}>
                    <Badge value={row.status} />
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <button
                      type="button"
                      className={buttonSecondary}
                      onClick={() => openDetail(row._id)}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
              {!records.length && (
                <EmptyRow
                  colSpan={9}
                  message={loading ? "Loading approval queue…" : "No approval requests match these filters"}
                />
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data?.pagination} onChange={(next) => load(next)} />
      </Panel>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        wide
        title={request ? `${request.reference}` : "Approval request"}
        footer={
          request && request.canAct ? (
            <>
              <button
                type="button"
                className={buttonDanger}
                onClick={() => setDecision({ mode: "REJECTED", comments: "" })}
                disabled={busy}
              >
                Reject
              </button>
              <button
                type="button"
                className={buttonPrimary}
                onClick={() => setDecision({ mode: "APPROVED", comments: "" })}
                disabled={busy}
              >
                Approve
              </button>
            </>
          ) : (
            <button type="button" className={buttonSecondary} onClick={() => setDetail(null)}>
              Close
            </button>
          )
        }
      >
        {detailLoading && <p className="text-sm text-slate-500">Loading request…</p>}
        {detailError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
            {detailError}
          </div>
        )}

        {request && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={request.status} />
              <span className="text-xs text-slate-500">{request.typeLabel}</span>
              {request.escalated && (
                <span className="text-[11px] font-semibold uppercase text-rose-600">
                  escalated
                </span>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Requester</dt>
                <dd className="text-slate-800">{request.requesterName || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Amount</dt>
                <dd className="text-slate-800">
                  {money(request.amount)} {request.currency || ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Department</dt>
                <dd className="text-slate-800">{request.department || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Submitted</dt>
                <dd className="text-slate-800">{when(request.submittedAt)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Description</dt>
                <dd className="text-slate-800">{request.description || "—"}</dd>
              </div>
              {detail.source?.url && (
                <div className="col-span-2">
                  <dt className="text-xs text-slate-500">Source document</dt>
                  <dd>
                    <a
                      href={detail.source.url}
                      className="text-xs font-semibold text-primary-700 hover:underline"
                    >
                      Open in its module ({detail.source.status})
                    </a>
                  </dd>
                </div>
              )}
            </dl>

            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">
                Approval route
              </p>
              <ol className="space-y-2">
                {(request.levels || []).map((level) => {
                  const done = levelProgress[level.level];
                  const current = level.level === request.currentLevel && request.status === "PENDING";
                  return (
                    <li
                      key={level.level}
                      className={`rounded-lg border px-3 py-2 text-sm ${
                        current
                          ? "border-primary-300 bg-primary-50"
                          : done
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-800">
                          {level.level}. {level.name || `Level ${level.level}`}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {done
                            ? `Approved by ${done.actorName || "approver"}`
                            : current
                              ? "Awaiting decision"
                              : "Not reached"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        From {money(level.minAmount)}
                        {level.maxAmount !== null ? ` • limited to ${money(level.maxAmount)}` : ""}
                        {level.approverRoles?.length
                          ? ` • ${level.approverRoles.join(", ")}`
                          : ""}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>

            {!request.canAct && request.status === "PENDING" && request.reason && (
              <p className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600">
                {request.reason}
              </p>
            )}
            {request.isRequester && request.status === "PENDING" && (
              <p className="text-xs text-slate-500">
                You raised this request, so you cannot decide it.
              </p>
            )}

            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">
                Trail and comments
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {history.map((entry) => (
                  <div key={entry._id} className="rounded-lg border border-slate-100 px-3 py-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold uppercase tracking-wide">
                        {entry.action}
                        {entry.level ? ` • level ${entry.level}` : ""}
                      </span>
                      <span>{when(entry.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700">
                      {entry.comment || "—"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {entry.actorName || "System"}
                      {entry.actorRole ? ` • ${entry.actorRole}` : ""}
                    </p>
                  </div>
                ))}
                {!history.length && (
                  <p className="text-sm text-slate-500">No entries yet.</p>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                className={inputClass}
                placeholder="Add a comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
              <button
                type="button"
                className={buttonSecondary}
                onClick={submitComment}
                disabled={busy || comment.trim().length < 2}
              >
                Comment
              </button>
            </div>

            {decision.mode && (
              <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                <p className="text-sm font-semibold text-slate-800">
                  {decision.mode === "REJECTED" ? "Reject request" : "Approve request"}
                </p>
                <textarea
                  className={`${inputClass} h-20`}
                  placeholder={
                    decision.mode === "REJECTED"
                      ? "Reason (required, at least 5 characters)"
                      : "Comment (optional)"
                  }
                  value={decision.comments}
                  onChange={(event) =>
                    setDecision({ ...decision, comments: event.target.value })
                  }
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className={buttonSecondary}
                    onClick={() => setDecision({ mode: "", comments: "" })}
                    disabled={busy}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={decision.mode === "REJECTED" ? buttonDanger : buttonPrimary}
                    onClick={submitDecision}
                    disabled={busy || (decision.mode === "REJECTED" && decision.comments.trim().length < 5)}
                  >
                    {busy ? "Saving…" : `Confirm ${decision.mode.toLowerCase()}`}
                  </button>
                </div>
              </div>
            )}

            {actionError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
                {actionError}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
