import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LeaveWorkspace from "../../components/WorkspaceFallback";

// Role names the security module stores for the restaurant, including the ones
// a department creates (RESTAURANT_MANAGER, WAITER).
const ALLOWED_ROLES = [
  "ADMIN",
  "SUPER_ADMIN",
  "MANAGER",
  "RESTAURANT",
  "RESTAURANT_MANAGER",
  "restaurant_manager",
  "WAITER",
  "CASHIER",
];

export default function RestaurantRoute({ children }) {
  const { user, loading, hasPermission } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" />;

  const canEnter =
    ALLOWED_ROLES.includes(user.role) ||
    hasPermission("restaurant.view") ||
    hasPermission("restaurant.orders.view") ||
    hasPermission("restaurant.pos.view");

  if (!canEnter) return <LeaveWorkspace user={user} module="/restaurant" />;

  return children;
}
