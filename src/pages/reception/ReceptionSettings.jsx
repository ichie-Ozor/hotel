import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { settingsService } from "../../services/reception/settingsService";
import { errorMessage } from "../../services/reception/http";
import {
  PageHeader,
  Panel,
  inputClass,
  buttonPrimary,
} from "./components/ReceptionWidgets";

const TIMEZONES = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "Asia/Dubai",
  "UTC",
];

export default function ReceptionSettings() {
  const [settings, setSettings] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    settingsService
      .getSettings()
      .then((res) => setSettings(res.data.data))
      .catch((error) => toast.error(errorMessage(error, "Failed to load settings")));
  }, []);

  const set = (key, value) =>
    setSettings((current) => ({ ...current, [key]: value }));

  const save = async () => {
    setBusy(true);
    try {
      const res = await settingsService.updateSettings({
        timezone: settings.timezone,
        currency: settings.currency,
        checkInTime: settings.checkInTime,
        checkOutTime: settings.checkOutTime,
        earlyCheckoutEnabled: settings.earlyCheckoutEnabled,
        earlyCheckoutPolicy: settings.earlyCheckoutPolicy,
        lateCheckoutEnabled: settings.lateCheckoutEnabled,
        lateCheckoutGraceMinutes: Number(settings.lateCheckoutGraceMinutes),
        lateCheckoutFeeMode: settings.lateCheckoutFeeMode,
        lateCheckoutFeeValue: Number(settings.lateCheckoutFeeValue),
        taxRatePercent: Number(settings.taxRatePercent),
        serviceChargePercent: Number(settings.serviceChargePercent),
        allowCheckoutWithBalance: settings.allowCheckoutWithBalance,
        allowOverpayment: settings.allowOverpayment,
        maxDiscountPercent: Number(settings.maxDiscountPercent),
        defaultPaymentMethod: settings.defaultPaymentMethod,
      });
      setSettings(res.data.data);
      toast.success("Settings saved");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (!settings)
    return <div className="text-center py-12 text-slate-500">Loading settings…</div>;

  const Field = ({ label, hint, children }) => (
    <div>
      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Reception settings"
        subtitle="Timezone, check-in/out times, checkout policies, tax and receipts"
        actions={
          <button
            type="button"
            className={buttonPrimary}
            disabled={busy}
            onClick={save}
          >
            {busy ? "Saving…" : "Save settings"}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Local operations</h2>
          </div>
          <div className="p-5 space-y-4">
            <Field
              label="Timezone"
              hint="Arrivals, departures and reports use this timezone."
            >
              <select
                className={inputClass}
                value={settings.timezone}
                onChange={(event) => set("timezone", event.target.value)}
              >
                {TIMEZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Check-in time">
                <input
                  type="time"
                  className={inputClass}
                  value={settings.checkInTime}
                  onChange={(event) => set("checkInTime", event.target.value)}
                />
              </Field>
              <Field label="Check-out time">
                <input
                  type="time"
                  className={inputClass}
                  value={settings.checkOutTime}
                  onChange={(event) => set("checkOutTime", event.target.value)}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Currency">
                <input
                  className={inputClass}
                  value={settings.currency}
                  onChange={(event) => set("currency", event.target.value)}
                />
              </Field>
              <Field label="Default payment method">
                <select
                  className={inputClass}
                  value={settings.defaultPaymentMethod}
                  onChange={(event) =>
                    set("defaultPaymentMethod", event.target.value)
                  }
                >
                  {["CASH", "POS", "BANK_TRANSFER", "CARD", "OTHER"].map((value) => (
                    <option key={value} value={value}>
                      {value.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(settings.allowCheckoutWithBalance)}
                onChange={(event) =>
                  set("allowCheckoutWithBalance", event.target.checked)
                }
              />
              Allow checkout with an outstanding balance by default
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(settings.allowOverpayment)}
                onChange={(event) =>
                  set("allowOverpayment", event.target.checked)
                }
              />
              Allow a payment larger than the folio balance
            </label>
            <Field
              label="Maximum discount (%)"
              hint="The largest discount a permitted user may give, as a percent of the room total."
            >
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                className={inputClass}
                value={settings.maxDiscountPercent}
                onChange={(event) =>
                  set("maxDiscountPercent", event.target.value)
                }
              />
            </Field>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              Checkout policies
            </h2>
          </div>
          <div className="p-5 space-y-4">
            <Field
              label="Early checkout"
              hint="FULL STAY charges the whole booking; NIGHTS STAYED only charges nights used."
            >
              <div className="flex gap-2">
                <select
                  className={inputClass}
                  value={settings.earlyCheckoutPolicy}
                  onChange={(event) =>
                    set("earlyCheckoutPolicy", event.target.value)
                  }
                >
                  <option value="FULL_STAY">Charge full stay</option>
                  <option value="NIGHTS_STAYED">Charge nights stayed</option>
                </select>
                <label className="flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.earlyCheckoutEnabled)}
                    onChange={(event) =>
                      set("earlyCheckoutEnabled", event.target.checked)
                    }
                  />
                  enabled
                </label>
              </div>
            </Field>

            <Field label="Late checkout fee">
              <div className="grid grid-cols-2 gap-2">
                <select
                  className={inputClass}
                  value={settings.lateCheckoutFeeMode}
                  onChange={(event) =>
                    set("lateCheckoutFeeMode", event.target.value)
                  }
                >
                  <option value="NONE">No fee</option>
                  <option value="FLAT">Flat amount</option>
                  <option value="PERCENT_OF_NIGHT">% of one night</option>
                </select>
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={settings.lateCheckoutFeeValue}
                  onChange={(event) =>
                    set("lateCheckoutFeeValue", event.target.value)
                  }
                />
              </div>
            </Field>

            <Field
              label="Late checkout grace (minutes)"
              hint="Applies after the check-out time before a fee is raised."
            >
              <input
                type="number"
                min="0"
                className={inputClass}
                value={settings.lateCheckoutGraceMinutes}
                onChange={(event) =>
                  set("lateCheckoutGraceMinutes", event.target.value)
                }
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Tax rate (%)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClass}
                  value={settings.taxRatePercent}
                  onChange={(event) => set("taxRatePercent", event.target.value)}
                />
              </Field>
              <Field label="Service charge (%)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClass}
                  value={settings.serviceChargePercent}
                  onChange={(event) =>
                    set("serviceChargePercent", event.target.value)
                  }
                />
              </Field>
            </div>
            <p className="text-xs text-slate-500">
              Tax and service charge are applied when an invoice is generated at
              checkout.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
