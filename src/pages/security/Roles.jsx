import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { securityService } from "../../services/security/securityService";
import { errorMessage } from "../../services/http";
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
  confirmAction,
} from "./components/UI";

export default function Roles() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [catalogue, setCatalogue] = useState({ groups: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", key: "", description: "" });
  const [permissionRole, setPermissionRole] = useState(null);
  const [selected, setSelected] = useState([]);
  const [permissionSearch, setPermissionSearch] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await securityService.getRoles({ page, limit: 20, q: search });
      setData(res.data.data);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load roles"));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    securityService
      .getPermissions()
      .then((res) => setCatalogue(res.data.data))
      .catch(() => setCatalogue({ groups: [], total: 0 }));
  }, []);

  const openCreate = () => {
    setEditing("new");
    setForm({ name: "", key: "", description: "" });
  };

  const openEdit = (role) => {
    setEditing(role._id);
    setForm({ name: role.name, key: role.key, description: role.description || "" });
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error("Role name is required");
    setBusy(true);
    try {
      if (editing === "new") {
        await securityService.createRole(form);
        toast.success("Role created");
      } else {
        await securityService.updateRole(editing, {
          name: form.name,
          description: form.description,
        });
        toast.success("Role updated");
      }
      setEditing(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const openPermissions = (role) => {
    setPermissionRole(role);
    setSelected(role.permissions || []);
    setPermissionSearch("");
  };

  const togglePermission = (key) =>
    setSelected((current) =>
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key],
    );

  const savePermissions = async () => {
    setBusy(true);
    try {
      await securityService.setRolePermissions(permissionRole._id, selected);
      toast.success("Permissions updated");
      setPermissionRole(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const removeRole = async (role) => {
    if (!confirmAction(`Delete the role "${role.name}"?`)) return;
    try {
      await securityService.deleteRole(role._id);
      toast.success("Role deleted");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const filteredGroups = catalogue.groups
    .map((group) => ({
      ...group,
      permissions: group.permissions.filter(
        (permission) =>
          !permissionSearch ||
          permission.key.toLowerCase().includes(permissionSearch.toLowerCase()) ||
          permission.description
            .toLowerCase()
            .includes(permissionSearch.toLowerCase()),
      ),
    }))
    .filter((group) => group.permissions.length > 0);

  return (
    <div>
      <PageHeader
        title="Roles"
        subtitle={`${catalogue.total} permissions available • custom roles are fully supported`}
        actions={
          <button className={buttonPrimary} onClick={openCreate}>
            New role
          </button>
        }
      />

      <Panel className="mb-4">
        <div className="p-3">
          <input
            className={`${inputClass} md:w-72`}
            placeholder="Search roles"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Role</th>
                <th className={thClass}>Key</th>
                <th className={thClass}>Permissions</th>
                <th className={thClass}>Users</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={6} message="Loading roles…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={6} message="No roles found." />
              ) : (
                data.records.map((role) => (
                  <tr key={role._id} className="hover:bg-slate-50">
                    <td className={tdClass}>
                      <div className="font-medium text-slate-800">{role.name}</div>
                      <div className="text-xs text-slate-500">
                        {role.description || "—"}
                      </div>
                    </td>
                    <td className={tdClass}>
                      <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                        {role.key}
                      </code>
                    </td>
                    <td className={tdClass}>
                      {["SUPER_ADMIN", "ADMIN"].includes(role.key)
                        ? "All"
                        : (role.permissions || []).length}
                    </td>
                    <td className={tdClass}>{role.userCount || 0}</td>
                    <td className={tdClass}>
                      <Badge value={role.isSystem ? "SYSTEM" : "CUSTOM"} />
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button className={buttonSecondary} onClick={() => openEdit(role)}>
                          Edit
                        </button>
                        <button
                          className={buttonSecondary}
                          onClick={() => openPermissions(role)}
                        >
                          Permissions
                        </button>
                        {!role.isSystem && (
                          <button
                            className="text-xs font-semibold text-rose-600 hover:underline"
                            onClick={() => removeRole(role)}
                          >
                            Delete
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
        title={editing === "new" ? "Create role" : "Edit role"}
        onClose={() => setEditing(null)}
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
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
              Name
            </label>
            <input
              className={inputClass}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Front Office Supervisor"
            />
          </div>
          {editing === "new" && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                Key (optional, generated from the name)
              </label>
              <input
                className={inputClass}
                value={form.key}
                onChange={(event) =>
                  setForm((current) => ({ ...current, key: event.target.value }))
                }
                placeholder="FRONT_OFFICE_SUPERVISOR"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
              Description
            </label>
            <textarea
              className={`${inputClass} h-20`}
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(permissionRole)}
        title={`Permissions • ${permissionRole?.name || ""}`}
        onClose={() => setPermissionRole(null)}
        wide
        footer={
          <>
            <span className="mr-auto text-xs text-slate-500 self-center">
              {selected.length} selected
            </span>
            <button className={buttonSecondary} onClick={() => setPermissionRole(null)}>
              Cancel
            </button>
            <button className={buttonPrimary} disabled={busy} onClick={savePermissions}>
              {busy ? "Saving…" : "Save permissions"}
            </button>
          </>
        }
      >
        {["SUPER_ADMIN", "ADMIN"].includes(permissionRole?.key) ? (
          <p className="text-sm text-slate-600">
            Administrator roles always hold every permission and cannot be
            restricted.
          </p>
        ) : (
          <>
            <input
              className={`${inputClass} mb-3`}
              placeholder="Filter permissions"
              value={permissionSearch}
              onChange={(event) => setPermissionSearch(event.target.value)}
            />
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setSelected(catalogue.groups.flatMap((group) => group.permissions.map((permission) => permission.key)))}
              >
                Select all
              </button>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => setSelected([])}
              >
                Clear
              </button>
            </div>
            <div className="space-y-4">
              {filteredGroups.map((group) => (
                <div key={group.module}>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                    {group.permissions.map((permission) => (
                      <label
                        key={permission.key}
                        className="flex items-start gap-2 text-sm text-slate-700 p-1 rounded hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={selected.includes(permission.key)}
                          onChange={() => togglePermission(permission.key)}
                        />
                        <span>
                          <span className="font-medium">{permission.key}</span>
                          <span className="block text-[11px] text-slate-500">
                            {permission.description}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              {filteredGroups.length === 0 && (
                <p className="text-sm text-slate-500">No permissions match the filter.</p>
              )}
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
