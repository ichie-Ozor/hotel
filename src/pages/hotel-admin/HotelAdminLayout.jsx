import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import {
  HiOutlineViewGrid,
  HiOutlineOfficeBuilding,
  HiOutlineCollection,
  HiOutlineCog,
  HiOutlineClock,
  HiOutlineUserGroup,
  HiOutlineShoppingBag,
  HiOutlineUsers,
  HiOutlineChartBar,
  HiOutlineIdentification,
  HiOutlineAdjustments,
  HiOutlineCurrencyDollar,
  HiOutlineLockClosed,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineArrowLeft,
  HiOutlineBadgeCheck,
  HiOutlineClipboardList,
  HiOutlineBell,
  HiOutlineDesktopComputer,
  HiOutlineDocumentText,
  HiOutlineExclamationCircle,
} from "react-icons/hi";
import UserMenu from "../../utils/UserMenu";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "./components/NotificationBell";

const navItems = [
  {
    path: "/hotel-admin",
    name: "Overview",
    icon: HiOutlineViewGrid,
    permission: "hotel.dashboard.view",
    end: true,
  },
  {
    path: "/hotel-admin/profile",
    name: "Hotel Profile",
    icon: HiOutlineOfficeBuilding,
    permission: "hotel.profile.view",
  },
  {
    path: "/hotel-admin/properties",
    name: "Properties",
    icon: HiOutlineCollection,
    permission: "hotel.properties.view",
  },
  {
    path: "/hotel-admin/departments",
    name: "Departments",
    icon: HiOutlineUserGroup,
    permission: "hotel.departments.view",
  },
  {
    path: "/hotel-admin/department-overview",
    name: "Department Overview",
    icon: HiOutlineChartBar,
    permission: "hotel.departments.view",
  },
  {
    path: "/hotel-admin/department-settings",
    name: "Department Settings",
    icon: HiOutlineAdjustments,
    permission: "department.settings.view",
  },
  {
    path: "/hotel-admin/config-approvals",
    name: "Configuration Approvals",
    icon: HiOutlineBadgeCheck,
    permission: "department.settings.approve",
  },
  {
    path: "/hotel-admin/people",
    name: "People",
    icon: HiOutlineUsers,
    anyPermission: ["security.users.view", "department.staff.view"],
  },
  {
    path: "/hotel-admin/department-managers",
    name: "Department Managers",
    icon: HiOutlineBadgeCheck,
    anyPermission: ["security.users.view", "department.staff.view"],
  },
  {
    path: "/hotel-admin/outlets",
    name: "Outlets",
    icon: HiOutlineShoppingBag,
    permission: "hotel.outlets.view",
  },
  {
    path: "/hotel-admin/staff",
    name: "Staff",
    icon: HiOutlineIdentification,
    permission: "security.users.view",
  },
  {
    path: "/hotel-admin/users",
    name: "Staff Accounts",
    icon: HiOutlineUsers,
    permission: "security.users.view",
  },
  {
    path: "/hotel-admin/roles",
    name: "Roles & Permissions",
    icon: HiOutlineLockClosed,
    permission: "security.roles.manage",
  },
  {
    path: "/hotel-admin/sessions",
    name: "Active Sessions",
    icon: HiOutlineDesktopComputer,
    permission: "security.sessions.manage",
  },
  {
    path: "/hotel-admin/security/audit",
    name: "Audit Log",
    icon: HiOutlineDocumentText,
    permission: "security.audit.view",
  },
  {
    path: "/hotel-admin/security/events",
    name: "Security Events",
    icon: HiOutlineExclamationCircle,
    permission: "security.events.view",
  },
  {
    path: "/hotel-admin/approvals",
    name: "Approval Centre",
    icon: HiOutlineBadgeCheck,
    anyPermission: [
      "hotel.dashboard.view",
      "finance.expenses.approve",
      "finance.payroll.approve",
      "finance.budget.manage",
      "inventory.purchase.approve",
      "inventory.stock.approve",
    ],
  },
  {
    path: "/hotel-admin/approvals/workflows",
    name: "Approval Routes",
    icon: HiOutlineClipboardList,
    permission: "security.approvals.manage",
  },
  {
    path: "/hotel-admin/approvals/history",
    name: "Approval History",
    icon: HiOutlineClock,
    anyPermission: [
      "hotel.dashboard.view",
      "finance.expenses.approve",
      "finance.payroll.approve",
      "finance.budget.manage",
      "inventory.purchase.approve",
      "inventory.stock.approve",
    ],
  },
  {
    path: "/hotel-admin/notifications",
    name: "Notifications",
    icon: HiOutlineBell,
    end: true,
  },
  {
    path: "/hotel-admin/notifications/preferences",
    name: "Notification Preferences",
    icon: HiOutlineAdjustments,
  },
  {
    path: "/hotel-admin/settings",
    name: "General Settings",
    icon: HiOutlineCog,
    permission: "hotel.settings.view",
  },
  {
    path: "/hotel-admin/settings/hub",
    name: "Operational Settings",
    icon: HiOutlineAdjustments,
    permission: "hotel.settings.view",
  },
  {
    path: "/hotel-admin/finance-configuration",
    name: "Finance Configuration",
    icon: HiOutlineCurrencyDollar,
    permission: "finance.settings.manage",
  },
  {
    path: "/hotel-admin/settings/history",
    name: "Configuration History",
    icon: HiOutlineClock,
    permission: "hotel.settings.view",
  },
];

export default function HotelAdminLayout() {
  const { user, hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  // Items without a permission are personal to the signed-in account (their own
  // notifications), so they are shown to every administrator.
  const visible = navItems.filter((item) =>
    item.anyPermission
      ? item.anyPermission.some((permission) => hasPermission(permission))
      : item.permission
        ? hasPermission(item.permission)
        : true,
  );
  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user?.role);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {open && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-primary-700 tracking-tight">
              HMS Hotels
            </h1>
            <p className="text-xs text-slate-500 mt-1">Hotel Administration</p>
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
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary-50 text-primary-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </NavLink>
          ))}
          {visible.length === 0 && (
            <p className="px-4 py-3 text-xs text-slate-500">
              No hotel administration permissions assigned to your role.
            </p>
          )}
        </nav>

        <div className="p-4 border-t border-slate-100">
          {isAdmin && (
            <NavLink
              to="/admin/users"
              className="flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              <HiOutlineArrowLeft className="w-4 h-4" /> Back to admin
            </NavLink>
          )}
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
              Hotel configuration
            </p>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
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
