import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { securityService } from "../../services/security/securityService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  StatCard,
  Badge,
  EmptyRow,
  thClass,
  tdClass,
} from "./components/UI";

const timeAgo = (value) => {
  if (!value) return "—";
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(value).toLocaleString("en-NG");
};

export default function SecurityDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    securityService
      .getDashboard()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load dashboard")))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return <div className="text-center py-12 text-slate-500">Loading security dashboard…</div>;
  if (error)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  const users = data?.users || {};
  const sessions = data?.sessions || {};
  const activity = data?.activity || {};

  return (
    <div>
      <PageHeader
        title="Security dashboard"
        subtitle="Accounts, sessions, permissions and audit activity"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Total users" value={users.total} />
        <StatCard label="Active" value={users.active} tone="emerald" />
        <StatCard label="Disabled / suspended" value={(users.disabled || 0) + (users.suspended || 0)} tone="amber" />
        <StatCard label="Locked out" value={users.locked} tone="rose" hint="Temporarily locked after failed logins" />
        <StatCard label="Active sessions" value={sessions.active} />
        <StatCard label="Signed-in users" value={sessions.uniqueUsers} />
        <StatCard label="Failed logins (7d)" value={activity.failedLoginsLast7Days} tone="rose" />
        <StatCard label="Audit entries (7d)" value={activity.auditEntriesLast7Days} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Audit activity by module (7 days)</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {!activity.auditByModule?.length ? (
              <p className="p-5 text-sm text-slate-500">No audit activity recorded yet.</p>
            ) : (
              activity.auditByModule.map((row) => {
                const max = Math.max(...activity.auditByModule.map((item) => item.count));
                return (
                  <div key={row._id} className="p-3 flex items-center gap-3">
                    <span className="w-28 text-xs font-medium text-slate-600 truncate">
                      {row._id}
                    </span>
                    <div className="flex-1 h-2 bg-slate-100 rounded">
                      <div
                        className="h-2 rounded bg-primary-500"
                        style={{ width: `${Math.max(6, (row.count / max) * 100)}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-xs font-semibold text-slate-700">
                      {row.count}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Security events by type (7 days)</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {!activity.eventsByType?.length ? (
              <p className="p-5 text-sm text-slate-500">No security events recorded yet.</p>
            ) : (
              activity.eventsByType.map((row) => (
                <div key={row._id} className="p-3 flex items-center justify-between text-sm">
                  <Badge value={row._id} />
                  <span className="font-semibold text-slate-700">{row.count}</span>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>

      <Panel>
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-sm">Recent critical activity</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>User</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Module</th>
                <th className={thClass}>Description</th>
                <th className={thClass}>Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!data?.alerts?.recentAudit?.length ? (
                <EmptyRow colSpan={6} message="Nothing critical recorded recently." />
              ) : (
                data.alerts.recentAudit.map((entry) => (
                  <tr key={entry._id}>
                    <td className={tdClass}>{timeAgo(entry.timestamp)}</td>
                    <td className={tdClass}>
                      {entry.userName ||
                        `${entry.userId?.firstName || ""} ${entry.userId?.lastName || ""}`.trim() ||
                        "System"}
                    </td>
                    <td className={tdClass}>{entry.action?.replace(/_/g, " ")}</td>
                    <td className={tdClass}>{entry.module}</td>
                    <td className={tdClass}>{entry.description}</td>
                    <td className={tdClass}>
                      <Badge value={entry.severity} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
