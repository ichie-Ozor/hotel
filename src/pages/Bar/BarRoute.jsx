import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LeaveWorkspace from "../../components/WorkspaceFallback";

// Role names the security module stores for the bar, including the ones a
// department creates. "BAR" alone missed BARTENDER and BAR_MANAGER accounts.
const ALLOWED_ROLES = ["ADMIN", "SUPER_ADMIN", "MANAGER", "BAR", "BAR_MANAGER", "BARTENDER"];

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
    hasPermission("bar.view") ||
    hasPermission("bar.orders.create");

  if (!canEnter) return <LeaveWorkspace user={user} module="/bar" />;

  return children;
}
