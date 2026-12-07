import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Modal, inputClass, buttonSecondary } from "../../security/components/UI";
import { departmentSettingsService } from "../../../services/hotelAdmin/departmentSettingsService";
import { errorMessage } from "../../../services/http";

const LEVELS = [
  { value: "NONE", label: "No access" },
  { value: "VIEW", label: "View only" },
  { value: "REQUEST", label: "Change needs approval" },
  { value: "EDIT", label: "Allowed to edit" },
];

export default function ManagerPermissionEditor({
  open,
  departmentId,
  catalogue,
  candidates,
  delegation,
  onClose,
  onSaved,
}) {
  const [userId, setUserId] = useState("");
  const [settings, setSettings] = useState({});
  const [actions, setActions] = useState({});
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (delegation) {
      setUserId(String(delegation.userId?._id || delegation.userId));
      setSettings(delegation.settings || {});
      setActions(delegation.actions || {});
      setNote(delegation.note || "");
    } else {
      setUserId(candidates[0]?._id ? String(candidates[0]._id) : "");
      setSettings({});
      setActions({});
      setNote("");
    }
    setError("");
  }, [open, delegation, candidates]);

  const setLevel = (path, level) =>
    setSettings((current) => ({ ...current, [path]: level }));

  const setWholeCategory = (category, level) =>
    setSettings((current) => {
      const next = { ...current };
      category.fields.forEach((field) => {
        next[field.path] = level;
      });
      return next;
    });

  const save = async () => {
    if (!userId) {
      setError("Choose a staff member first");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await departmentSettingsService.setDelegation(
        departmentId,
        userId,
        { settings, actions, note: note.trim() || undefined },
      );
      toast.success(
        response.data?.message || "Delegated permissions saved",
      );
      onSaved();
      onClose();
    } catch (err) {
      const message = errorMessage(err, "Failed to save the delegation");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={delegation ? "Edit delegated permissions" : "Delegate settings access"}
      onClose={onClose}
      wide
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" className={buttonSecondary} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save delegation"}
          </button>
        </div>
      }
    >
      <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1">
            Staff member assigned to this department
          </span>
          <select
            className={inputClass}
            value={userId}
            disabled={Boolean(delegation)}
            onChange={(event) => setUserId(event.target.value)}
          >
            <option value="">Choose a staff member…</option>
            {candidates.map((candidate) => (
              <option key={candidate._id} value={candidate._id}>
                {candidate.firstName} {candidate.lastName} · {candidate.role}
              </option>
            ))}
          </select>
          <span className="block text-[11px] text-slate-400 mt-1">
            Only accounts already assigned to this department can be delegated
            its settings.
          </span>
        </label>

        <div className="space-y-3">
          {(catalogue.categories || []).map((category) => (
            <div
              key={category.key}
              className="rounded-lg border border-slate-200 overflow-hidden"
            >
              <div className="flex items-center justify-between px-3 py-2 bg-slate-50">
                <p className="text-xs font-semibold text-slate-700">
                  {category.label}
                </p>
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    className="text-slate-600 hover:text-primary-700"
                    onClick={() => setWholeCategory(category, "VIEW")}
                  >
                    All view
                  </button>
                  <button
                    type="button"
                    className="text-slate-600 hover:text-primary-700"
                    onClick={() => setWholeCategory(category, "EDIT")}
                  >
                    All edit
                  </button>
                  <button
                    type="button"
                    className="text-slate-600 hover:text-primary-700"
                    onClick={() => setWholeCategory(category, "NONE")}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {category.fields.map((field) => (
                  <div
                    key={field.path}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <div>
                      <p className="text-xs text-slate-700">{field.label}</p>
                      {(field.protectedPolicy || field.sensitive) && (
                        <p className="text-[10px] text-amber-600">
                          {field.protectedPolicy
                            ? "Protected hotel-wide policy"
                            : "Sensitive setting"}
                        </p>
                      )}
                    </div>
                    <select
                      className={`${inputClass} w-48`}
                      value={settings[field.path] || "NONE"}
                      onChange={(event) => setLevel(field.path, event.target.value)}
                    >
                      {LEVELS.map((level) => (
                        <option key={level.value} value={level.value}>
                          {level.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-slate-200 p-3 space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            Department actions
          </p>
          {(catalogue.actions || []).map((action) => (
            <label
              key={action.key}
              className="flex items-start gap-2 text-xs text-slate-600"
            >
              <input
                type="checkbox"
                className="mt-0.5"
                checked={Boolean(actions[action.key])}
                onChange={(event) =>
                  setActions((current) => ({
                    ...current,
                    [action.key]: event.target.checked,
                  }))
                }
              />
              <span>
                <span className="font-medium text-slate-800">{action.label}</span>
                <span className="block text-[11px] text-slate-500">
                  {action.description}
                </span>
              </span>
            </label>
          ))}
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1">
            Note (recorded in the audit history)
          </span>
          <input
            className={inputClass}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Why this access is being granted"
          />
        </label>
      </div>
    </Modal>
  );
}
