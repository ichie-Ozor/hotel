import { Panel } from "../../security/components/UI";

export default function DepartmentSettingsList({
  departments,
  selectedId,
  onSelect,
  loading,
}) {
  if (loading && !departments.length) {
    return (
      <Panel className="p-4 text-sm text-slate-500">Loading departments…</Panel>
    );
  }

  if (!departments.length) {
    return (
      <Panel className="p-4">
        <p className="text-sm font-medium text-slate-700">
          No departments available to configure
        </p>
        <p className="text-xs text-slate-500 mt-1">
          The Hotel Administrator assigns departments to you and grants the
          settings you may manage. Staff accounts never receive settings access.
        </p>
      </Panel>
    );
  }

  return (
    <Panel className="overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-800">Departments</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {departments.length} department{departments.length === 1 ? "" : "s"}{" "}
          available to you
        </p>
      </div>
      <ul className="divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
        {departments.map((department) => {
          const active = String(department._id) === String(selectedId);
          return (
            <li key={department._id}>
              <button
                type="button"
                onClick={() => onSelect(department._id)}
                className={`w-full text-left px-4 py-3 transition-colors ${
                  active ? "bg-primary-50" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-800 truncate">
                    {department.name}
                  </span>
                  <span className="text-[10px] uppercase text-slate-400">
                    {department.code}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {department.departmentTypeLabel}
                  {department.propertyId?.name
                    ? ` · ${department.propertyId.name}`
                    : " · Hotel-wide"}
                </p>
                <p className="text-[11px] mt-1">
                  {department.access?.admin ? (
                    <span className="text-primary-700 font-medium">
                      Full control
                    </span>
                  ) : (
                    <span className="text-slate-500">
                      {department.access?.settings || 0} setting
                      {(department.access?.settings || 0) === 1 ? "" : "s"}
                      {department.access?.actions?.length
                        ? ` · ${department.access.actions.join(", ")}`
                        : ""}
                    </span>
                  )}
                </p>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
