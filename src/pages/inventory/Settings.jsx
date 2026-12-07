import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Button,
  Card,
  Field,
  PageHeader,
  Spinner,
  inputClass,
  titleCase,
} from "./ui";

export default function InventorySettings() {
  const { hasPermission } = useAuth();
  const [settings, setSettings] = useState(null);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      inventoryService.getSettings().catch(() => null),
      inventoryService.getStores().catch(() => []),
    ]).then(([settingsData, storeRows]) => {
      setSettings(settingsData || {});
      setStores(Array.isArray(storeRows) ? storeRows : []);
      setLoading(false);
    });
  }, []);

  const save = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setSettings(
        await inventoryService.updateSettings({
          costingMethod: settings.costingMethod,
          allowNegativeStock: Boolean(settings.allowNegativeStock),
          expiryAlertDays: Number(settings.expiryAlertDays) || 30,
          wastageApprovalThreshold: Number(settings.wastageApprovalThreshold) || 0,
          adjustmentApprovalThreshold: Number(settings.adjustmentApprovalThreshold) || 0,
          requireGrnApproval: Boolean(settings.requireGrnApproval),
          defaultStoreId: settings.defaultStoreId || undefined,
          currency: settings.currency || "NGN",
        }),
      );
      toast.success("Inventory settings saved");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading settings" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Inventory Settings"
        subtitle="Valuation method and approval thresholds apply to the whole hotel."
        icon="⚙️"
      />

      <form onSubmit={save} className="space-y-4">
        <Card className="p-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600 mb-4">Valuation</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Costing method" hint="Applied to every item that inherits the hotel method">
              <select className={inputClass} value={settings.costingMethod || "WEIGHTED_AVERAGE"} onChange={(event) => setSettings({ ...settings, costingMethod: event.target.value })}>
                <option value="WEIGHTED_AVERAGE">Weighted average cost</option>
                <option value="FIFO">FIFO (batches, earliest expiry first)</option>
              </select>
            </Field>
            <Field label="Currency">
              <input className={inputClass} value={settings.currency || "NGN"} onChange={(event) => setSettings({ ...settings, currency: event.target.value })} />
            </Field>
            <Field label="Default receiving store">
              <select className={inputClass} value={settings.defaultStoreId?._id || settings.defaultStoreId || ""} onChange={(event) => setSettings({ ...settings, defaultStoreId: event.target.value })}>
                <option value="">Use the store marked default</option>
                {stores.filter((store) => store.storeType === "STORE").map((store) => (
                  <option key={store._id} value={store._id}>{store.name}</option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600 mb-4">Controls & approvals</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Expiry alert window (days)">
              <input type="number" min="1" className={inputClass} value={settings.expiryAlertDays ?? 30} onChange={(event) => setSettings({ ...settings, expiryAlertDays: event.target.value })} />
            </Field>
            <Field label="Wastage auto-approval limit" hint="Records at or below this cost are approved automatically">
              <input type="number" min="0" step="0.01" className={inputClass} value={settings.wastageApprovalThreshold ?? 0} onChange={(event) => setSettings({ ...settings, wastageApprovalThreshold: event.target.value })} />
            </Field>
            <Field label="Adjustment approval threshold" hint="Value differences above this need a second approver">
              <input type="number" min="0" step="0.01" className={inputClass} value={settings.adjustmentApprovalThreshold ?? 0} onChange={(event) => setSettings({ ...settings, adjustmentApprovalThreshold: event.target.value })} />
            </Field>
          </div>
          <div className="mt-4 space-y-2">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={Boolean(settings.allowNegativeStock)} onChange={(event) => setSettings({ ...settings, allowNegativeStock: event.target.checked })} />
              Allow negative stock (not recommended — issues will not be blocked by availability)
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={Boolean(settings.requireGrnApproval)} onChange={(event) => setSettings({ ...settings, requireGrnApproval: event.target.checked })} />
              Require a separate GRN approval (receipts are drafted until confirmed)
            </label>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600 mb-3">Permissions</h3>
          <p className="text-sm text-slate-500 mb-2">
            Every inventory action is enforced by the API. Assign these permissions to staff roles from the admin user screen:
          </p>
          <p className="text-xs text-slate-400">
            inventory.dashboard.view · inventory.items.view/create/update/delete · inventory.stores.view/manage ·
            inventory.suppliers.view/manage · inventory.purchase.create/approve · inventory.grn.create/approve ·
            inventory.requests.create/approve · inventory.stock.issue/transfer/receive/return/adjust ·
            inventory.stocktake.create/approve · inventory.wastage.create/approve · inventory.reports.view · inventory.audit.view
          </p>
        </Card>

        {hasPermission("inventory.settings.manage") && (
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save settings"}</Button>
          </div>
        )}
      </form>
    </div>
  );
}
