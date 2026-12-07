import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { kitchenService } from "../../services/kitchen/kitchen";
import {
  Button,
  Card,
  Field,
  PageHeader,
  Spinner,
  inputClass,
} from "./ui";

const TOGGLES = [
  {
    key: "deductStockOnPreparation",
    label: "Deduct stock when preparation starts",
    hint: "Ingredients are consumed once per order item, guarded against duplicates.",
  },
  {
    key: "allowNegativeStock",
    label: "Allow negative stock",
    hint: "When off, preparation fails if the kitchen does not have enough stock.",
  },
  {
    key: "requireQualityCheck",
    label: "Require quality checks",
    hint: "Items cannot be marked ready until a quality check has passed.",
  },
  {
    key: "autoCompleteReadyOrders",
    label: "Auto-complete ready orders",
    hint: "Reserved for waiters confirming collection.",
  },
];

export default function KitchenSettings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    kitchenService
      .getSettings()
      .then((data) => setSettings(data))
      .catch((error) =>
        toast.error(error.response?.data?.message || "Failed to load settings"),
      )
      .finally(() => setLoading(false));
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await kitchenService.updateSettings({
        deductStockOnPreparation: settings.deductStockOnPreparation,
        allowNegativeStock: settings.allowNegativeStock,
        requireQualityCheck: settings.requireQualityCheck,
        autoCompleteReadyOrders: settings.autoCompleteReadyOrders,
        wastageApprovalThreshold: Number(settings.wastageApprovalThreshold) || 0,
        delayGraceMinutes: Number(settings.delayGraceMinutes) || 0,
        defaultPreparationMinutes: Number(settings.defaultPreparationMinutes) || 15,
        currency: settings.currency,
      });
      setSettings(updated);
      toast.success("Kitchen settings saved");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading settings" />;
  if (!settings) return null;

  return (
    <div className="p-4 sm:p-6 max-w-4xl">
      <PageHeader
        title="Kitchen Settings"
        subtitle="Stock policy, delay thresholds and quality requirements"
        icon="⚙️"
      />

      <form onSubmit={save} className="space-y-4">
        <Card className="p-4">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Stock policy</h2>
          <div className="space-y-3">
            {TOGGLES.map((toggle) => (
              <label key={toggle.key} className="flex items-start justify-between gap-4 border border-slate-200 rounded-lg px-3 py-2">
                <span>
                  <span className="block text-sm font-medium text-slate-700">{toggle.label}</span>
                  <span className="block text-[11px] text-slate-400">{toggle.hint}</span>
                </span>
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={Boolean(settings[toggle.key])}
                  onChange={(event) =>
                    setSettings({ ...settings, [toggle.key]: event.target.checked })
                  }
                />
              </label>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-bold uppercase text-slate-600 mb-3">Thresholds</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Wastage auto-approval threshold" hint="Waste costing at or below this is auto-approved; above it needs a manager.">
              <input type="number" min="0" className={inputClass} value={settings.wastageApprovalThreshold} onChange={(event) => setSettings({ ...settings, wastageApprovalThreshold: event.target.value })} />
            </Field>
            <Field label="Delay grace period (minutes)" hint="Added to the estimated prep time before an order is flagged delayed.">
              <input type="number" min="0" className={inputClass} value={settings.delayGraceMinutes} onChange={(event) => setSettings({ ...settings, delayGraceMinutes: event.target.value })} />
            </Field>
            <Field label="Default preparation minutes" hint="Used when a menu item has no estimate.">
              <input type="number" min="1" className={inputClass} value={settings.defaultPreparationMinutes} onChange={(event) => setSettings({ ...settings, defaultPreparationMinutes: event.target.value })} />
            </Field>
            <Field label="Currency">
              <input className={inputClass} value={settings.currency} onChange={(event) => setSettings({ ...settings, currency: event.target.value })} />
            </Field>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save settings"}</Button>
        </div>
      </form>
    </div>
  );
}
