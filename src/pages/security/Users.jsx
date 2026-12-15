import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { securityService } from "../../services/security/securityService";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import { staffRoleForDepartment } from "../../utils/departmentRoles";
import {
  PageHeader,
  Panel,
  Modal,
  Badge,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
  confirmAction,
} from "./components/UI";

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  role: "RECEPTIONIST",
  roleId: "",
  permissions: [],
  propertyIds: [],
  departmentIds: [],
  outletIds: [],
  status: "ACTIVE",
  mustChangePassword: true,
};

const splitIds = (value) =>
  String(value)
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

/**
 * Property/department/outlet access picker. The backend refuses ids that belong
 * to another hotel or fall outside the acting user's own scope, so these lists
 * only offer what can actually be saved. When the caller cannot read the lists
 * (no hotel administration permission) the picker degrades to raw ids.
 */
function ScopePicker({ label, hint, options, selected, onToggle, onChange }) {
  return (
    <div className="md:col-span-2">
      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
        {label}
      </label>
      {Array.isArray(options) ? (
        <div className="flex flex-wrap gap-x-4 gap-y-2 border border-slate-200 rounded-lg p-2 max-h-32 overflow-y-auto bg-white">
          {options.length === 0 ? (
            <p className="text-xs text-slate-500 px-1 py-0.5">
              Nothing defined yet.
            </p>
          ) : (
            options.map((option) => (
              <label
                key={option._id}
                className="inline-flex items-center gap-1.5 text-xs text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(option._id)}
                  onChange={() => onToggle(option._id)}
                />
                {option.name}
                {option.code ? ` (${option.code})` : ""}
              </label>
            ))
          )}
        </div>
      ) : (
        <input
          className={inputClass}
          value={selected.join(", ")}
          onChange={(event) => onChange(splitIds(event.target.value))}
          placeholder="Comma separated ids"
        />
      )}
      <p className="text-[11px] text-slate-400 mt-1">{hint}</p>
    </div>
  );
}

const describeAccess = (user) => {
  const parts = [
    (user.propertyIds || []).length
      ? `${user.propertyIds.length} property`
      : "all properties",
  ];
  if ((user.departmentIds || []).length)
    parts.push(`${user.departmentIds.length} dept`);
  if ((user.outletIds || []).length)
    parts.push(`${user.outletIds.length} outlet`);
  return parts.join(" • ");
};

export default function Users() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [credential, setCredential] = useState(null);
  const [scopeOptions, setScopeOptions] = useState({
    properties: null,
    departments: null,
    outlets: null,
  });

  // One department decides the role, so the form shows it instead of a free
  // choice. No department, or several, falls back to the role list.
  const selectedDepartment = useMemo(() => {
    if (form.departmentIds.length !== 1) return null;
    if (!Array.isArray(scopeOptions.departments)) return null;
    return (
      scopeOptions.departments.find(
        (department) => String(department._id) === String(form.departmentIds[0]),
      ) || null
    );
  }, [form.departmentIds, scopeOptions.departments]);

  // Only a new account takes the role from the department. An edit keeps the
  // role it already has, so opening the form never changes access by itself.
  const derivedRole =
    editing === "new" && selectedDepartment
      ? staffRoleForDepartment(selectedDepartment)
      : "";

  const roleLabel = (key) =>
    roles.find((role) => role.key === key)?.name || key;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await securityService.getUsers({
        page,
        limit: 15,
        q,
        status,
        role: roleFilter,
      });
      setData(res.data.data);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load users"));
    } finally {
      setLoading(false);
    }
  }, [page, q, status, roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    securityService
      .getRoles({ limit: 100 })
      .then((res) => setRoles(res.data.data.records || []))
      .catch(() => setRoles([]));
  }, []);

  useEffect(() => {
    const read = async (promise) => {
      try {
        const res = await promise;
        return res.data.data.records || [];
      } catch {
        // No hotel administration permission: the picker falls back to ids.
        return null;
      }
    };

    Promise.all([
      read(hotelAdminService.getProperties()),
      read(hotelAdminService.getDepartments()),
      read(hotelAdminService.getOutlets()),
    ]).then(([properties, departments, outlets]) =>
      setScopeOptions({ properties, departments, outlets }),
    );
  }, []);

  const openCreate = () => {
    setEditing("new");
    setForm({
      ...emptyForm,
      roleId: "",
      propertyIds: [],
      departmentIds: [],
      outletIds: [],
    });
  };

  const openEdit = (user) => {
    setEditing(user._id);
    setForm({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "RECEPTIONIST",
      roleId: user.roleId?._id || "",
      permissions: user.permissions || [],
      propertyIds: (user.propertyIds || []).map(String),
      departmentIds: (user.departmentIds || []).map(String),
      outletIds: (user.outletIds || []).map(String),
      status: user.status || "ACTIVE",
      mustChangePassword: Boolean(user.mustChangePassword),
    });
  };

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const toggleScope = (key, id) =>
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(id)
        ? current[key].filter((value) => value !== id)
        : [...current[key], id],
    }));

  const payload = () => ({
    ...form,
    // The department decides the role; sending it keeps an edited department
    // in step with the account.
    role: derivedRole || form.role,
    roleId: form.roleId || undefined,
    propertyIds: form.propertyIds,
    departmentIds: form.departmentIds,
    outletIds: form.outletIds,
  });

  const save = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim())
      return toast.error("First name, last name and email are required");

    setBusy(true);
    try {
      if (editing === "new") {
        const res = await securityService.createUser(payload());
        setCredential({
          email: form.email,
          password: res.data.data.temporaryPassword,
        });
        toast.success("User created");
      } else {
        await securityService.updateUser(editing, payload());
        toast.success("User updated");
      }
      setEditing(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (user) => {
    const next = user.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    if (!confirmAction(`${next === "DISABLED" ? "Disable" : "Enable"} ${user.email}?`))
      return;
    try {
      await securityService.setUserStatus(user._id, next);
      toast.success(`Account ${next.toLowerCase()}`);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const resetPassword = async (user) => {
    if (!confirmAction(`Reset the password for ${user.email}?`)) return;
    try {
      const res = await securityService.resetPassword(user._id);
      setCredential({
        email: user.email,
        password: res.data.data.temporaryPassword,
      });
      toast.success("Password reset");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const unlock = async (user) => {
    try {
      await securityService.unlockUser(user._id);
      toast.success("Account unlocked");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const revokeSessions = async (user) => {
    if (!confirmAction(`Revoke all sessions for ${user.email}?`)) return;
    try {
      const res = await securityService.revokeUserSessions(
        user._id,
        "Revoked from user management",
      );
      toast.success(res.data.message);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const roleOptions = useMemo(() => {
    const fromRoles = roles.map((role) => ({ key: role.key, name: role.name }));
    if (fromRoles.some((role) => role.key === form.role)) return fromRoles;
    return [...fromRoles, { key: form.role, name: form.role }];
  }, [roles, form.role]);

  return (
    <div>
      <PageHeader
        title="User accounts"
        subtitle="Create accounts, assign roles and property access, lock or disable access"
        actions={
          <button type="button" className={buttonPrimary} onClick={openCreate}>
            New user
          </button>
        }
      />

      <Panel className="mb-4">
        <div className="p-3 flex flex-col md:flex-row gap-2">
          <input
            className={`${inputClass} md:w-64`}
            placeholder="Search name, email or phone"
            value={q}
            onChange={(event) => {
              setPage(1);
              setQ(event.target.value);
            }}
          />
          <select
            className={`${inputClass} md:w-52`}
            value={roleFilter}
            onChange={(event) => {
              setPage(1);
              setRoleFilter(event.target.value);
            }}
          >
            <option value="">All roles</option>
            {roles.map((role) => (
              <option key={role._id} value={role.key}>
                {role.name}
              </option>
            ))}
          </select>
          <select
            className={`${inputClass} md:w-40`}
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          >
            <option value="">Any status</option>
            <option value="ACTIVE">Active</option>
            <option value="DISABLED">Disabled</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>User</th>
                <th className={thClass}>Role</th>
                <th className={thClass}>Access</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Last login</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={6} message="Loading users…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={6} message="No user accounts match this filter." />
              ) : (
                data.records.map((user) => (
                  <tr key={user._id} className="hover:bg-slate-50">
                    <td className={tdClass}>
                      <div className="font-medium text-slate-800">
                        {user.firstName} {user.lastName}
                      </div>
                      <div className="text-xs text-slate-500">{user.email}</div>
                      {user.isLocked && (
                        <div className="text-[11px] text-rose-600 font-semibold mt-0.5">
                          Locked until {new Date(user.lockUntil).toLocaleTimeString("en-NG")}
                        </div>
                      )}
                    </td>
                    <td className={tdClass}>
                      <div>{user.roleId?.name || user.role}</div>
                      <div className="text-[11px] text-slate-400">
                        {(user.permissions || []).length} extra permission(s)
                      </div>
                    </td>
                    <td className={tdClass}>
                      <span className="text-xs text-slate-600">
                        {describeAccess(user)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <Badge value={user.status} />
                    </td>
                    <td className={tdClass}>
                      {user.lastLoginAt
                        ? new Date(user.lastLoginAt).toLocaleString("en-NG")
                        : "Never"}
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button className={buttonSecondary} onClick={() => openEdit(user)}>
                          Edit
                        </button>
                        <button className={buttonSecondary} onClick={() => toggleStatus(user)}>
                          {user.status === "ACTIVE" ? "Disable" : "Enable"}
                        </button>
                        <button className={buttonSecondary} onClick={() => resetPassword(user)}>
                          Reset password
                        </button>
                        <button className={buttonSecondary} onClick={() => revokeSessions(user)}>
                          Revoke sessions
                        </button>
                        {user.isLocked && (
                          <button className={buttonDanger} onClick={() => unlock(user)}>
                            Unlock
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </Panel>

      <Modal
        open={Boolean(editing)}
        title={editing === "new" ? "Create user account" : "Edit user account"}
        onClose={() => setEditing(null)}
        wide
        footer={
          <>
            <button className={buttonSecondary} onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className={buttonPrimary} disabled={busy} onClick={save}>
              {busy ? "Saving…" : "Save"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            ["firstName", "First name"],
            ["lastName", "Last name"],
            ["email", "Email"],
            ["phone", "Phone"],
          ].map(([field, label]) => (
            <div key={field}>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                {label}
              </label>
              <input
                className={inputClass}
                value={form[field]}
                onChange={(event) => set(field, event.target.value)}
              />
            </div>
          ))}

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
              Role
            </label>
            {derivedRole ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="text-sm font-medium text-slate-800">
                  {roleLabel(derivedRole)}
                </p>
                <p className="text-[11px] text-slate-500">
                  From the {selectedDepartment?.name} department
                </p>
              </div>
            ) : (
              <select
                className={inputClass}
                value={form.role}
                onChange={(event) => set("role", event.target.value)}
              >
                {roleOptions.map((role) => (
                  <option key={role.key} value={role.key}>
                    {role.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
              Status
            </label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(event) => set("status", event.target.value)}
            >
              <option value="ACTIVE">Active</option>
              <option value="DISABLED">Disabled</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <ScopePicker
            label="Property access"
            hint="Leave everything unchecked for all properties"
            options={scopeOptions.properties}
            selected={form.propertyIds}
            onToggle={(id) => toggleScope("propertyIds", id)}
            onChange={(ids) => set("propertyIds", ids)}
          />

          <ScopePicker
            label="Department access"
            hint="The role follows the department when one is selected"
            options={scopeOptions.departments}
            selected={form.departmentIds}
            onToggle={(id) => toggleScope("departmentIds", id)}
            onChange={(ids) => set("departmentIds", ids)}
          />

          <ScopePicker
            label="Outlet access"
            hint="Leave everything unchecked for all outlets"
            options={scopeOptions.outlets}
            selected={form.outletIds}
            onToggle={(id) => toggleScope("outletIds", id)}
            onChange={(ids) => set("outletIds", ids)}
          />

          <label className="md:col-span-2 flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.mustChangePassword}
              onChange={(event) => set("mustChangePassword", event.target.checked)}
            />
            Require a password change at first login
          </label>
        </div>
      </Modal>

      <Modal
        open={Boolean(credential)}
        title="Credentials"
        onClose={() => setCredential(null)}
        footer={
          <button className={buttonPrimary} onClick={() => setCredential(null)}>
            Done
          </button>
        }
      >
        <p className="text-sm text-slate-600 mb-3">
          Share this temporary password securely. It is shown only once and the
          user must change it at next login.
        </p>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm space-y-1">
          <p>
            <span className="text-slate-500">Email:</span> {credential?.email}
          </p>
          <p>
            <span className="text-slate-500">Temporary password:</span>{" "}
            <code className="font-semibold">{credential?.password}</code>
          </p>
        </div>
      </Modal>
    </div>
  );
}
