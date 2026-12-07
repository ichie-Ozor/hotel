import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ALLOWED_ROLES = [
  "ADMIN",
  "SUPER_ADMIN",
  "RESTAURANT",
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
    hasPermission("restaurant.orders.view") ||
    hasPermission("restaurant.pos.view");

  if (!canEnter) return <Navigate to="/reception/dashboard" />;

  return children;
}
