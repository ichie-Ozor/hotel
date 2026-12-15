import React, { useState } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard,
  Monitor,
  UtensilsCrossed,
  ClipboardList,
  CalendarDays,
  BarChart3,
  Boxes,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { HiOutlineArrowLeft } from "react-icons/hi";

export default function RestaurantLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasPermission } = useAuth();

  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user?.role);
  const displayName =
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
    user?.name ||
    user?.email ||
    "Restaurant Staff";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Navigation links specific to the Restaurant Module
  const navLinks = [
    {
      name: "Dashboard",
      path: "/restaurant/dashboard",
      icon: LayoutDashboard,
      permission: "restaurant.dashboard.view",
    },
    {
      name: "Point of Sale",
      path: "/restaurant/pos",
      icon: Monitor,
      permission: "restaurant.pos.view",
    },
    {
      name: "Tables & Floor",
      path: "/restaurant/tables",
      icon: UtensilsCrossed,
      permission: "restaurant.tables.view",
    },
    {
      name: "Orders",
      path: "/restaurant/orders",
      icon: ClipboardList,
      permission: "restaurant.orders.view",
    },
    {
      name: "Menu",
      path: "/restaurant/menu",
      icon: UtensilsCrossed, // Reusing icon for simplicity
      permission: "restaurant.menu.view",
    },
    {
      name: "Department Inventory",
      path: "/inventory/departments",
      icon: Boxes,
      permission: "inventory.departments.view",
    },
    {
      name: "Reservations",
      path: "/restaurant/reservations",
      icon: CalendarDays,
      permission: "restaurant.reservations.view",
    },
    {
      name: "Reports",
      path: "/restaurant/reports",
      icon: BarChart3,
      permission: "restaurant.reports.view",
    },
    {
      name: "Settings",
      path: "/restaurant/settings",
      icon: Settings,
      permission: "restaurant.settings.manage",
    },
  ];

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 font-sans overflow-hidden">
      {/* --- SIDEBAR --- */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 ease-in-out border-r border-slate-800`}
      >
        {/* Logo / Module Title */}
        <div className="h-16 flex items-center justify-center border-b border-slate-800">
          {sidebarOpen ? (
            <h1 className="text-lg font-bold text-white tracking-wide">
              🏨 HMS <span className="text-sky-400">Restaurant</span>
            </h1>
          ) : (
            <span className="text-xl font-bold text-sky-400">🍽️</span>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navLinks
            .filter(
              (link) => !link.permission || hasPermission(link.permission),
            )
            .map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;

            return (
              <NavLink
                key={link.path}
                to={link.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  isActive
                    ? "bg-sky-600 text-white font-medium border-2 border-sky-300"
                    : "hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon
                  size={20}
                  className={isActive ? "text-white" : "text-slate-400"}
                />
                {sidebarOpen && <span>{link.name}</span>}
              </NavLink>
            );
            })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-slate-800 space-y-1">
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-rose-900/50 hover:text-rose-400 w-full transition-colors"
          >
            <LogOut size={20} className="text-slate-400" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Grand Hotel & Suites
              </h2>
              <p className="text-xs text-slate-500">Main Branch • Lagos</p>
            </div>
          </div>

          <div className="flex items-center sm:gap-4">
            {isAdmin && (
              <NavLink
                to="/admin/users"
                className="flex items-center sm:gap-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors sm:mx-4"
              >
                <HiOutlineArrowLeft className="w-5 h-5 font-bold" />
                <span className="font-bold hidden sm:flex">Back to Admin</span>
              </NavLink>
            )}
            {/* User Profile */}
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-slate-800">
                  {displayName}
                </p>
                <p className="text-xs text-slate-500">
                  {user?.role?.replaceAll("_", " ") || "Restaurant Staff"}
                </p>
              </div>
              <div className="w-9 h-9 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-sm border border-sky-200">
                {initials}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content (Outlet renders the active route: Dashboard, POS, etc.) */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
