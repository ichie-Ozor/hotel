import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "../security/components/UI";
import { useAuth } from "../../context/AuthContext";

const SENSITIVE = ["general.currency", "general.timezone", "operations.allowBackdatedEntries"];

const read = (object, path) =>
  path.split(".").reduce((value, key) => (value == null ? value : value[key]), object);

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export default function HotelSettings() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission("hotel.settings.update");

  const [form, setForm] = useState(null);
  const [original, setOriginal] = useState(null);
  const [properties, setProperties] = useState([]);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([hotelAdminService.getSettings(), hotelAdminService.getProperties()])
      .then(([settingsRes, propertiesRes]) => {
        const { settings } = settingsRes.data.data;
        const next = {
          general: { ...settings.general },
          branding: { ...settings.branding },
          operations: {
            ...settings.operations,
            defaultPropertyId: settings.operations?.defaultPropertyId || "",
          },
          notifications: { ...settings.notifications },
        };
        setForm(next);
        setOriginal(next);
        setProperties(propertiesRes.data.data.records || []);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load hotel settings")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const setField = (path, value) => {
    setForm((current) => {
      const [group, field] = path.split(".");
      return { ...current, [group]: { ...current[group], [field]: value } };
    });
  };

  const sensitiveChanges = form && original
    ? SENSITIVE.filter(
        (path) => String(read(form, path) || "") !== String(read(original, path) || ""),
      )
    : [];

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await hotelAdminService.updateSettings({
        general: form.general,
        branding: form.branding,
        operations: {
          ...form.operations,
          defaultPropertyId: form.operations.defaultPropertyId || null,
        },
        notifications: form.notifications,
        reason,
      });
      toast.success(res.data.message);
      setReason("");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save hotel settings"));
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return <div className="text-center py-12 text-slate-500">Loading settings…</div>;
  if (error)
    return <div className="text-center py-12 text-rose-600">{error}</div>;
  if (!form) return null;

  return (
    <div>
      <PageHeader
        title="General settings"
        subtitle="Hotel-level defaults. Module settings (reception, finance, inventory…) stay with their modules."
        actions={
          <>
            <Link to="/hotel-admin/settings/history" className={buttonSecondary}>
              View history
            </Link>
            <button type="button" className={buttonSecondary} onClick={load}>
              Reload
            </button>
          </>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">General</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Display name" hint="Shown inside the app">
              <input
                className={inputClass}
                value={form.general.displayName}
                onChange={(event) => setField("general.displayName", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Timezone">
              <input
                className={inputClass}
                value={form.general.timezone}
                onChange={(event) => setField("general.timezone", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Currency">
              <input
                className={inputClass}
                value={form.general.currency}
                onChange={(event) => setField("general.currency", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Locale">
              <input
                className={inputClass}
                value={form.general.locale}
                onChange={(event) => setField("general.locale", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Date format">
              <input
                className={inputClass}
                value={form.general.dateFormat}
                onChange={(event) => setField("general.dateFormat", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Time format">
              <select
                className={inputClass}
                value={form.general.timeFormat}
                onChange={(event) => setField("general.timeFormat", event.target.value)}
                disabled={!canEdit}
              >
                <option value="24h">24 hour</option>
                <option value="12h">12 hour</option>
              </select>
            </Field>
            <Field label="Week starts on">
              <select
                className={inputClass}
                value={form.general.weekStartsOn}
                onChange={(event) =>
                  setField("general.weekStartsOn", event.target.value)
                }
                disabled={!canEdit}
              >
                <option value="MONDAY">Monday</option>
                <option value="SUNDAY">Sunday</option>
              </select>
            </Field>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Branding</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Logo URL">
              <input
                className={inputClass}
                value={form.branding.logoUrl}
                onChange={(event) => setField("branding.logoUrl", event.target.value)}
                disabled={!canEdit}
                placeholder="https://"
              />
            </Field>
            <Field label="Primary colour">
              <input
                className={inputClass}
                value={form.branding.primaryColor}
                onChange={(event) =>
                  setField("branding.primaryColor", event.target.value)
                }
                disabled={!canEdit}
                placeholder="#0f766e"
              />
            </Field>
            <Field label="Favicon URL">
              <input
                className={inputClass}
                value={form.branding.faviconUrl}
                onChange={(event) => setField("branding.faviconUrl", event.target.value)}
                disabled={!canEdit}
                placeholder="https://"
              />
            </Field>
            <Field label="Email sender name">
              <input
                className={inputClass}
                value={form.branding.emailFromName}
                onChange={(event) =>
                  setField("branding.emailFromName", event.target.value)
                }
                disabled={!canEdit}
              />
            </Field>
            <Field label="Email sender address">
              <input
                type="email"
                className={inputClass}
                value={form.branding.emailFromAddress}
                onChange={(event) =>
                  setField("branding.emailFromAddress", event.target.value)
                }
                disabled={!canEdit}
              />
            </Field>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Operations</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Default check-in time">
              <input
                className={inputClass}
                value={form.operations.defaultCheckInTime}
                onChange={(event) =>
                  setField("operations.defaultCheckInTime", event.target.value)
                }
                disabled={!canEdit}
                placeholder="14:00"
              />
            </Field>
            <Field label="Default check-out time">
              <input
                className={inputClass}
                value={form.operations.defaultCheckOutTime}
                onChange={(event) =>
                  setField("operations.defaultCheckOutTime", event.target.value)
                }
                disabled={!canEdit}
                placeholder="11:00"
              />
            </Field>
            <Field label="Default property">
              <select
                className={inputClass}
                value={form.operations.defaultPropertyId}
                onChange={(event) =>
                  setField("operations.defaultPropertyId", event.target.value)
                }
                disabled={!canEdit}
              >
                <option value="">No default property</option>
                {properties.map((property) => (
                  <option key={property._id} value={property._id}>
                    {property.name} ({property.code})
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-600 md:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(form.operations.allowBackdatedEntries)}
                onChange={(event) =>
                  setField("operations.allowBackdatedEntries", event.target.checked)
                }
                disabled={!canEdit}
              />
              Allow backdated operational entries
            </label>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Notifications</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={Boolean(form.notifications.emailEnabled)}
                onChange={(event) =>
                  setField("notifications.emailEnabled", event.target.checked)
                }
                disabled={!canEdit}
              />
              Email notifications enabled
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={Boolean(form.notifications.lowStockAlerts)}
                onChange={(event) =>
                  setField("notifications.lowStockAlerts", event.target.checked)
                }
                disabled={!canEdit}
              />
              Low stock alerts
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={Boolean(form.notifications.dailySummary)}
                onChange={(event) =>
                  setField("notifications.dailySummary", event.target.checked)
                }
                disabled={!canEdit}
              />
              Daily summary
            </label>
            <Field label="Daily summary time">
              <input
                className={inputClass}
                value={form.notifications.dailySummaryTime}
                onChange={(event) =>
                  setField("notifications.dailySummaryTime", event.target.value)
                }
                disabled={!canEdit}
                placeholder="07:00"
              />
            </Field>
          </div>
        </Panel>

        {canEdit && (
          <Panel>
            <div className="p-4 space-y-3">
              {sensitiveChanges.length > 0 && (
                <p className="text-xs font-medium text-amber-700">
                  A reason is required for: {sensitiveChanges.join(", ")}
                </p>
              )}
              <Field
                label="Reason for change"
                hint="Stored with the configuration history row"
              >
                <textarea
                  rows={2}
                  className={inputClass}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </Field>
              <div className="flex justify-end">
                <button type="submit" className={buttonPrimary} disabled={saving}>
                  {saving ? "Saving…" : "Save settings"}
                </button>
              </div>
            </div>
          </Panel>
        )}
      </form>
    </div>
  );
}
