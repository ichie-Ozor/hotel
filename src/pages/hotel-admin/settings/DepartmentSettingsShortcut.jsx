import { Link, useLocation } from "react-router-dom";
import { HiOutlineAdjustments } from "react-icons/hi";
import { useAuth } from "../../../context/AuthContext";

/**
 * A departmental manager may work inside Restaurant, Bar, Kitchen or Finance
 * without ever opening the administration shell. This shortcut is the entry
 * point to their delegated Settings section from any workspace. It is hidden
 * from staff, and the pages and APIs behind it enforce the delegation anyway.
 */
export default function DepartmentSettingsShortcut() {
  const { user, hasPermission } = useAuth();
  const location = useLocation();

  if (!user) return null;
  if (location.pathname.startsWith("/hotel-admin")) return null;
  if (location.pathname.startsWith("/login")) return null;

  const mayOpen =
    ["ADMIN", "SUPER_ADMIN"].includes(user.role) ||
    hasPermission("department.settings.view") ||
    hasPermission("department.settings.approve");

  if (!mayOpen) return null;

  return (
    <Link
      to="/department-settings"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-slate-900 text-white px-4 py-2.5 text-xs font-semibold shadow-lg hover:bg-slate-800"
      title="Open the settings delegated to you"
    >
      <HiOutlineAdjustments className="w-4 h-4" />
      Department settings
    </Link>
  );
}
