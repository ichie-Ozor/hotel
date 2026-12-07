import { NavLink } from "react-router-dom";
import GlobalSearch from "../../../components/GlobalSearch";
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
} from "react-icons/hi";

const navItems = [
  { path: "/reception/dashboard", name: "Dashboard", icon: HiOutlineHome },
  { path: "/reception/guests", name: "Guests", icon: HiOutlineUsers },
  {
    path: "/reception/reservations",
    name: "Reservations",
    icon: HiOutlineCalendar,
  },
  { path: "/reception/rooms", name: "Room Status", icon: HiOutlineKey },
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

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r border-slate-200 h-screen flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b border-slate-100">
        <h1 className="text-xl font-bold text-primary-700 tracking-tight">
          HMS Reception
        </h1>
        <p className="text-xs text-slate-500 mt-1">Front Office Module</p>
      </div>
      <div className="p-4 border-b border-slate-100">
        <GlobalSearch />
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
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

      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm">
            R
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">
              Receptionist
            </p>
            <p className="text-xs text-slate-500 truncate">Front Desk</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
