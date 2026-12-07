import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Badge,
  Modal,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
} from "../security/components/UI";

const money = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

const blankLevel = (index) => ({
  name: `Level ${index + 1}`,
  minAmount: 0,
  maxAmount: "",
  approverRoles: [],
  approverIds: [],
});

export default function ApprovalWorkflows() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getApprovalWorkflows()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load approval routes")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openEditor = (workflow) => {
    setSaveError("");
    setEditing({
      requestType: workflow.requestType,
      label: workflow.label,
      isActive: workflow.isActive,
      reason: "",
      levels: (workflow.levels || []).map((level) => ({
        name: level.name || "",
        minAmount: level.minAmount ?? 0,
        maxAmount: level.maxAmount === null ? "" : level.maxAmount,
        approverRoles: level.approverRoles || [],
        approverIds: level.approverIds || [],
      })),
    });
  };

  const patchLevel = (index, patch) => {
    setEditing((current) => ({
      ...current,
      levels: current.levels.map((level, position) =>
        position === index ? { ...level, ...patch } : level,
      ),
    }));
  };

  const toggleRole = (index, role) => {
    const level = editing.levels[index];
    const next = level.approverRoles.includes(role)
      ? level.approverRoles.filter((entry) => entry !== role)
      : [...level.approverRoles, role];
    patchLevel(index, { approverRoles: next });
  };

  const save = async () => {
    setSaving(true);
    setSaveError("");
    try {
      await hotelAdminService.updateApprovalWorkflow(editing.requestType, {
        isActive: editing.isActive,
        reason: editing.reason,
        levels: editing.levels.map((level) => ({
          name: level.name,
          minAmount: Number(level.minAmount) || 0,
          maxAmount: level.maxAmount === "" ? null : Number(level.maxAmount),
          approverRoles: level.approverRoles,
          approverIds: level.approverIds,
        })),
      });
      setEditing(null);
      load();
    } catch (err) {
      setSaveError(errorMessage(err, "The approval route could not be saved"));
    } finally {
      setSaving(false);
    }
  };

  const workflows = data?.workflows || [];
  const roles = data?.roles || [];

  return (
    <div>
      <PageHeader
        title="Approval routes"
        subtitle="How many signatures each document type needs and who may give them"
        actions={
          <>
            <Link to="/hotel-admin/approvals" className={buttonSecondary}>
              Approval centre
            </Link>
            <button type="button" className={buttonSecondary} onClick={load}>
              Refresh
            </button>
          </>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !data && <p className="text-sm text-slate-500">Loading approval routes…</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {workflows.map((workflow) => (
          <Panel key={workflow.requestType}>
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-slate-800">{workflow.label}</h2>
                  {workflow.isDefault ? (
                    <Badge value="DEFAULT" />
                  ) : (
                    <Badge value={workflow.isActive ? "ACTIVE" : "DISABLED"} />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Approving needs {workflow.actPermission}
                </p>
              </div>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => openEditor(workflow)}
              >
                Configure
              </button>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 space-y-2">
              {(workflow.levels || []).map((level) => (
                <div key={level.level} className="text-sm">
                  <p className="text-slate-800">
                    <span className="font-semibold">{level.level}.</span>{" "}
                    {level.name || `Level ${level.level}`}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    From {money(level.minAmount)}
                    {level.maxAmount !== null && level.maxAmount !== undefined
                      ? ` • up to ${money(level.maxAmount)}`
                      : " • no upper limit"}
                    {level.approverRoles?.length
                      ? ` • ${level.approverRoles.join(", ")}`
                      : " • any approver with the permission"}
                  </p>
                </div>
              ))}
              {workflow.isDefault && (
                <p className="text-[11px] text-slate-400">
                  No saved route: the default applies until you configure this type.
                </p>
              )}
            </div>
          </Panel>
        ))}
      </div>

      {data?.notes?.length > 0 && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">Notes</p>
          <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1">
            {data.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        wide
        title={editing ? `${editing.label} approval route` : "Approval route"}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setEditing(null)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className={buttonPrimary}
              onClick={save}
              disabled={saving || !editing?.levels?.length}
            >
              {saving ? "Saving…" : "Save route"}
            </button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(event) =>
                  setEditing({ ...editing, isActive: event.target.checked })
                }
              />
              Use this route (uncheck to fall back to the default)
            </label>

            <div className="space-y-3">
              {editing.levels.map((level, index) => (
                <div key={index} className="rounded-lg border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Level {index + 1}
                    </p>
                    {editing.levels.length > 1 && (
                      <button
                        type="button"
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            levels: editing.levels.filter((_, position) => position !== index),
                          })
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    className={inputClass}
                    placeholder="Level name"
                    value={level.name}
                    onChange={(event) => patchLevel(index, { name: event.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-slate-500">
                      Applies from amount
                      <input
                        type="number"
                        min="0"
                        className={inputClass}
                        value={level.minAmount}
                        onChange={(event) =>
                          patchLevel(index, { minAmount: event.target.value })
                        }
                      />
                    </label>
                    <label className="text-[11px] text-slate-500">
                      May approve up to (blank = no limit)
                      <input
                        type="number"
                        min="0"
                        className={inputClass}
                        value={level.maxAmount}
                        onChange={(event) =>
                          patchLevel(index, { maxAmount: event.target.value })
                        }
                      />
                    </label>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 mb-1">
                      Restricted to roles (none = any approver with the permission)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {roles.map((role) => (
                        <label
                          key={role}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600"
                        >
                          <input
                            type="checkbox"
                            checked={level.approverRoles.includes(role)}
                            onChange={() => toggleRole(index, role)}
                          />
                          {role}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              className={buttonSecondary}
              onClick={() =>
                setEditing({
                  ...editing,
                  levels: [...editing.levels, blankLevel(editing.levels.length)],
                })
              }
              disabled={editing.levels.length >= 5}
            >
              Add level
            </button>

            <label className="block text-[11px] text-slate-500">
              Reason for this change
              <input
                className={inputClass}
                value={editing.reason}
                onChange={(event) => setEditing({ ...editing, reason: event.target.value })}
              />
            </label>

            {saveError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
                {saveError}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
