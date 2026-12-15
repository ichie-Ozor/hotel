import React, { useState } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiOutlineChartBar,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
  HiOutlineClipboardList,
  HiOutlineCog,
  HiOutlineCube,
  HiOutlineDocumentReport,
  HiOutlineArrowLeft,
  HiOutlineFire,
  HiOutlineLogout,
  HiOutlineMenuAlt2,
  HiOutlinePresentationChartLine,
  HiOutlineRefresh,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
  HiOutlineTrash,
  HiOutlineUserGroup,
} from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { useKitchenSocket } from "../../utils/useKitchenSocket";

const NAV = [
  {
    name: "Dashboard",
    path: "/kitchen/dashboard",
    icon: HiOutlinePresentationChartLine,
    permissions: ["kitchen.dashboard.view"],
  },
  {
    name: "Kitchen Display",
    path: "/kitchen/kds",
    icon: HiOutlineFire,
    permissions: ["kitchen.orders.view"],
  },
  {
    name: "Orders",
    path: "/kitchen/orders",
    icon: HiOutlineClipboardList,
    permissions: ["kitchen.orders.view"],
  },
  {
    name: "Stations",
    path: "/kitchen/stations",
    icon: HiOutlineCube,
    permissions: ["kitchen.station.manage", "kitchen.stations.view"],
  },
  {
    name: "Staff",
    path: "/kitchen/staff",
    icon: HiOutlineUserGroup,
    permissions: [
      "kitchen.station.manage",
      "kitchen.staff.view",
      "kitchen.dashboard.view",
    ],
  },
  {
    name: "Menu",
    path: "/kitchen/menu",
    icon: HiOutlineMenuAlt2,
    permissions: ["kitchen.menu.view"],
  },
  {
    name: "Recipes",
    path: "/kitchen/recipes",
    icon: HiOutlineSparkles,
    permissions: ["kitchen.recipe.view"],
  },
  {
    name: "Ingredients",
    path: "/kitchen/ingredients",
    icon: HiOutlineRefresh,
    permissions: ["kitchen.ingredient.view"],
  },
  {
    name: "Stock Requests",
    path: "/kitchen/stock-requests",
    icon: HiOutlineCube,
    permissions: ["kitchen.ingredient.view", "kitchen.stock.request"],
  },
  {
    name: "Department Inventory",
    path: "/inventory/departments",
    icon: HiOutlineCube,
    permissions: ["inventory.departments.view"],
  },
  {
    name: "Production",
    path: "/kitchen/production",
    icon: HiOutlineChartBar,
    permissions: [
      "kitchen.recipe.view",
      "kitchen.reports.view",
      "kitchen.production.view",
    ],
  },
  {
    name: "Wastage",
    path: "/kitchen/wastage",
    icon: HiOutlineTrash,
    permissions: [
      "kitchen.waste.create",
      "kitchen.wastage.view",
      "kitchen.reports.view",
    ],
  },
  {
    name: "Quality Control",
    path: "/kitchen/quality-control",
    icon: HiOutlineShieldCheck,
    permissions: ["kitchen.orders.view"],
  },
  {
    name: "Reports",
    path: "/kitchen/reports",
    icon: HiOutlineDocumentReport,
    permissions: ["kitchen.reports.view"],
  },
  {
    name: "Settings",
    path: "/kitchen/settings",
    icon: HiOutlineCog,
    permissions: ["kitchen.settings.manage"],
  },
];

export default function KitchenLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { connected } = useKitchenSocket(() => {});

  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user?.role);
  const displayName =
    user?.name ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Kitchen Staff";

  const items = NAV.filter(
    (item) =>
      isAdmin ||
      !item.permissions ||
      item.permissions.some((permission) => hasPermission(permission)),
  );
  const current = items.find((item) => location.pathname.startsWith(item.path));

  const sidebar = (
    <div className="flex h-full flex-col bg-[#A8B7B3] text-slate-200">
      <div className="flex items-center gap-3 px-4 h-16 border-b border-white/10">
        <div className="w-9 h-9 rounded-lg bg-[#202A2E] flex items-center justify-center text-lg shadow-lg shadow-orange-900/30">
          🍳
        </div>
        {sidebarOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-sm font-bold text-white leading-tight">
              Kitchen
            </p>
            <p className="text-[11px] text-slate-400">HMS Operations</p>
          </motion.div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            location.pathname === item.path ||
            (item.path !== "/kitchen/dashboard" &&
              location.pathname.startsWith(`${item.path}/`));
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                active
                  ? "text-white"
                  : "text-[#168568] hover:text-white hover:bg-[#202A2E]/50"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="kitchen-nav-active"
                  className="absolute inset-0 rounded-lg bg-[#202A2E] border-2 border-[#F3F6F5] shadow-lg shadow-primary-900/30"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <Icon className="relative w-4.5 h-4.5 shrink-0" />
              {sidebarOpen && (
                <span className="relative whitespace-nowrap">{item.name}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-2">
        <div className="flex items-center gap-2 px-2 text-[11px]">
          <span
            className={`w-2 h-2 rounded-full ${
              connected ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
            }`}
          />
          <span className="text-slate-400">
            {connected ? "Live updates on" : "Reconnecting…"}
          </span>
        </div>
        {sidebarOpen && (
          <div className="px-2">
            <p className="text-xs font-semibold text-white truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-slate-400 capitalize">
              {(user?.kitchenRole || user?.role || "")
                .replace(/_/g, " ")
                .toLowerCase()}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-lg text-sm border border-rose-500/20"
        >
          <HiOutlineLogout className="w-4 h-4" />
          {sidebarOpen && "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-100">
      <aside
        className={`hidden md:block shrink-0 transition-all duration-300 ${
          sidebarOpen ? "w-60" : "w-[68px]"
        }`}
      >
        {sidebar}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 md:hidden bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", stiffness: 340, damping: 32 }}
              className="w-64 h-full"
              onClick={(event) => event.stopPropagation()}
            >
              {sidebar}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="md:hidden p-2 rounded-lg hover:bg-slate-100"
              onClick={() => setMobileOpen(true)}
            >
              <HiOutlineMenuAlt2 className="w-5 h-5 text-slate-600" />
            </button>
            <button
              type="button"
              className="hidden md:inline-flex p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? (
                <HiOutlineChevronDoubleLeft className="w-4 h-4" />
              ) : (
                <HiOutlineChevronDoubleRight className="w-4 h-4" />
              )}
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {current?.name || "Kitchen"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <NavLink
                to="/admin/users"
                className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors mx-4 mt-"
              >
                <HiOutlineArrowLeft className="w-5 h-5 font-bold" />
                <span className="hidden sm:flex font-bold">Back to Admin</span>
              </NavLink>
            )}
            <span
              className={`hidden sm:flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border ${
                connected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                }`}
              />
              {connected ? "Live" : "Offline"}
            </span>
            <div className="w-9 h-9 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold">
              {displayName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
