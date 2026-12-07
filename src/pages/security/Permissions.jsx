import { useEffect, useState } from "react";
import { securityService } from "../../services/security/securityService";
import { errorMessage } from "../../services/http";
import { PageHeader, Panel, inputClass } from "./components/UI";

export default function Permissions() {
  const [catalogue, setCatalogue] = useState({ groups: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");

  useEffect(() => {
    securityService
      .getPermissions()
      .then((res) => setCatalogue(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load permissions")))
      .finally(() => setLoading(false));
  }, []);

  const groups = catalogue.groups.filter((group) => {
    if (moduleFilter && group.module !== moduleFilter) return false;
    if (!filter) return true;
    return group.permissions.some(
      (permission) =>
        permission.key.toLowerCase().includes(filter.toLowerCase()) ||
        permission.description.toLowerCase().includes(filter.toLowerCase()),
    );
  });

  if (loading)
    return <div className="text-center py-12 text-slate-500">Loading permission registry…</div>;
  if (error) return <div className="text-center py-12 text-rose-600">{error}</div>;

  return (
    <div>
      <PageHeader
        title="Permission registry"
        subtitle={`${catalogue.total} permissions across ${catalogue.groups.length} modules. Grant them through roles or per user.`}
      />

      <Panel className="mb-4">
        <div className="p-3 flex flex-col md:flex-row gap-2">
          <input
            className={`${inputClass} md:w-72`}
            placeholder="Filter permission keys"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
          <select
            className={`${inputClass} md:w-56`}
            value={moduleFilter}
            onChange={(event) => setModuleFilter(event.target.value)}
          >
            <option value="">All modules</option>
            {catalogue.groups.map((group) => (
              <option key={group.module} value={group.module}>
                {group.label}
              </option>
            ))}
          </select>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {groups.map((group) => (
          <Panel key={group.module}>
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">{group.label}</h2>
              <span className="text-xs text-slate-400">
                {group.permissions.length}
              </span>
            </div>
            <ul className="divide-y divide-slate-100">
              {group.permissions
                .filter(
                  (permission) =>
                    !filter ||
                    permission.key.toLowerCase().includes(filter.toLowerCase()) ||
                    permission.description
                      .toLowerCase()
                      .includes(filter.toLowerCase()),
                )
                .map((permission) => (
                  <li key={permission.key} className="px-4 py-2">
                    <code className="text-xs font-semibold text-primary-700">
                      {permission.key}
                    </code>
                    <p className="text-xs text-slate-500">{permission.description}</p>
                  </li>
                ))}
            </ul>
          </Panel>
        ))}
      </div>

      {groups.length === 0 && (
        <p className="text-center py-12 text-slate-500">No permissions match the filter.</p>
      )}
    </div>
  );
}
