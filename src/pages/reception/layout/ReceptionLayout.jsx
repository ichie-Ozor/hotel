import { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import UserMenu from "../../../utils/UserMenu";
import { useAuth } from "../../../context/AuthContext";
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineCalendar,
  HiOutlineKey,
  HiOutlineLogin,
  HiOutlineLogout,
  HiOutlineClipboardList,
  HiOutlineUserGroup,
  HiOutlineTrendingUp,
  HiOutlineTrendingDown,
  HiOutlineCash,
  HiOutlineDocumentText,
  HiOutlineClock,
  HiOutlineCog,
  HiOutlineArrowLeft,
  HiOutlineMenu,
  HiOutlineX,
} from "react-icons/hi";

const navItems = [
  { path: "/reception/dashboard", name: "Dashboard", icon: HiOutlineHome },
  { path: "/reception/guests", name: "Guests", icon: HiOutlineUsers },
  {
    path: "/reception/reservations",
    name: "Reservations",
    icon: HiOutlineCalendar,
  },
  { path: "/reception/rooms", name: "Rooms", icon: HiOutlineKey },
  {
    path: "/reception/current-guests",
    name: "Current Guests",
    icon: HiOutlineUserGroup,
  },
  { path: "/reception/arrivals", name: "Arrivals", icon: HiOutlineTrendingUp },
  {
    path: "/reception/departures",
    name: "Departures",
    icon: HiOutlineTrendingDown,
  },
  { path: "/reception/check-in", name: "Check-In", icon: HiOutlineLogin },
  { path: "/reception/check-out", name: "Check-Out", icon: HiOutlineLogout },
  {
    path: "/reception/folios",
    name: "Folios",
    icon: HiOutlineClipboardList,
  },
  { path: "/reception/payments", name: "Payments", icon: HiOutlineCash },
  {
    path: "/reception/invoices",
    name: "Invoices",
    icon: HiOutlineDocumentText,
  },
  { path: "/reception/activity", name: "Activity Log", icon: HiOutlineClock },
  { path: "/reception/settings", name: "Settings", icon: HiOutlineCog },
];

export default function ReceptionLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Responsive Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-primary-700 tracking-tight">
              HMS Reception
            </h1>
            <p className="text-xs text-slate-500 mt-1">Front Office Module</p>
          </div>
          {/* Close button (Mobile only) */}
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-slate-600 p-1"
          >
            <HiOutlineX className="w-6 h-6" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsSidebarOpen(false)}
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
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-4 md:px-8 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            {/* Hamburger Menu Button (Mobile only) */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden text-slate-600 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <HiOutlineMenu className="w-6 h-6" />
            </button>
            <p className="text-xs md:text-sm text-slate-500">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div className="flex">
            {isAdmin && (
              <NavLink
                to="/admin/users"
                onClick={() => setIsSidebarOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors mx-4"
              >
                <HiOutlineArrowLeft className="w-5 h-5 font-bold" />
                <span className="font-bold hidden sm:flex">Back to Admin</span>
              </NavLink>
            )}
            <UserMenu />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: "8px", background: "#334155", color: "#fff" },
        }}
      />
    </div>
  );
}
