import { useMemo, useState } from "react";
import { inputClass } from "../../security/components/UI";

/**
 * Permission checklist used by the people screen.
 *
 * A permission the chosen role already grants is shown checked and locked: the
 * role supplies it, so unticking it would not take it away. Every other ticked
 * permission is an extra permission saved on the account itself.
 */
export default function PermissionPicker({
  groups = [],
  rolePermissions = [],
  selected = [],
  onToggle,
  busy = false,
}) {
  const [query, setQuery] = useState("");

  const roleSet = useMemo(() => new Set(rolePermissions), [rolePermissions]);
  const chosen = useMemo(() => new Set(selected), [selected]);
  const total = useMemo(
    () => new Set([...rolePermissions, ...selected]).size,
    [rolePermissions, selected],
  );

  const visibleGroups = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return groups;
    return groups
      .map((group) => ({
        ...group,
        permissions: group.permissions.filter(
          (permission) =>
            permission.key.toLowerCase().includes(term) ||
            String(permission.description || "")
              .toLowerCase()
              .includes(term),
        ),
      }))
      .filter((group) => group.permissions.length);
  }, [groups, query]);

  if (!groups.length) {
    return (
      <p className="text-[11px] text-slate-500">
        The permission list is not available for this account. The role still
        applies.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          className={`${inputClass} max-w-xs`}
          placeholder="Find a permission"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <p className="text-[11px] text-slate-500">
          {roleSet.size} from the role · {chosen.size} extra · {total} in total
        </p>
      </div>

      <p className="text-[11px] text-slate-500">
        Boxes marked “role” come from the role. Every account with this role gets
        them when it signs in, so they are locked here. The other boxes are
        saved on this account only.
      </p>

      <div className="border border-slate-200 rounded-lg max-h-64 overflow-y-auto divide-y divide-slate-100">
        {!visibleGroups.length && (
          <p className="px-3 py-4 text-xs text-slate-500">
            No permission matches "{query}".
          </p>
        )}
        {visibleGroups.map((group) => (
          <div key={group.module} className="px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              {group.label}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1">
              {group.permissions.map((permission) => {
                const fromRole = roleSet.has(permission.key);
                const isOn = fromRole || chosen.has(permission.key);
                return (
                  <label
                    key={permission.key}
                    className={`flex items-start gap-2 text-xs ${
                      fromRole ? "text-slate-500" : "text-slate-700"
                    }`}
                    title={permission.description}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={isOn}
                      disabled={fromRole || busy || !onToggle}
                      onChange={() => onToggle?.(permission.key)}
                    />
                    <span>
                      {permission.description || permission.key}
                      {fromRole && (
                        <span className="ml-1 text-[10px] uppercase text-slate-400">
                          role
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
