import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { HiOutlineArrowLeft } from "react-icons/hi";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "../security/components/UI";

const CATEGORY_HINTS = {
  APPROVALS: "Requests waiting for you, decisions on your submissions",
  FINANCE: "Expenses, payroll, budgets and period closing",
  INVENTORY: "Purchase orders, stock counts and wastage approvals",
  RECEPTION: "Front desk and reservation escalations",
  SECURITY: "Account, role and access changes",
  REPORTS: "Scheduled report runs and exports",
  SYSTEM: "Hotel configuration and housekeeping alerts",
};

export default function NotificationPreferences() {
  const [categories, setCategories] = useState({});
  const [mutedTypes, setMutedTypes] = useState("");
  const [quietHours, setQuietHours] = useState({
    enabled: false,
    start: "22:00",
    end: "07:00",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    hotelAdminService
      .getNotificationPreferences()
      .then((res) => {
        const data = res.data.data || {};
        setCategories(data.categories || {});
        setMutedTypes((data.mutedTypes || []).join(", "));
        if (data.quietHours) setQuietHours(data.quietHours);
      })
      .catch((err) =>
        setError(errorMessage(err, "Failed to load your notification preferences")),
      )
      .finally(() => setLoading(false));
  }, []);

  const toggleCategory = (category) => {
    setCategories((prev) => ({
      ...prev,
      [category]: {
        ...(prev[category] || {}),
        inApp: prev[category]?.inApp === false,
      },
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        categories: Object.entries(categories).reduce((acc, [category, value]) => {
          acc[category] = {
            inApp: value?.inApp !== false,
            email: value?.email === true,
          };
          return acc;
        }, {}),
        mutedTypes: mutedTypes
          .split(",")
          .map((type) => type.trim())
          .filter(Boolean),
        quietHours,
      };
      const res = await hotelAdminService.updateNotificationPreferences(payload);
      const data = res.data.data || {};
      setCategories(data.categories || {});
      setMutedTypes((data.mutedTypes || []).join(", "));
      if (data.quietHours) setQuietHours(data.quietHours);
      toast.success("Preferences saved");
    } catch (err) {
      toast.error(errorMessage(err, "Could not save your preferences"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading preferences…</div>;
  }

  return (
    <div>
      <PageHeader
        title="Notification Preferences"
        subtitle="Choose which alerts reach you; muted categories are never stored for your account"
        actions={
          <Link to="/hotel-admin/notifications" className={buttonSecondary}>
            <HiOutlineArrowLeft className="w-4 h-4" /> Notification centre
          </Link>
        }
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Panel>
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Categories</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Turning a category off stops new notifications of that type from being
              created for you. Alerts already received stay in your notification centre.
            </p>
          </div>
          <ul className="divide-y divide-slate-100">
            {Object.keys(CATEGORY_HINTS).map((category) => {
              const enabled = categories[category]?.inApp !== false;
              return (
                <li
                  key={category}
                  className="px-4 py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{category}</p>
                    <p className="text-xs text-slate-500">{CATEGORY_HINTS[category]}</p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 text-primary-600"
                      checked={enabled}
                      onChange={() => toggleCategory(category)}
                    />
                    In-app
                  </label>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel>
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Quiet hours</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Quiet hours are saved with your profile so rosters and digests can respect
              them; urgent security notifications are never suppressed.
            </p>
          </div>
          <div className="p-4 flex flex-wrap items-end gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-primary-600"
                checked={Boolean(quietHours.enabled)}
                onChange={(event) =>
                  setQuietHours((prev) => ({ ...prev, enabled: event.target.checked }))
                }
              />
              Enable quiet hours
            </label>
            <label className="text-xs font-medium text-slate-600">
              From
              <input
                type="time"
                className={`${inputClass} mt-1 w-auto`}
                value={quietHours.start}
                disabled={!quietHours.enabled}
                onChange={(event) =>
                  setQuietHours((prev) => ({ ...prev, start: event.target.value }))
                }
              />
            </label>
            <label className="text-xs font-medium text-slate-600">
              To
              <input
                type="time"
                className={`${inputClass} mt-1 w-auto`}
                value={quietHours.end}
                disabled={!quietHours.enabled}
                onChange={(event) =>
                  setQuietHours((prev) => ({ ...prev, end: event.target.value }))
                }
              />
            </label>
          </div>
        </Panel>

        <Panel>
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Muted alert types</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact notification types to suppress, separated by commas. Leave empty to
              receive every type in the categories above.
            </p>
          </div>
          <div className="p-4">
            <input
              className={inputClass}
              placeholder="e.g. approval.comment, finance.budget-overrun"
              value={mutedTypes}
              onChange={(event) => setMutedTypes(event.target.value)}
            />
          </div>
        </Panel>

        <div className="flex justify-end">
          <button type="submit" className={buttonPrimary} disabled={saving}>
            {saving ? "Saving…" : "Save preferences"}
          </button>
        </div>
      </form>
    </div>
  );
}
