import { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import {
  HiOutlineUsers,
  HiOutlineHome,
  HiOutlineKey,
  HiOutlineArrowLeft,
  HiOutlineMenu,
  HiOutlineX,
} from "react-icons/hi";
import UserMenu from "../../utils/UserMenu"; // Adjust path if needed
import { Toaster } from "react-hot-toast";

const navItems = [
  { path: "/admin/users", name: "Users", icon: HiOutlineUsers },
  { path: "/admin/room-types", name: "Room Types", icon: HiOutlineHome },
  { path: "/admin/rooms", name: "Rooms", icon: HiOutlineKey },
];

// Module shortcuts shown above the admin content. Kept in one array so every
// module (Finance included) is rendered and reachable at any window width.
const moduleLinks = [
  { path: "/reception/dashboard", name: "Reception", color: "bg-accent-600/60 border-green-800" },
  { path: "/kitchen/dashboard", name: "Kitchen", color: "bg-teal-600 border-lime-950" },
  { path: "/restaurant/dashboard", name: "Restaurant", color: "bg-blue-600/60 border-lime-950" },
  { path: "/bar/dashboard", name: "Bar", color: "bg-amber-600/60 border-lime-950" },
  { path: "/inventory/dashboard", name: "Inventory", color: "bg-lime-600 border-lime-950" },
  { path: "/finance/dashboard", name: "Finance", color: "bg-violet-600 border-lime-950" },
  { path: "/security/dashboard", name: "Security", color: "bg-slate-700 border-slate-900" },
  { path: "/reports/dashboard", name: "Reports", color: "bg-cyan-600/60 border-cyan-900" },
  { path: "/hotel-admin", name: "Hotel Admin", color: "bg-emerald-600/60 border-emerald-900" },
];

export default function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* 1. Mobile Sidebar Backdrop (closes sidebar when clicked) */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* 2. Responsive Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-primary-700 tracking-tight">
              HMS Admin
            </h1>
            <p className="text-xs text-slate-500 mt-1">System Configuration</p>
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
              onClick={() => setIsSidebarOpen(false)} // Auto-close on mobile when navigating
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

      {/* 3. Main Content Area */}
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
            <p className="text-sm md:text-xs text-slate-500 font-medium">
              Admin Panel
            </p>
          </div>
          <UserMenu />
        </header>
        <div className="flex flex-wrap items-center gap-2 px-4 md:px-8 py-2 bg-slate-50 border-b border-slate-200 shrink-0">
          {moduleLinks.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 border-2 w-fit hover:bg-slate-50 hover:text-slate-900 transition-colors ${item.color}`}
            >
              {item.name}
            </NavLink>
          ))}
        </div>
        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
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
