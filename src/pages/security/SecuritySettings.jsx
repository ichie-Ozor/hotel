import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { securityService } from "../../services/security/securityService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/UI";

const NUMBER_FIELDS = [
  ["maxFailedLoginAttempts", "Maximum failed login attempts", 1, 50],
  ["lockoutMinutes", "Lockout duration (minutes)", 1, 1440],
  ["sessionHours", "Session lifetime (hours)", 1, 720],
  ["passwordMinLength", "Minimum password length", 6, 64],
  ["passwordResetTokenMinutes", "Password reset token validity (minutes)", 5, 1440],
  ["auditRetentionDays", "Audit log retention (days)", 30, 3650],
  ["employeeRecordRetentionYears", "Employee record retention (years)", 1, 50],
];

const BOOLEAN_FIELDS = [
  ["requireStrongPassword", "Require upper case, lower case and a number in passwords"],
  ["enforceSessionRevocation", "Revoke sessions immediately when an account is disabled"],
  ["allowMultipleRoles", "Allow users to hold more than one role"],
];

export default function SecuritySettings() {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    securityService
      .getSettings()
      .then((res) => setForm(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load settings")))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload = {};
      NUMBER_FIELDS.forEach(([key]) => {
        payload[key] = Number(form[key]);
      });
      BOOLEAN_FIELDS.forEach(([key]) => {
        payload[key] = Boolean(form[key]);
      });
      const res = await securityService.updateSettings(payload);
      setForm(res.data.data);
      toast.success("Security settings saved");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return <div className="text-center py-12 text-slate-500">Loading settings…</div>;
  if (error) return <div className="text-center py-12 text-rose-600">{error}</div>;

  return (
    <div>
      <PageHeader
        title="Security settings"
        subtitle="Authentication, session and retention policy for this hotel"
        actions={
          <button className={buttonPrimary} disabled={saving} onClick={save}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel>
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Authentication</h2>
          </div>
          <div className="p-4 space-y-3">
            {NUMBER_FIELDS.slice(0, 5).map(([key, label, min, max]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                  {label}
                </label>
                <input
                  type="number"
                  min={min}
                  max={max}
                  className={inputClass}
                  value={form[key] ?? ""}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, [key]: event.target.value }))
                  }
                />
              </div>
            ))}
            {BOOLEAN_FIELDS.map(([key, label]) => (
              <label key={key} className="flex items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={Boolean(form[key])}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, [key]: event.target.checked }))
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </Panel>

        <Panel>
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">
              Data retention
            </h2>
          </div>
          <div className="p-4 space-y-3">
            {NUMBER_FIELDS.slice(5).map(([key, label, min, max]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                  {label}
                </label>
                <input
                  type="number"
                  min={min}
                  max={max}
                  className={inputClass}
                  value={form[key] ?? ""}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, [key]: event.target.value }))
                  }
                />
              </div>
            ))}
            <p className="text-xs text-slate-500">
              Audit records are never editable or deletable from the application.
              Retention changes only affect the scheduled archival job.
            </p>
            {form.updatedAt && (
              <p className="text-[11px] text-slate-400">
                Last updated {new Date(form.updatedAt).toLocaleString("en-NG")}
              </p>
            )}
          </div>
        </Panel>
      </div>

      <div className="mt-4">
        <button className={buttonSecondary} disabled={saving} onClick={save}>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
