import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Panel, inputClass, buttonSecondary } from "../../security/components/UI";
import { departmentSettingsService } from "../../../services/hotelAdmin/departmentSettingsService";
import { errorMessage } from "../../../services/http";
import ReadOnlySettingField from "./ReadOnlySettingField";

/**
 * Renders whatever the server exposed for this actor. Fields the actor may not
 * see never arrive, so this form cannot reveal a setting by accident; fields
 * they may only request are collected and sent with the rest, and the server
 * routes those into a change request instead of writing them.
 */
export default function DepartmentSettingsForm({
  detail,
  propertyId,
  onSaved,
}) {
  const fields = useMemo(
    () => (detail?.categories || []).flatMap((category) => category.fields),
    [detail],
  );

  const [draft, setDraft] = useState({});
  const [custom, setCustom] = useState({});
  const [customDraft, setCustomDraft] = useState({});
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const next = {};
    fields.forEach((field) => {
      next[field.path] = field.value;
    });
    setDraft(next);
    setCustom(detail?.custom || {});
    setCustomDraft(detail?.custom || {});
    setReason("");
    setError("");
  }, [detail, fields]);

  const changes = fields.filter(
    (field) =>
      JSON.stringify(draft[field.path]) !== JSON.stringify(field.value) &&
      field.editable !== false,
  );

  const waitingForApproval = changes.filter((field) => field.requestable);
  const editable = fields.filter((field) => field.editable);
  const requestable = fields.filter((field) => field.requestable && !field.editable);
  const customChanged =
    detail?.canEditCustom &&
    JSON.stringify(customDraft) !== JSON.stringify(custom);

  const submit = async (event) => {
    event.preventDefault();
    if (!changes.length && !customChanged) {
      toast("No changes to save");
      return;
    }

    const values = {};
    changes.forEach((field) => {
      values[field.path] = draft[field.path];
    });

    setSaving(true);
    setError("");
    try {
      const response = await departmentSettingsService.updateSettings(
        detail.department._id,
        {
          values,
          ...(customChanged ? { custom: customDraft } : {}),
          ...(propertyId ? { propertyId } : {}),
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        },
      );
      toast.success(response.data?.message || "Settings saved");
      setReason("");
      onSaved();
    } catch (err) {
      const message = errorMessage(err, "Failed to save settings");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const resetCategory = async (category) => {
    if (
      !window.confirm(
        `Reset ${category.label} to the catalogue defaults? This is recorded in the audit history.`,
      )
    ) {
      return;
    }
    try {
      const response = await departmentSettingsService.resetSettings(
        detail.department._id,
        {
          category: category.key,
          ...(propertyId ? { propertyId } : {}),
          reason: `Reset ${category.label}`,
        },
      );
      toast.success(response.data?.message || "Category reset");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to reset the category"));
    }
  };

  if (!editable.length && !requestable.length) {
    return (
      <Panel className="p-4">
        <p className="text-sm font-medium text-slate-700">
          You have view-only access to this department
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Ask the Hotel Administrator for edit or change-request permission on
          the settings you need.
        </p>
      </Panel>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {(detail.categories || []).map((category) => (
        <Panel key={category.key}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">
                {category.label}
              </h3>
              <p className="text-[11px] text-slate-500">
                {category.fields.length} setting
                {category.fields.length === 1 ? "" : "s"}
              </p>
            </div>
            {category.resetable && (
              <button
                type="button"
                className="text-xs font-medium text-rose-600 hover:text-rose-700"
                onClick={() => resetCategory(category)}
              >
                Reset category
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
            {category.fields.map((field) => (
              <ReadOnlySettingField
                key={field.path}
                field={field}
                value={draft[field.path]}
                onChange={(value) =>
                  setDraft((current) => ({ ...current, [field.path]: value }))
                }
              />
            ))}
          </div>
        </Panel>
      ))}

      <Panel>
        <div className="px-4 py-3 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-800">
            Custom settings
          </h3>
          <p className="text-[11px] text-slate-500">
            Key/value entries for site-specific rules the catalogue does not
            cover yet.
          </p>
        </div>
        <div className="p-4 space-y-2">
          {!detail.canEditCustom && (
            <p className="text-xs text-slate-500">
              Only the Hotel Administrator can edit custom settings.
            </p>
          )}
          {Object.entries(customDraft).length === 0 && (
            <p className="text-xs text-slate-400">No custom settings defined.</p>
          )}
          {Object.entries(customDraft).map(([key, value]) => (
            <div key={key} className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600 w-40 truncate">
                {key}
              </span>
              <input
                className={inputClass}
                value={value}
                disabled={!detail.canEditCustom}
                onChange={(event) =>
                  setCustomDraft((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
              />
            </div>
          ))}
          {detail.canEditCustom && (
            <div className="flex items-center gap-2 pt-2">
              <input
                className={`${inputClass} w-48`}
                placeholder="New setting name"
                id="custom-setting-name"
              />
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => {
                  const input = document.getElementById("custom-setting-name");
                  const key = (input?.value || "").trim();
                  if (!/^[a-zA-Z0-9_.-]{1,40}$/.test(key)) {
                    toast.error("Use letters, numbers, dots, dashes or underscores");
                    return;
                  }
                  setCustomDraft((current) => ({ ...current, [key]: "" }));
                  if (input) input.value = "";
                }}
              >
                Add setting
              </button>
            </div>
          )}
        </div>
      </Panel>

      <Panel className="p-4 space-y-3">
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1">
            Reason for the change
          </span>
          <textarea
            className={`${inputClass} min-h-[70px]`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Required for sensitive settings and change requests"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500">
            {changes.length} change{changes.length === 1 ? "" : "s"} ready
            {waitingForApproval.length
              ? ` · ${waitingForApproval.length} will wait for approval`
              : ""}
            {propertyId ? " · applied to this property only" : ""}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => {
                const next = {};
                fields.forEach((field) => {
                  next[field.path] = field.value;
                });
                setDraft(next);
                setCustomDraft(custom);
                setReason("");
              }}
            >
              Discard
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-50"
            >
              {saving
                ? "Saving…"
                : waitingForApproval.length
                  ? "Save and request approval"
                  : "Save changes"}
            </button>
          </div>
        </div>
      </Panel>
    </form>
  );
}
