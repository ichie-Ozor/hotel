import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import {
  HiOutlineChartBar,
  HiOutlineChartPie,
  HiOutlineDocumentReport,
  HiOutlineBookmark,
  HiOutlineClock,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineArrowLeft,
} from "react-icons/hi";
import UserMenu from "../../utils/UserMenu";
import { useAuth } from "../../context/AuthContext";

const ALL_REPORT_PERMISSIONS = [
  "reports.dashboard.view",
  "reports.financial.view",
  "reports.reception.view",
  "reports.restaurant.view",
  "reports.bar.view",
  "reports.kitchen.view",
  "reports.inventory.view",
  "reports.hr.view",
  "reports.export",
  "reports.schedule",
  "reports.custom.create",
  "reports.saved.manage",
];

const navItems = [
  {
    path: "/reports/dashboard",
    name: "Analytics Dashboard",
    icon: HiOutlineChartPie,
    permission: "reports.dashboard.view",
  },
  {
    path: "/reports/catalog",
    name: "Report Library",
    icon: HiOutlineDocumentReport,
    anyPermission: ALL_REPORT_PERMISSIONS,
  },
  {
    path: "/reports/comparison",
    name: "Property Comparison",
    icon: HiOutlineChartBar,
    permission: "reports.financial.view",
  },
  {
    path: "/reports/custom",
    name: "Custom Report",
    icon: HiOutlineChartBar,
    permission: "reports.custom.create",
  },
  {
    path: "/reports/saved",
    name: "Saved Reports",
    icon: HiOutlineBookmark,
    permission: "reports.dashboard.view",
  },
  {
    path: "/reports/schedules",
    name: "Schedules & Snapshots",
    icon: HiOutlineClock,
    permission: "reports.schedule",
  },
];

export default function ReportsLayout() {
  const { user, hasPermission, hasAnyPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const isAdmin = user.role.includes("ADMIN");

  const visible = navItems.filter((item) =>
    item.anyPermission
      ? hasAnyPermission(item.anyPermission)
      : hasPermission(item.permission),
  );
  //#d6e5e5 #a3c1c1 #5d737e #3a506b
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {open && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-[#3a506b] border-r border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-primary-700 tracking-tight">
              HMS Reporting
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Analytics &amp; Insights
            </p>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="md:hidden text-slate-400 hover:text-slate-600 p-1"
          >
            <HiOutlineX className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {visible.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#a3c1c1] text-primary-700"
                    : "text-[#d6e5e5] hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </NavLink>
          ))}
          {visible.length === 0 && (
            <p className="px-4 py-3 text-xs text-slate-500">
              No reporting permissions assigned to your role.
            </p>
          )}
        </nav>

        <div className="p-4 border-t border-slate-100">
          {/* <NavLink
            to="/admin/dashboard"
            className="flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <HiOutlineArrowLeft className="w-4 h-4" /> Back to admin
          </NavLink> */}
          <p className="mt-2 text-[11px] text-slate-400 truncate">
            {user?.firstName} {user?.lastName} • {user?.role}
          </p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-4 md:px-8 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="md:hidden text-slate-600 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100"
            >
              <HiOutlineMenu className="w-6 h-6" />
            </button>
            <p className="text-sm text-slate-500 font-medium">
              Reporting &amp; Analytics
            </p>
          </div>
          <div className="flex">
            {isAdmin && (
              <NavLink
                to="/admin/users"
                className="flex items-center sm:gap-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors sm:mx-4"
              >
                <HiOutlineArrowLeft className="w-5 h-5 font-bold" />
                <span className="font-bold hidden sm:flex">Back to Admin</span>
              </NavLink>
            )}
            <UserMenu />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      <Toaster position="top-right" />
    </div>
  );
}
