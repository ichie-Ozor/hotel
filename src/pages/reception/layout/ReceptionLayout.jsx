import { useEffect, useRef, useState } from "react";
import {
  Outlet,
  NavLink,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import UserMenu from "../../../utils/UserMenu";
import GlobalSearch from "../../../components/GlobalSearch";
import { useAuth } from "../../../context/AuthContext";
import { notificationService } from "../../../services/reception/searchService";
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineCalendar,
  HiOutlineKey,
  HiOutlineLogin,
  HiOutlineLogout,
  HiOutlineUserGroup,
  HiOutlineTrendingUp,
  HiOutlineTrendingDown,
  HiOutlineClipboardList,
  HiOutlineCash,
  HiOutlineDocumentText,
  HiOutlineQuestionMarkCircle,
  HiOutlineUserCircle,
  HiOutlineBell,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineOfficeBuilding,
  HiOutlineCog,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
} from "react-icons/hi";

const NAV_GROUPS = [
  {
    label: "Main menu",
    items: [
      {
        path: "/reception/dashboard",
        name: "Dashboard",
        icon: HiOutlineHome,
        permission: "reception.view",
      },
      {
        path: "/reception/guests",
        name: "Guests",
        icon: HiOutlineUsers,
        permission: "reception.guest.view",
      },
      {
        path: "/reception/reservations",
        name: "Reservations",
        icon: HiOutlineCalendar,
        permission: "reception.view",
      },
      {
        path: "/reception/rooms",
        name: "Rooms",
        icon: HiOutlineKey,
        permission: "reception.view",
      },
    ],
  },
  {
    label: "Guest operations",
    items: [
      {
        path: "/reception/check-in",
        name: "Check In",
        icon: HiOutlineLogin,
        permission: "reception.checkin",
      },
      {
        path: "/reception/check-out",
        name: "Check Out",
        icon: HiOutlineLogout,
        permission: "reception.checkout",
      },
      {
        path: "/reception/current-guests",
        name: "Current Guests",
        icon: HiOutlineUserGroup,
        permission: "reception.view",
      },
      {
        path: "/reception/arrivals",
        name: "Today's Arrivals",
        icon: HiOutlineTrendingUp,
        permission: "reception.view",
      },
      {
        path: "/reception/departures",
        name: "Today's Departures",
        icon: HiOutlineTrendingDown,
        permission: "reception.view",
      },
    ],
  },
  {
    label: "Financial operations",
    items: [
      {
        path: "/reception/folios",
        name: "Guest Bills",
        icon: HiOutlineClipboardList,
        permission: "reception.view",
      },
      {
        path: "/reception/payments",
        name: "Payments",
        icon: HiOutlineCash,
        permission: "reception.view",
      },
      {
        path: "/reception/invoices",
        name: "Invoices & Receipts",
        icon: HiOutlineDocumentText,
        permission: "reception.view",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        path: "/inventory/departments",
        name: "Department Inventory",
        icon: HiOutlineClipboardList,
        permission: "inventory.departments.view",
      },
      {
        path: "/reception/settings",
        name: "Settings",
        icon: HiOutlineCog,
        permission: "reception.settings.manage",
      },
    ],
  },
];

const PAGE_TITLES = [
  ["/reception/dashboard", "Dashboard"],
  ["/reception/guests", "Guests"],
  ["/reception/reservations/new", "New reservation"],
  ["/reception/reservations", "Reservations"],
  ["/reception/rooms", "Rooms"],
  ["/reception/check-in", "Check in a guest"],
  ["/reception/check-out", "Check out a guest"],
  ["/reception/current-guests", "Current guests"],
  ["/reception/arrivals", "Today's arrivals"],
  ["/reception/departures", "Today's departures"],
  ["/reception/folios", "Guest bills"],
  ["/reception/payments", "Payments"],
  ["/reception/invoices", "Invoices & receipts"],
  ["/reception/activity", "Activity log"],
  ["/reception/settings", "Reception settings"],
  ["/reception/help", "Help"],
  ["/reception/profile", "My profile"],
];

const pageTitleFor = (pathname) => {
  const match = PAGE_TITLES.find(([path]) => pathname.startsWith(path));
  return match ? match[1] : "Reception";
};

function NavContent({ collapsed, onNavigate, hasPermission }) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((item) =>
          hasPermission(item.permission),
        );
        if (!items.length) return null;
        return (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={collapsed ? item.name : undefined}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[#C6A15B] text-white border-2 border-[#5f4612]"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    } ${collapsed ? "justify-center" : ""}`
                  }
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export default function ReceptionLayout() {
  const { user, hasPermission, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("reception_sidebar_collapsed") === "1",
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [clock, setClock] = useState(new Date());
  const [notifications, setNotifications] = useState([]);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = () =>
      notificationService
        .getNotifications()
        .then((res) => setNotifications(res.data.data || []))
        .catch(() => setNotifications([]));
    load();
    const timer = setInterval(load, 120000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handler = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("reception_sidebar_collapsed", next ? "1" : "0");
  };

  const notificationCount = notifications.reduce(
    (sum, note) => sum + (note.count || 0),
    0,
  );

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const employeeName =
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

  const handleLogout = () => {
    if (!window.confirm("Log out of the reception desk?")) return;
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:flex md:flex-col ${
          collapsed ? "w-20" : "w-64"
        } bg-olive-900 text-slate-200 h-screen sticky top-0 shrink-0`}
      >
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800">
          <span className="w-10 h-10 rounded-lg bg-[#C6A15B] text-white flex items-center justify-center shrink-0">
            <HiOutlineOfficeBuilding className="w-6 h-6" />
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-bold text-white leading-tight truncate">
                Hotel Reception
              </p>
              <p className="text-xs text-slate-400">Front desk workspace</p>
            </div>
          )}
        </div>

        <NavContent
          collapsed={collapsed}
          hasPermission={hasPermission}
          onNavigate={() => {}}
        />

        <div className="border-t border-slate-800 px-3 py-3 space-y-1">
          <Link
            to="/reception/help"
            title="Help"
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <HiOutlineQuestionMarkCircle className="w-5 h-5" />
            {!collapsed && "Help"}
          </Link>
          <Link
            to="/reception/profile"
            title="My profile"
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <HiOutlineUserCircle className="w-5 h-5" />
            {!collapsed && "My profile"}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-300 hover:bg-slate-800 hover:text-rose-200 ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <HiOutlineLogout className="w-5 h-5" />
            {!collapsed && "Log out"}
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Show menu labels" : "Hide menu labels"}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white ${
              collapsed ? "justify-center" : ""
            }`}
          >
            {collapsed ? (
              <HiOutlineChevronDoubleRight className="w-5 h-5" />
            ) : (
              <>
                <HiOutlineChevronDoubleLeft className="w-5 h-5" />
                Hide labels
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-40 md:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-olive-900 text-slate-200 flex flex-col md:hidden transform transition-transform ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#C6A15B] text-white flex items-center justify-center">
              <HiOutlineOfficeBuilding className="w-6 h-6" />
            </span>
            <div>
              <p className="font-bold text-white leading-tight">
                Hotel Reception
              </p>
              <p className="text-xs text-slate-400">Front desk workspace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
            className="p-2 text-slate-300 hover:text-white"
          >
            <HiOutlineX className="w-6 h-6" />
          </button>
        </div>
        <NavContent
          collapsed={false}
          hasPermission={hasPermission}
          onNavigate={() => setDrawerOpen(false)}
        />
        <div className="border-t border-slate-800 px-3 py-3 space-y-1">
          <Link
            to="/reception/help"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <HiOutlineQuestionMarkCircle className="w-5 h-5" /> Help
          </Link>
          <Link
            to="/reception/profile"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <HiOutlineUserCircle className="w-5 h-5" /> My profile
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-300 hover:bg-slate-800"
          >
            <HiOutlineLogout className="w-5 h-5" /> Log out
          </button>
        </div>
      </aside>

      {/* Content column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="px-4 md:px-6 py-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <HiOutlineMenu className="w-6 h-6" />
            </button>

            <div className="min-w-0 hidden sm:block">
              <h1 className="text-lg font-bold text-slate-900 truncate">
                {pageTitleFor(location.pathname)}
              </h1>
              <p className="text-xs text-slate-500">
                {clock.toLocaleDateString("en-NG", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
                {" · "}
                {clock.toLocaleTimeString("en-NG", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>

            <div className="flex-1 max-w-lg mx-auto hidden lg:block">
              <GlobalSearch />
            </div>

            <div className="flex items-center gap-1 ml-auto">
              {isAdmin && (
                <Link
                  to="/admin/users"
                  className="hidden lg:inline-flex px-3 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
                >
                  Admin
                </Link>
              )}

              <div className="relative" ref={bellRef}>
                <button
                  type="button"
                  onClick={() => setBellOpen((value) => !value)}
                  aria-label="Notifications"
                  className="relative p-2.5 rounded-lg text-slate-600 hover:bg-slate-100"
                >
                  <HiOutlineBell className="w-6 h-6" />
                  {notificationCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-5 h-5 px-1 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center">
                      {notificationCount > 9 ? "9+" : notificationCount}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50">
                    <div className="px-4 py-3 border-b border-slate-100 font-semibold text-slate-900">
                      Needs attention
                    </div>
                    {notifications.length === 0 ? (
                      <p className="px-4 py-4 text-sm text-slate-500">
                        Nothing needs attention right now.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                        {notifications.map((note) => (
                          <li key={note.type} className="px-4 py-3">
                            <p className="text-sm font-semibold text-slate-800">
                              {note.title}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {note.message}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="px-4 py-2 border-t border-slate-100">
                      <Link
                        to="/reception/dashboard"
                        onClick={() => setBellOpen(false)}
                        className="text-sm font-semibold text-primary-700"
                      >
                        Open dashboard
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <UserMenu />
            </div>
          </div>

          <div className="px-4 pb-3 lg:hidden">
            <GlobalSearch />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>

        {employeeName && (
          <p className="px-6 pb-4 text-xs text-slate-400">
            Signed in as {employeeName}
          </p>
        )}
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: "8px", background: "#0f172a", color: "#fff" },
        }}
      />
    </div>
  );
}
