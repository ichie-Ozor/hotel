import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { HiOutlineCheck, HiOutlineTrash, HiOutlineExternalLink } from "react-icons/hi";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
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
  buttonPrimary,
  buttonSecondary,
  confirmAction,
} from "../security/components/UI";

const CATEGORIES = [
  "APPROVALS",
  "FINANCE",
  "INVENTORY",
  "RECEPTION",
  "SECURITY",
  "REPORTS",
  "SYSTEM",
];

const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

export default function Notifications() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ status: "unread", category: "", q: "" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState("");

  const load = useCallback(
    (nextPage = page) => {
      setLoading(true);
      setError("");
      hotelAdminService
        .getNotifications({ ...filters, page: nextPage, limit: 25 })
        .then((res) => {
          setData(res.data.data);
          setPage(nextPage);
        })
        .catch((err) => setError(errorMessage(err, "Failed to load notifications")))
        .finally(() => setLoading(false));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters],
  );

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRead = async (row) => {
    setBusy(row._id);
    try {
      await hotelAdminService.markNotificationRead(row._id);
      load(page);
    } catch (err) {
      toast.error(errorMessage(err, "Could not mark the notification read"));
    } finally {
      setBusy("");
    }
  };

  const handleDismiss = async (row) => {
    if (!confirmAction("Dismiss this notification for yourself?")) return;
    setBusy(row._id);
    try {
      await hotelAdminService.dismissNotification(row._id);
      toast.success("Notification dismissed");
      load(page);
    } catch (err) {
      toast.error(errorMessage(err, "Could not dismiss the notification"));
    } finally {
      setBusy("");
    }
  };

  const handleReadAll = async () => {
    try {
      const res = await hotelAdminService.markAllNotificationsRead();
      toast.success(`${res.data.data?.updated || 0} notification(s) marked read`);
      load(page);
    } catch (err) {
      toast.error(errorMessage(err, "Could not mark notifications read"));
    }
  };

  const records = data?.records || [];

  return (
    <div>
      <PageHeader
        title="Notification Centre"
        subtitle="Approval, finance and security alerts addressed to you"
        actions={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => navigate("/hotel-admin/notifications/preferences")}
            >
              Preferences
            </button>
            <button type="button" className={buttonPrimary} onClick={handleReadAll}>
              <HiOutlineCheck className="w-4 h-4" /> Mark all read
            </button>
          </>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-slate-600">
          Status
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.status}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, status: event.target.value }))
            }
          >
            <option value="unread">Unread</option>
            <option value="read">Read</option>
            <option value="">All</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Category
          <select
            className={`${inputClass} mt-1 w-auto`}
            value={filters.category}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, category: event.target.value }))
            }
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600 flex-1 min-w-[180px]">
          Search
          <input
            className={`${inputClass} mt-1`}
            placeholder="Title, message or type"
            value={filters.q}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, q: event.target.value }))
            }
          />
        </label>
        <button
          type="button"
          className={buttonPrimary}
          onClick={() => load(1)}
          disabled={loading}
        >
          {loading ? "Loading…" : "Apply"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 mb-6">
          {error}
        </div>
      )}

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Notification</th>
                <th className={thClass}>Category</th>
                <th className={thClass}>Severity</th>
                <th className={thClass}>Received</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!records.length ? (
                <EmptyRow colSpan={5} message="No notifications match this filter." />
              ) : (
                records.map((row) => (
                  <tr key={row._id} className={row.read ? "" : "bg-primary-50/40"}>
                    <td className={tdClass}>
                      <p className="font-semibold text-slate-800">{row.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{row.message}</p>
                      {row.link && (
                        <button
                          type="button"
                          onClick={() => navigate(row.link)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary-700 hover:text-primary-800"
                        >
                          Open <HiOutlineExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                    <td className={tdClass}>
                      <Badge value={row.category} />
                    </td>
                    <td className={tdClass}>
                      <Badge value={row.severity} />
                    </td>
                    <td className={tdClass}>{formatDateTime(row.createdAt)}</td>
                    <td className={tdClass}>
                      <div className="flex gap-2">
                        {!row.read && (
                          <button
                            type="button"
                            className={buttonSecondary}
                            onClick={() => handleRead(row)}
                            disabled={busy === row._id}
                          >
                            <HiOutlineCheck className="w-4 h-4" /> Read
                          </button>
                        )}
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => handleDismiss(row)}
                          disabled={busy === row._id}
                        >
                          <HiOutlineTrash className="w-4 h-4" /> Dismiss
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data?.pagination} onChange={(next) => load(next)} />
      </Panel>
    </div>
  );
}
