import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { HiOutlineBell } from "react-icons/hi";
import { hotelAdminService } from "../../../services/hotelAdmin/hotelAdminService";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const POLL_MS = 60000;

const timeAgo = (value) => {
  if (!value) return "";
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};

/**
 * Unread badge for the administration header.
 *
 * The count is polled as a fallback and pushed ahead of time through the
 * `notification:new` socket event, which the server emits only to the rooms of
 * the resolved recipients. Nothing here decides who may see a notification —
 * the list endpoint is already scoped to the signed-in account.
 */
export default function NotificationBell() {
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef(null);

  const refreshCount = useCallback(() => {
    hotelAdminService
      .getNotificationSummary()
      .then((res) => setUnread(res.data.data?.unread || 0))
      .catch(() => {});
  }, []);

  const loadRecent = useCallback(() => {
    setLoading(true);
    hotelAdminService
      .getNotifications({ status: "unread", limit: 6 })
      .then((res) => setItems(res.data.data?.records || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refreshCount();
    const timer = setInterval(refreshCount, POLL_MS);
    return () => clearInterval(timer);
  }, [refreshCount]);

  useEffect(() => {
    if (open) loadRecent();
  }, [open, loadRecent]);

  useEffect(() => {
    const stored = localStorage.getItem("hotel_user");
    if (!stored) return undefined;
    let token;
    try {
      token = JSON.parse(stored)?.token;
    } catch (error) {
      return undefined;
    }
    if (!token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 6000,
    });
    socket.on("notification:new", (payload) => {
      setUnread((prev) => prev + 1);
      setItems((prev) => [payload, ...prev].slice(0, 6));
    });
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const handleOpenItem = async (item) => {
    setOpen(false);
    setUnread((prev) => Math.max(0, prev - 1));
    setItems((prev) => prev.filter((row) => row._id !== item._id));
    hotelAdminService.markNotificationRead(item._id).catch(() => {});
    if (item.link) navigate(item.link);
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
      >
        <HiOutlineBell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-800">Notifications</p>
            <span className="text-[11px] text-slate-400">{unread} unread</span>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {loading && (
              <p className="px-4 py-6 text-xs text-slate-500 text-center">Loading…</p>
            )}
            {!loading && items.length === 0 && (
              <p className="px-4 py-6 text-xs text-slate-500 text-center">
                Nothing unread.
              </p>
            )}
            {!loading &&
              items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleOpenItem(item)}
                  className="w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-slate-50"
                >
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                    {item.message}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {item.category} • {timeAgo(item.createdAt)}
                  </p>
                </button>
              ))}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between">
            <Link
              to="/hotel-admin/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-primary-700 hover:text-primary-800"
            >
              Open notification centre
            </Link>
            <Link
              to="/hotel-admin/notifications/preferences"
              onClick={() => setOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-700"
            >
              Preferences
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
