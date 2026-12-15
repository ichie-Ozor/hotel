import { useAuth } from "../../context/AuthContext";
import {
  PageHeader,
  Panel,
  SectionTitle,
  StatusBadge,
} from "./components/ReceptionWidgets";

const ROLE_LABELS = {
  ADMIN: "Administrator",
  SUPER_ADMIN: "Owner",
  MANAGER: "Manager",
  RECEPTION_MANAGER: "Reception manager",
  RECEPTIONIST: "Receptionist",
};

export default function ReceptionProfile() {
  const { user } = useAuth();

  if (!user)
    return (
      <div className="text-center py-12 text-slate-500">Loading profile…</div>
    );

  const permissions = user.effectivePermissions || user.permissions || [];

  return (
    <div>
      <PageHeader
        title="My profile"
        description="Your account details for this reception desk."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel>
          <SectionTitle>Your details</SectionTitle>
          <div className="p-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Name</span>
              <span className="font-semibold text-slate-900">
                {user.firstName} {user.lastName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Email</span>
              <span className="font-medium text-slate-800">{user.email}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Phone</span>
              <span className="font-medium text-slate-800">
                {user.phone || "Not set"}
              </span>
            </div>
            <div className="flex justify-between gap-4 items-center">
              <span className="text-slate-500">Role</span>
              <span className="font-semibold text-slate-900">
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </div>
            <div className="flex justify-between gap-4 items-center">
              <span className="text-slate-500">Account</span>
              <StatusBadge status={user.status || "ACTIVE"} />
            </div>
          </div>
        </Panel>

        <Panel>
          <SectionTitle>What you can open</SectionTitle>
          <div className="p-5">
            {permissions.length === 0 ? (
              <p className="text-sm text-slate-500">
                No individual permissions are listed. Ask an administrator.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {permissions
                  .filter((permission) => String(permission).startsWith("reception."))
                  .map((permission) => (
                    <span
                      key={permission}
                      className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {permission.replace("reception.", "").replace(/([A-Z])/g, " $1")}
                    </span>
                  ))}
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
