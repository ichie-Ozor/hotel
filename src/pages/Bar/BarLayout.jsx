import React, { useState } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard,
  Martini,
  Wine,
  ClipboardList,
  UtensilsCrossed,
  BookOpen,
  Boxes,
  Truck,
  Trash2,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Tags,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useBarSocket } from "../../utils/useBarSocket";

const NAV_GROUPS = [
  {
    label: "Overview",
    links: [
      { name: "Dashboard", path: "/bar/dashboard", icon: LayoutDashboard },
      { name: "Bar POS", path: "/bar/pos", icon: Martini },
      { name: "Orders", path: "/bar/orders", icon: ClipboardList },
    ],
  },
  {
    label: "Catalogue",
    links: [
      { name: "Beverages", path: "/bar/menu", icon: Wine },
      { name: "Categories", path: "/bar/categories", icon: Tags },
      { name: "Recipes", path: "/bar/recipes", icon: BookOpen },
    ],
  },
  {
    label: "Bar Floor",
    links: [
      { name: "Counters", path: "/bar/counters", icon: UtensilsCrossed },
      { name: "Staff", path: "/bar/staff", icon: Users },
    ],
  },
  {
    label: "Inventory",
    links: [
      { name: "Stock", path: "/bar/stock", icon: Boxes },
      { name: "Stock Requests", path: "/bar/stock-requests", icon: Truck },
      { name: "Wastage", path: "/bar/wastage", icon: Trash2 },
      {
        name: "Department Inventory",
        path: "/inventory/departments",
        icon: Boxes,
        permission: "inventory.departments.view",
      },
    ],
  },
  {
    label: "Insights",
    links: [
      { name: "Reports", path: "/bar/reports", icon: BarChart3 },
      {
        name: "Settings",
        path: "/bar/settings",
        icon: Settings,
        permission: "bar.settings.manage",
      },
    ],
  },
];

export default function BarLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [liveEvent, setLiveEvent] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, hasPermission } = useAuth();
  const { connected } = useBarSocket((event) => {
    if (event.startsWith("bar:order")) {
      setLiveEvent(event.replace("bar:", "").replaceAll("-", " "));
      setTimeout(() => setLiveEvent(null), 2600);
    }
  });

  const displayName =
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
    user?.email ||
    "Bar Staff";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isActive = (path) =>
    location.pathname === path ||
    (path !== "/bar/dashboard" && location.pathname.startsWith(`${path}/`));

  return (
    <div className="flex h-screen bg-slate-100 text-slate-800 overflow-hidden">
      <motion.aside
        animate={{ width: sidebarOpen ? 260 : 78 }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className="bg-slate-950 text-slate-300 flex flex-col border-r border-slate-800 shrink-0"
      >
        <div className="h-16 flex items-center gap-3 px-4 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center font-black text-lg shrink-0">
            B
          </div>
          <AnimatePresence initial={false}>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="leading-tight"
              >
                <p className="text-sm font-bold text-white tracking-wide">
                  The Bar
                </p>
                <p className="text-[11px] text-amber-400/90 uppercase tracking-widest">
                  Bar Department
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {sidebarOpen && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.links
                  .filter(
                    (link) =>
                      !link.permission || hasPermission(link.permission),
                  )
                  .map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <NavLink
                      key={link.path}
                      to={link.path}
                      className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                        active
                          ? "text-slate-950 font-semibold"
                          : "text-slate-400 hover:bg-slate-900 hover:text-white"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="bar-nav-active"
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500"
                          transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        />
                      )}
                      <Icon size={18} className="relative z-10 shrink-0" />
                      {sidebarOpen && (
                        <span className="relative z-10 truncate">{link.name}</span>
                      )}
                    </NavLink>
                  );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-2 border-t border-slate-800">
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-rose-950/60 hover:text-rose-300 w-full text-sm text-slate-400"
          >
            <LogOut size={18} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </motion.aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 shadow-sm z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((open) => !open)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">
                Bar Control Centre
              </p>
              <p className="text-[11px] text-slate-500">
                Live orders, stock and payments
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <AnimatePresence>
              {liveEvent && (
                <motion.span
                  initial={{ opacity: 0, y: -6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1.5 rounded-full"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  {liveEvent}
                </motion.span>
              )}
            </AnimatePresence>

            <span
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full border ${
                connected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-50 text-slate-500 border-slate-200"
              }`}
              title={connected ? "Live updates connected" : "Polling fallback active"}
            >
              {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
              <span className="hidden sm:inline">
                {connected ? "Live" : "Polling"}
              </span>
            </span>

            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-slate-800">{displayName}</p>
                <p className="text-[11px] text-slate-500">
                  {user?.barRole
                    ? String(user.barRole).replaceAll("_", " ")
                    : user?.role?.replaceAll("_", " ")}
                </p>
              </div>
              <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm border border-amber-200">
                {initials}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-slate-100 p-4 lg:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="max-w-[1600px] mx-auto"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
