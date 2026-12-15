import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { workforceService } from "../../services/hotelAdmin/workforceService";
import { departmentSettingsService } from "../../services/hotelAdmin/departmentSettingsService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Badge,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  confirmAction,
} from "../security/components/UI";

/**
 * Manager assignment per department.
 *
 * The department's policy decides whether one manager or several may be active.
 * Appointing grants the settings the appointment carries; ending it revokes
 * exactly that grant. Replaced appointments keep their history and the person
 * keeps their account.
 */

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

const POSITION_LABELS = {
  MANAGER: "Manager",
  ASSISTANT_MANAGER: "Assistant manager",
  SUPERVISOR: "Supervisor",
};

const formatDate = (value) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString();
  } catch (error) {
    return "—";
  }
};

export default function DepartmentManagers() {
  const [departments, setDepartments] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [policy, setPolicy] = useState({
    managerPolicy: "SINGLE",
    allowAssistantManagers: true,
  });
  const [appointment, setAppointment] = useState({
    userId: "",
    position: "MANAGER",
    replace: false,
    effectiveFrom: "",
    reason: "",
  });
  const [saving, setSaving] = useState(false);
  const [managerPermissions, setManagerPermissions] = useState([]);
  const [savingPermissions, setSavingPermissions] = useState(false);

  useEffect(() => {
    departmentSettingsService
      .listDepartments()
      .then((res) => {
        const records = res.data.data?.records || [];
        setDepartments(records);
        if (records.length) setSelectedId(String(records[0]._id));
      })
      .catch((err) => setError(errorMessage(err, "Failed to load departments")));
  }, []);

  const load = () => {
    if (!selectedId) return;
    setLoading(true);
    setError("");
    workforceService
      .getDepartmentManagers(selectedId)
      .then((res) => {
        const data = res.data.data;
        setDetail(data);
        setPolicy({
          managerPolicy: data.department.managerPolicy || "SINGLE",
          allowAssistantManagers: data.department.allowAssistantManagers !== false,
        });
        setAppointment((prev) => ({ ...prev, replace: false, userId: "" }));
        setManagerPermissions(data.managerPermissions || []);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load managers")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const candidates = useMemo(
    () => (detail?.candidates || []).filter((candidate) => !candidate.currentPosition),
    [detail],
  );

  const canManage = Boolean(detail?.canManage);
  const managers = detail?.managers || [];
  const assistants = detail?.assistants || [];
  const policyIsSingle = policy.managerPolicy === "SINGLE";

  const savePolicy = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      await workforceService.setManagerPolicy(selectedId, policy);
      toast.success("Manager policy updated");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update the policy"));
    } finally {
      setSaving(false);
    }
  };

  const submitAppointment = async (event) => {
    event.preventDefault();
    if (!appointment.userId) {
      toast.error("Choose the person to appoint");
      return;
    }
    setSaving(true);
    try {
      await workforceService.appointManager(selectedId, {
        userId: appointment.userId,
        position: appointment.position,
        replace: appointment.replace,
        effectiveFrom: appointment.effectiveFrom || undefined,
        reason: appointment.reason,
      });
      toast.success("Managerial appointment created");
      setAppointment({
        userId: "",
        position: "MANAGER",
        replace: false,
        effectiveFrom: "",
        reason: "",
      });
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to appoint"));
    } finally {
      setSaving(false);
    }
  };

  const endAppointment = async (row) => {
    if (!confirmAction(`End ${row.user?.name || "this"}'s appointment?`)) return;
    try {
      await workforceService.endAppointment(
        row._id,
        "Ended from the manager assignment screen",
      );
      toast.success("Appointment ended");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to end the appointment"));
    }
  };

  const canSetManagerPermissions = Boolean(detail?.canSetManagerPermissions);

  const toggleManagerPermission = (key) =>
    setManagerPermissions((current) =>
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key],
    );

  const saveManagerPermissions = async () => {
    if (!selectedId) return;
    setSavingPermissions(true);
    try {
      await workforceService.setManagerPermissions(
        selectedId,
        managerPermissions,
      );
      toast.success("Manager permissions updated");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update the permissions"));
    } finally {
      setSavingPermissions(false);
    }
  };

  const renderPositionRows = (rows, emptyMessage) =>
    rows.length ? (
      rows.map((row) => (
        <tr key={row._id}>
          <td className={tdClass}>
            <p className="font-medium text-slate-800">{row.user?.name || "—"}</p>
            <p className="text-[11px] text-slate-500">{row.user?.email}</p>
          </td>
          <td className={tdClass}>{POSITION_LABELS[row.position] || row.position}</td>
          <td className={tdClass}>{formatDate(row.effectiveFrom)}</td>
          <td className={tdClass}>{row.appointedByName || "—"}</td>
          <td className={tdClass}>
            {canManage && (
              <button
                type="button"
                className="text-xs text-red-600 hover:underline"
                onClick={() => endAppointment(row)}
              >
                End appointment
              </button>
            )}
          </td>
        </tr>
      ))
    ) : (
      <EmptyRow colSpan={5} message={emptyMessage} />
    );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Department Managers"
        subtitle="Appoint managers, assistants and supervisors, and control how many may serve at once"
        actions={
          <select
            className={`${inputClass} min-w-[220px]`}
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {!departments.length && <option value="">No departments available</option>}
            {departments.map((department) => (
              <option key={department._id} value={department._id}>
                {department.name}
              </option>
            ))}
          </select>
        }
      />

      {error && <Panel className="p-4 text-sm text-red-600">{error}</Panel>}

      {detail && (
        <>
          <Panel className="p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="min-w-[180px]">
                <Field
                  label="Manager policy"
                  hint={
                    policyIsSingle
                      ? "One active manager; appointing another replaces them."
                      : "Several managers may serve at the same time."
                  }
                >
                  <select
                    className={inputClass}
                    value={policy.managerPolicy}
                    disabled={!canManage}
                    onChange={(event) =>
                      setPolicy((prev) => ({
                        ...prev,
                        managerPolicy: event.target.value,
                      }))
                    }
                  >
                    <option value="SINGLE">Single manager</option>
                    <option value="MULTIPLE">Multiple managers</option>
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 pb-1">
                <input
                  type="checkbox"
                  checked={policy.allowAssistantManagers}
                  disabled={!canManage}
                  onChange={(event) =>
                    setPolicy((prev) => ({
                      ...prev,
                      allowAssistantManagers: event.target.checked,
                    }))
                  }
                />
                Allow assistant managers and supervisors
              </label>
              {canManage && (
                <button
                  type="button"
                  className={buttonSecondary}
                  onClick={savePolicy}
                  disabled={saving}
                >
                  Save policy
                </button>
              )}
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-800">Managers</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {managers.length} active manager{managers.length === 1 ? "" : "s"} in{" "}
                {detail.department.name}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className={thClass}>Person</th>
                    <th className={thClass}>Position</th>
                    <th className={thClass}>Since</th>
                    <th className={thClass}>Appointed by</th>
                    <th className={thClass} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {renderPositionRows(managers, "No manager appointed yet")}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-800">
                Assistants and supervisors
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className={thClass}>Person</th>
                    <th className={thClass}>Position</th>
                    <th className={thClass}>Since</th>
                    <th className={thClass}>Appointed by</th>
                    <th className={thClass} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {renderPositionRows(assistants, "No assistants or supervisors")}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-800">
                  Manager permissions
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Extra permissions every manager of {detail.department.name}{" "}
                  gets on top of their role. They apply only while the
                  appointment is active.
                </p>
              </div>
              <span className="text-xs text-slate-500">
                {managerPermissions.length} selected
              </span>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-2 max-h-72 overflow-y-auto">
              {(detail.permissionCatalogue?.groups || []).map((group) => (
                <div
                  key={group.module}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.permissions.map((permission) => (
                      <label
                        key={permission.key}
                        className="flex items-start gap-2 text-xs text-slate-600"
                      >
                        <input
                          type="checkbox"
                          checked={managerPermissions.includes(permission.key)}
                          disabled={!canSetManagerPermissions || savingPermissions}
                          onChange={() => toggleManagerPermission(permission.key)}
                        />
                        <span>{permission.description}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {canSetManagerPermissions ? (
              <button
                type="button"
                className={`${buttonSecondary} mt-3`}
                onClick={saveManagerPermissions}
                disabled={savingPermissions}
              >
                {savingPermissions ? "Saving…" : "Save manager permissions"}
              </button>
            ) : (
              <p className="text-[11px] text-slate-500 mt-3">
                Only a hotel administrator can change these permissions.
              </p>
            )}
          </Panel>

          {canManage && (
            <Panel className="p-4">
              <h2 className="text-sm font-semibold text-slate-800 mb-3">
                Appoint someone
              </h2>
              <form className="grid grid-cols-5 gap-3 items-end" onSubmit={submitAppointment}>
                <Field label="Person" hint="Only active accounts already in this department">
                  <select
                    className={inputClass}
                    value={appointment.userId}
                    onChange={(event) =>
                      setAppointment((prev) => ({
                        ...prev,
                        userId: event.target.value,
                      }))
                    }
                  >
                    <option value="">Choose…</option>
                    {candidates.map((candidate) => (
                      <option key={candidate._id} value={candidate._id}>
                        {candidate.name} {candidate.assigned ? "" : "(not posted here)"}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Position">
                  <select
                    className={inputClass}
                    value={appointment.position}
                    onChange={(event) =>
                      setAppointment((prev) => ({
                        ...prev,
                        position: event.target.value,
                      }))
                    }
                  >
                    <option value="MANAGER">Manager</option>
                    <option value="ASSISTANT_MANAGER">Assistant manager</option>
                    <option value="SUPERVISOR">Supervisor</option>
                  </select>
                </Field>
                <Field label="Effective from">
                  <input
                    type="date"
                    className={inputClass}
                    value={appointment.effectiveFrom}
                    onChange={(event) =>
                      setAppointment((prev) => ({
                        ...prev,
                        effectiveFrom: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Reason">
                  <input
                    className={inputClass}
                    value={appointment.reason}
                    onChange={(event) =>
                      setAppointment((prev) => ({
                        ...prev,
                        reason: event.target.value,
                      }))
                    }
                  />
                </Field>
                <button type="submit" className={buttonPrimary} disabled={saving}>
                  {saving ? "Saving…" : "Appoint"}
                </button>
              </form>

              {appointment.position === "MANAGER" &&
                policyIsSingle &&
                managers.length > 0 && (
                  <label className="flex items-start gap-2 text-sm text-slate-700 mt-3">
                    <input
                      type="checkbox"
                      checked={appointment.replace}
                      onChange={(event) =>
                        setAppointment((prev) => ({
                          ...prev,
                          replace: event.target.checked,
                        }))
                      }
                    />
                    <span>
                      Replace the current manager
                      <span className="block text-[11px] text-slate-500">
                        The current appointment ends with its history kept; the
                        person keeps their account and any manual delegation.
                      </span>
                    </span>
                  </label>
                )}

              <p className="text-[11px] text-slate-500 mt-3">
                An appointment grants this department's settings (ordinary settings
                editable, financial and security policies request-only) until it
                ends. You cannot appoint yourself.
              </p>
            </Panel>
          )}

          <Panel className="overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-800">
                Appointment history
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className={thClass}>Person</th>
                    <th className={thClass}>Position</th>
                    <th className={thClass}>Started</th>
                    <th className={thClass}>Ended</th>
                    <th className={thClass}>Ended by</th>
                    <th className={thClass}>Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(detail.history || []).length ? (
                    detail.history.map((row) => (
                      <tr key={row._id}>
                        <td className={tdClass}>{row.user?.name || "—"}</td>
                        <td className={tdClass}>
                          <Badge value={row.position} />
                        </td>
                        <td className={tdClass}>{formatDate(row.effectiveFrom)}</td>
                        <td className={tdClass}>{formatDate(row.endedAt)}</td>
                        <td className={tdClass}>{row.endedByName || "—"}</td>
                        <td className={tdClass}>{row.endReason || "—"}</td>
                      </tr>
                    ))
                  ) : (
                    <EmptyRow colSpan={6} message="No ended appointments" />
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {!detail && loading && (
        <Panel className="p-4 text-sm text-slate-500">Loading managers…</Panel>
      )}
    </div>
  );
}
