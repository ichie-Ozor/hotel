import React, { useEffect, useState } from "react";
import { settingsService } from "../../services/restaurantService";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

export default function Settings() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("restaurant.settings.manage");
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setForm(await settingsService.getSettings());
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Failed to load restaurant settings",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await settingsService.updateSettings({
        currency: form.currency,
        taxRate: Number(form.taxRate),
        serviceChargeEnabled: form.serviceChargeEnabled,
        serviceChargeRate: Number(form.serviceChargeRate),
        allowRoomCharge: form.allowRoomCharge,
        requireTableForDineIn: form.requireTableForDineIn,
        receiptFooter: form.receiptFooter,
      });
      setForm(updated);
      toast.success("Settings saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return <div className="p-8 text-slate-500">Loading settings...</div>;
  if (!form)
    return <div className="p-8 text-rose-600">Settings could not be loaded.</div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-2xl font-bold text-slate-800">Restaurant Settings</h2>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4"
      >
        <fieldset disabled={!canManage} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <label className="text-sm text-slate-600">
            Currency
            <input
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-600">
            Tax rate (%)
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-600">
            Service charge (%)
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.serviceChargeRate}
              onChange={(e) =>
                setForm({ ...form, serviceChargeRate: e.target.value })
              }
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-600">
            Receipt footer
            <input
              value={form.receiptFooter}
              onChange={(e) =>
                setForm({ ...form, receiptFooter: e.target.value })
              }
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </label>
        </div>

        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.serviceChargeEnabled}
            onChange={(e) =>
              setForm({ ...form, serviceChargeEnabled: e.target.checked })
            }
            className="h-4 w-4"
          />
          Apply a service charge to orders
        </label>
        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.allowRoomCharge}
            onChange={(e) =>
              setForm({ ...form, allowRoomCharge: e.target.checked })
            }
            className="h-4 w-4"
          />
          Allow charging restaurant orders to a guest folio
        </label>
        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.requireTableForDineIn}
            onChange={(e) =>
              setForm({ ...form, requireTableForDineIn: e.target.checked })
            }
            className="h-4 w-4"
          />
          Require a table for dine-in orders
        </label>

        <button
          type="submit"
          disabled={saving || !canManage}
          title={
            canManage ? undefined : "Your role cannot change restaurant settings"
          }
          className="bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-lg"
        >
          {saving ? "Saving..." : "Save settings"}
        </button>
        </fieldset>
        {!canManage && (
          <p className="text-sm text-slate-500">
            You can read these settings, but only a manager or an admin can
            change them.
          </p>
        )}
      </form>
    </div>
  );
}
