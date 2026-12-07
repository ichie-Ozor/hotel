import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { securityService } from "../../services/security/securityService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Badge,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonSecondary,
  buttonDanger,
  confirmAction,
} from "./components/UI";

const browserLabel = (userAgent = "") => {
  if (/Edg\//.test(userAgent)) return "Edge";
  if (/Chrome\//.test(userAgent)) return "Chrome";
  if (/Firefox\//.test(userAgent)) return "Firefox";
  if (/Safari\//.test(userAgent)) return "Safari";
  return "Unknown browser";
};

const platformLabel = (userAgent = "") => {
  if (/Windows/.test(userAgent)) return "Windows";
  if (/Android/.test(userAgent)) return "Android";
  if (/iPhone|iPad/.test(userAgent)) return "iOS";
  if (/Mac OS X/.test(userAgent)) return "macOS";
  if (/Linux/.test(userAgent)) return "Linux";
  return "Unknown device";
};

export default function Sessions() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("ACTIVE");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await securityService.getSessions({
        page,
        limit: 20,
        status,
        q,
      });
      setData(res.data.data);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load sessions"));
    } finally {
      setLoading(false);
    }
  }, [page, status, q]);

  useEffect(() => {
    load();
  }, [load]);

  const revoke = async (session) => {
    const name =
      `${session.userId?.firstName || ""} ${session.userId?.lastName || ""}`.trim() ||
      session.userId?.email;
    if (!confirmAction(`Revoke the session for ${name}?`)) return;
    try {
      await securityService.revokeSession(session._id, "Revoked by administrator");
      toast.success("Session revoked");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Sessions & devices"
        subtitle="Every active sign-in with its device, address and last activity"
        actions={
          <button className={buttonSecondary} onClick={load}>
            Refresh
          </button>
        }
      />

      <Panel className="mb-4">
        <div className="p-3 flex flex-col md:flex-row gap-2">
          <input
            className={`${inputClass} md:w-72`}
            placeholder="Search IP or device"
            value={q}
            onChange={(event) => {
              setPage(1);
              setQ(event.target.value);
            }}
          />
          <select
            className={`${inputClass} md:w-44`}
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          >
            <option value="ACTIVE">Active</option>
            <option value="REVOKED">Revoked</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>User</th>
                <th className={thClass}>Device</th>
                <th className={thClass}>IP</th>
                <th className={thClass}>Signed in</th>
                <th className={thClass}>Last activity</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={7} message="Loading sessions…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={7} message="No sessions match this filter." />
              ) : (
                data.records.map((session) => (
                  <tr key={session._id} className="hover:bg-slate-50">
                    <td className={tdClass}>
                      <div className="font-medium text-slate-800">
                        {session.userId?.firstName} {session.userId?.lastName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {session.userId?.email} • {session.userId?.role}
                      </div>
                    </td>
                    <td className={tdClass}>
                      <div>{browserLabel(session.userAgent)}</div>
                      <div className="text-[11px] text-slate-400">
                        {platformLabel(session.userAgent)}
                      </div>
                    </td>
                    <td className={tdClass}>{session.ipAddress || "—"}</td>
                    <td className={tdClass}>
                      {new Date(session.loginAt).toLocaleString("en-NG")}
                    </td>
                    <td className={tdClass}>
                      {new Date(session.lastActivityAt).toLocaleString("en-NG")}
                    </td>
                    <td className={tdClass}>
                      <Badge value={session.status} />
                    </td>
                    <td className={tdClass}>
                      {session.status === "ACTIVE" ? (
                        <button className={buttonDanger} onClick={() => revoke(session)}>
                          Revoke
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {session.revokeReason || "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </Panel>
    </div>
  );
}
