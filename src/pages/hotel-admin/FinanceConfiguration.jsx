import { useEffect, useState } from "react";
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

const APPROVAL_RULES = [
  { key: "expense", label: "Expense" },
  { key: "journal", label: "Journal" },
  { key: "refund", label: "Refund" },
  { key: "supplierPayment", label: "Supplier payment" },
  { key: "payroll", label: "Payroll" },
  { key: "budget", label: "Budget" },
];

const toForm = (settings) => ({
  baseCurrency: settings.baseCurrency || "",
  fiscalYearStartMonth: settings.fiscalYearStartMonth || 1,
  defaultVatRate: settings.defaultVatRate ?? 0,
  depreciationExpenseKey: settings.depreciationExpenseKey || "",
  taxEnabled: Boolean(settings.taxEnabled),
  requireSeparateApprover: Boolean(settings.requireSeparateApprover),
  paymentMethods: (settings.paymentMethods || []).join(", "),
  defaultCashAccountId: settings.defaultCashAccountId || "",
  defaultBankAccountId: settings.defaultBankAccountId || "",
  approvalRules: { ...(settings.approvalRules || {}) },
  reason: "",
});

const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export default function HotelFinanceConfiguration() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getFinanceConfig()
      .then((res) => {
        setData(res.data.data);
        setForm(toForm(res.data.data.settings));
      })
      .catch((err) =>
        setError(errorMessage(err, "Failed to load the finance configuration")),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const setField = (path, value) =>
    setForm((current) => ({ ...current, [path]: value }));

  const setRule = (key, value) =>
    setForm((current) => ({
      ...current,
      approvalRules: { ...current.approvalRules, [key]: value },
    }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        baseCurrency: form.baseCurrency,
        fiscalYearStartMonth: Number(form.fiscalYearStartMonth),
        defaultVatRate: Number(form.defaultVatRate || 0),
        depreciationExpenseKey: form.depreciationExpenseKey,
        taxEnabled: Boolean(form.taxEnabled),
        requireSeparateApprover: Boolean(form.requireSeparateApprover),
        paymentMethods: String(form.paymentMethods)
          .split(",")
          .map((entry) => entry.trim())
          .filter(Boolean),
        defaultCashAccountId: form.defaultCashAccountId || null,
        defaultBankAccountId: form.defaultBankAccountId || null,
        approvalRules: Object.entries(form.approvalRules || {}).reduce(
          (acc, [key, value]) => {
            acc[key] = Number(value || 0);
            return acc;
          },
          {},
        ),
        reason: form.reason,
      };
      const res = await hotelAdminService.updateFinanceConfig(payload);
      toast.success(res.data.message);
      const next = res.data.data.settings;
      setData(next);
      setForm(toForm(next.settings));
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save the finance configuration"));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data)
    return <div className="text-center py-12 text-slate-500">Loading finance configuration…</div>;
  if (error && !data)
    return (
      <div className="text-center py-12 text-rose-600">
        {error}
        <p className="text-xs text-slate-500 mt-2">
          Managing the finance configuration needs the finance.settings.manage
          permission.
        </p>
      </div>
    );
  if (!form) return null;

  const options = data?.options || {};
  const cashAccounts = options.cashAccounts || [];
  const bankAccounts = options.bankAccounts || [];

  return (
    <div>
      <PageHeader
        title="Finance configuration"
        subtitle="Reads and writes the Finance module's own settings record"
        actions={
          <>
            <button type="button" className={buttonSecondary} onClick={load}>
              Reload
            </button>
            <button
              type="submit"
              form="finance-config-form"
              className={buttonPrimary}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save configuration"}
            </button>
          </>
        }
      />

      <form id="finance-config-form" onSubmit={save} className="space-y-6">
        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Currency and year</h2>
            <p className="text-xs text-slate-500 mt-1">
              Changing the base currency needs a reason and is recorded in the
              configuration history.
            </p>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Base currency" hint="Three-letter code, e.g. NGN">
              <input
                className={inputClass}
                value={form.baseCurrency}
                onChange={(event) =>
                  setField("baseCurrency", event.target.value.toUpperCase())
                }
              />
            </Field>
            <Field label="Fiscal year starts (month)">
              <input
                type="number"
                min="1"
                max="12"
                className={inputClass}
                value={form.fiscalYearStartMonth}
                onChange={(event) =>
                  setField("fiscalYearStartMonth", event.target.value)
                }
              />
            </Field>
            <Field label="Default VAT rate %">
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                className={inputClass}
                value={form.defaultVatRate}
                onChange={(event) => setField("defaultVatRate", event.target.value)}
              />
            </Field>
            <Field label="Depreciation expense key">
              <input
                className={inputClass}
                value={form.depreciationExpenseKey}
                onChange={(event) =>
                  setField("depreciationExpenseKey", event.target.value)
                }
              />
            </Field>
            <Field label="Default cash account">
              <select
                className={inputClass}
                value={form.defaultCashAccountId}
                onChange={(event) =>
                  setField("defaultCashAccountId", event.target.value)
                }
              >
                <option value="">Not set</option>
                {cashAccounts.map((account) => (
                  <option key={account._id} value={account._id}>
                    {account.name} ({account.code})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Default bank account">
              <select
                className={inputClass}
                value={form.defaultBankAccountId}
                onChange={(event) =>
                  setField("defaultBankAccountId", event.target.value)
                }
              >
                <option value="">Not set</option>
                {bankAccounts.map((bank) => (
                  <option key={bank._id} value={bank._id}>
                    {bank.name} {bank.code ? `(${bank.code})` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <div className="md:col-span-3">
              <Field
                label="Accepted payment methods"
                hint="Comma separated, e.g. CASH, POS, BANK_TRANSFER"
              >
                <input
                  className={inputClass}
                  value={form.paymentMethods}
                  onChange={(event) =>
                    setField("paymentMethods", event.target.value)
                  }
                />
              </Field>
            </div>
            <div className="md:col-span-3 flex flex-wrap gap-6 text-sm text-slate-600">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.taxEnabled}
                  onChange={(event) => setField("taxEnabled", event.target.checked)}
                />
                Tax calculation enabled
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.requireSeparateApprover}
                  onChange={(event) =>
                    setField("requireSeparateApprover", event.target.checked)
                  }
                />
                Require a separate approver
              </label>
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Approval limits</h2>
            <p className="text-xs text-slate-500 mt-1">
              A document above its limit is sent to the Finance approval queue.
              Zero means every document of that type needs approval.
            </p>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {APPROVAL_RULES.map((rule) => (
              <Field key={rule.key} label={`${rule.label} approval above`}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClass}
                  value={form.approvalRules[rule.key] ?? 0}
                  onChange={(event) => setRule(rule.key, event.target.value)}
                />
              </Field>
            ))}
            <div className="md:col-span-3">
              <Field
                label="Reason for the change"
                hint="Required when the base currency changes"
              >
                <textarea
                  className={`${inputClass} h-20`}
                  value={form.reason}
                  onChange={(event) => setField("reason", event.target.value)}
                />
              </Field>
            </div>
          </div>
        </Panel>
      </form>

      <Panel>
        <div className="p-4 space-y-2 text-xs text-slate-500">
          {(data?.notes || []).map((note) => (
            <p key={note}>• {note}</p>
          ))}
        </div>
      </Panel>
    </div>
  );
}
