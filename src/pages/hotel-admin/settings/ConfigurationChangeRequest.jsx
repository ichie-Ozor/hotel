import { Link } from "react-router-dom";
import { Panel, Badge, EmptyRow, thClass, tdClass } from "../../security/components/UI";

export default function ConfigurationChangeRequest({
  changes,
  departmentId,
  canApprove,
  currentUserId,
  onWithdraw,
}) {
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">
            Pending change requests
          </h3>
          <p className="text-[11px] text-slate-500">
            A requested change never touches the department until it is approved.
          </p>
        </div>
        {canApprove && (
          <Link
            to="/hotel-admin/config-approvals"
            className="text-xs font-semibold text-primary-600 hover:text-primary-700"
          >
            Open the approval queue →
          </Link>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className={thClass}>Reference</th>
              <th className={thClass}>Requested</th>
              <th className={thClass}>Changes</th>
              <th className={thClass}>Reason</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!(changes || []).length ? (
              <EmptyRow colSpan={6} message="No pending change requests." />
            ) : (
              changes.map((change) => (
                <tr key={change._id}>
                  <td className={tdClass}>
                    <p className="font-medium text-slate-800">{change.reference}</p>
                    <p className="text-[11px] text-slate-500">
                      {change.requestedByName || "—"}
                    </p>
                  </td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    {new Date(change.createdAt).toLocaleString()}
                  </td>
                  <td className={`${tdClass} text-xs`}>
                    {(change.changes || [])
                      .map((item) => `${item.label}: ${item.from} → ${item.to}`)
                      .join(" · ")}
                  </td>
                  <td className={`${tdClass} text-xs`}>{change.reason}</td>
                  <td className={tdClass}>
                    <Badge value={change.status} />
                  </td>
                  <td className={tdClass}>
                    {String(change.requestedBy?._id || change.requestedBy) ===
                    String(currentUserId) ? (
                      <button
                        type="button"
                        className="text-xs font-medium text-slate-600 hover:text-rose-700"
                        onClick={() => onWithdraw(change)}
                      >
                        Withdraw
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="px-4 py-3 text-[11px] text-slate-500">
        Sensitive settings such as service charges, tax rules and approval limits
        follow the level the administrator delegated. Department{" "}
        {departmentId ? "managers" : "staff"} cannot override them directly.
      </p>
    </Panel>
  );
}
