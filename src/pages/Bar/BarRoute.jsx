import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ALLOWED_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "BAR"];

export default function BarRoute({ children }) {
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
    user.permissions?.some((permission) => permission.startsWith("bar."));

  if (!canEnter) return <Navigate to="/reception/dashboard" />;

  return children;
}
