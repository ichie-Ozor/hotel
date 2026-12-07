import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Panel,
  Badge,
  EmptyRow,
  thClass,
  tdClass,
  buttonSecondary,
} from "../../security/components/UI";
import { departmentSettingsService } from "../../../services/hotelAdmin/departmentSettingsService";
import { errorMessage } from "../../../services/http";
import ManagerPermissionEditor from "./ManagerPermissionEditor";

export default function SettingsPermissionManager({ departmentId, canManage }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = () => {
    setLoading(true);
    setError("");
    departmentSettingsService
      .getDelegations(departmentId)
      .then((response) => setData(response.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load delegations")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departmentId]);

  const revoke = async (row) => {
    const person = row.userId
      ? `${row.userId.firstName} ${row.userId.lastName}`
      : "this account";
    if (
      !window.confirm(
        `Revoke ${person}'s delegated settings access? This takes effect immediately.`,
      )
    ) {
      return;
    }
    try {
      await departmentSettingsService.revokeDelegation(
        departmentId,
        row.userId?._id || row.userId,
        "Revoked by the Hotel Administrator",
      );
      toast.success("Delegated access revoked");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to revoke the delegation"));
    }
  };

  if (!canManage) {
    return (
      <Panel className="p-4">
        <p className="text-sm text-slate-700">
          Only the Hotel Administrator can change delegated permissions.
        </p>
      </Panel>
    );
  }

  if (loading && !data) {
    return <Panel className="p-4 text-sm text-slate-500">Loading delegations…</Panel>;
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Delegated department managers
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Each person gets exactly the settings listed here; the rest stay
              hidden from them.
            </p>
          </div>
          <button
            type="button"
            className="px-3 py-1.5 rounded-lg bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700"
            onClick={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
          >
            Delegate access
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Staff</th>
                <th className={thClass}>Role</th>
                <th className={thClass}>Settings</th>
                <th className={thClass}>Actions</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Expires</th>
                <th className={thClass}>Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!(data?.delegations || []).length ? (
                <EmptyRow
                  colSpan={7}
                  message="No delegated permissions yet. Managers see nothing until they are granted settings here."
                />
              ) : (
                data.delegations.map((row) => (
                  <tr key={row._id}>
                    <td className={tdClass}>
                      <p className="font-medium text-slate-800">
                        {row.userId?.firstName} {row.userId?.lastName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {row.userId?.email}
                      </p>
                    </td>
                    <td className={tdClass}>{row.userId?.role || "—"}</td>
                    <td className={tdClass}>
                      {row.settingsCount} of {data.catalogue.categories.reduce(
                        (sum, category) => sum + category.fields.length,
                        0,
                      )}
                    </td>
                    <td className={tdClass}>
                      {(data.catalogue.actions || [])
                        .filter((action) => row.actions?.[action.key])
                        .map((action) => action.label)
                        .join(", ") || "—"}
                    </td>
                    <td className={tdClass}>
                      <Badge value={row.status} />
                    </td>
                    <td className={tdClass}>
                      {row.expiresAt
                        ? new Date(row.expiresAt).toLocaleDateString()
                        : "No expiry"}
                    </td>
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="text-xs font-medium text-primary-600 hover:text-primary-700"
                          onClick={() => {
                            setEditing(row);
                            setEditorOpen(true);
                          }}
                        >
                          Edit
                        </button>
                        {row.status === "ACTIVE" && (
                          <button
                            type="button"
                            className="text-xs font-medium text-rose-600 hover:text-rose-700"
                            onClick={() => revoke(row)}
                          >
                            Revoke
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
      </Panel>

      <Panel className="p-4">
        <p className="text-xs text-slate-500">
          A delegation never widens a person's record scope: the account must
          already be assigned to this department. Managers cannot grant
          permissions, including their own.
        </p>
      </Panel>

      <ManagerPermissionEditor
        open={editorOpen}
        departmentId={departmentId}
        catalogue={data?.catalogue || { categories: [], actions: [] }}
        candidates={data?.candidates || []}
        delegation={editing}
        onClose={() => setEditorOpen(false)}
        onSaved={load}
      />
    </div>
  );
}
