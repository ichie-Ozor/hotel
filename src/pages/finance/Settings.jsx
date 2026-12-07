import React, { useEffect, useState } from "react";
import { HiOutlineCog, HiOutlineRefresh } from "react-icons/hi";
import toast from "react-hot-toast";
import {
  Page,
  PageHeader,
  Card,
  Button,
  Field,
  inputClass,
  DataTable,
  Spinner,
  EmptyState,
  TabsBar,
  money,
  dateTime,
  today,
  listFrom,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const TABS = [
  { id: "general", label: "General" },
  { id: "currencies", label: "Currencies" },
  { id: "rates", label: "Exchange rates" },
  { id: "audit", label: "Audit trail" },
];

export default function Settings() {
  const [tab, setTab] = useState("general");
  const [form, setForm] = useState(null);
  const [rate, setRate] = useState({ currency: "", rate: "", date: today() });
  const [currency, setCurrency] = useState({ code: "", name: "", symbol: "" });
  const [saving, setSaving] = useState(false);

  const settings = useFinanceResource(() => financeService.getSettings(), []);
  const currencies = useFinanceResource(() => financeService.getCurrencies(), [], []);
  const rates = useFinanceResource(() => financeService.getExchangeRates({ limit: 100 }), [], []);
  const audit = useFinanceResource(() => financeService.getAuditLogs({ limit: 100 }), [], []);

  useEffect(() => {
    if (settings.data && !form) {
      setForm({
        companyName: settings.data.companyName || "",
        baseCurrency: settings.data.baseCurrency || "NGN",
        fiscalYearStartMonth: settings.data.fiscalYearStartMonth || 1,
        expenseApprovalThreshold: settings.data.approvalRules?.expense ?? 0,
        invoiceApprovalThreshold: settings.data.approvalRules?.invoice ?? 0,
        payrollApprovalThreshold: settings.data.approvalRules?.payroll ?? 0,
        requireExpenseApproval: settings.data.requireExpenseApproval ?? true,
        autoPostJournals: settings.data.autoPostJournals ?? true,
        defaultVatRate: settings.data.defaultVatRate ?? 0,
      });
    }
  }, [settings.data, form]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await financeService.updateSettings({
        companyName: form.companyName,
        baseCurrency: form.baseCurrency,
        fiscalYearStartMonth: Number(form.fiscalYearStartMonth),
        defaultVatRate: Number(form.defaultVatRate || 0),
        requireExpenseApproval: Boolean(form.requireExpenseApproval),
        autoPostJournals: Boolean(form.autoPostJournals),
        approvalRules: {
          expense: Number(form.expenseApprovalThreshold || 0),
          invoice: Number(form.invoiceApprovalThreshold || 0),
          payroll: Number(form.payrollApprovalThreshold || 0),
        },
      });
      toast.success("Finance settings saved");
      settings.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const seed = async () => {
    try {
      await financeService.seedAccounts();
      toast.success("Chart of accounts seeded");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Seeding failed");
    }
  };

  const addCurrency = async (event) => {
    event.preventDefault();
    try {
      await financeService.createCurrency(currency);
      toast.success("Currency added");
      setCurrency({ code: "", name: "", symbol: "" });
      currencies.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not add currency");
    }
  };

  const addRate = async (event) => {
    event.preventDefault();
    try {
      await financeService.setExchangeRate({
        currency: rate.currency,
        rate: Number(rate.rate),
        date: rate.date,
      });
      toast.success("Exchange rate saved");
      rates.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save rate");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Finance Settings"
        subtitle="Chart of accounts, approval limits, currencies and the audit trail."
        icon={<HiOutlineCog className="w-5 h-5" />}
        actions={<Button variant="secondary" onClick={() => { settings.reload(); currencies.reload(); rates.reload(); audit.reload(); }}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>}
      />

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "general" && (
        <Card>
          {settings.loading || !form ? <Spinner label="Loading settings" /> : settings.error ? (
            <EmptyState icon="⚠️" title="Could not load settings" message={settings.error} />
          ) : (
            <form onSubmit={save} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Hotel legal name"><input className={inputClass} value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} /></Field>
                <Field label="Base currency"><input className={inputClass} value={form.baseCurrency} onChange={(event) => setForm({ ...form, baseCurrency: event.target.value })} /></Field>
                <Field label="Fiscal year starts (month)"><input type="number" min="1" max="12" className={inputClass} value={form.fiscalYearStartMonth} onChange={(event) => setForm({ ...form, fiscalYearStartMonth: event.target.value })} /></Field>
                <Field label="Default VAT rate %"><input type="number" min="0" step="0.01" className={inputClass} value={form.defaultVatRate} onChange={(event) => setForm({ ...form, defaultVatRate: event.target.value })} /></Field>
                <Field label="Expense approval above"><input type="number" min="0" step="0.01" className={inputClass} value={form.expenseApprovalThreshold} onChange={(event) => setForm({ ...form, expenseApprovalThreshold: event.target.value })} /></Field>
                <Field label="Invoice approval above"><input type="number" min="0" step="0.01" className={inputClass} value={form.invoiceApprovalThreshold} onChange={(event) => setForm({ ...form, invoiceApprovalThreshold: event.target.value })} /></Field>
                <Field label="Payroll approval above"><input type="number" min="0" step="0.01" className={inputClass} value={form.payrollApprovalThreshold} onChange={(event) => setForm({ ...form, payrollApprovalThreshold: event.target.value })} /></Field>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.requireExpenseApproval)} onChange={(event) => setForm({ ...form, requireExpenseApproval: event.target.checked })} /> Require expense approval</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.autoPostJournals)} onChange={(event) => setForm({ ...form, autoPostJournals: event.target.checked })} /> Auto-post integrated journals</label>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="secondary" onClick={seed}>Seed chart of accounts</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save settings"}</Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {tab === "currencies" && (
        <div className="space-y-4">
          <Card>
            <form onSubmit={addCurrency} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <Field label="Code" required><input required className={inputClass} value={currency.code} onChange={(event) => setCurrency({ ...currency, code: event.target.value.toUpperCase() })} placeholder="USD" /></Field>
              <Field label="Name" required><input required className={inputClass} value={currency.name} onChange={(event) => setCurrency({ ...currency, name: event.target.value })} /></Field>
              <Field label="Symbol"><input className={inputClass} value={currency.symbol} onChange={(event) => setCurrency({ ...currency, symbol: event.target.value })} /></Field>
              <Button type="submit">Add currency</Button>
            </form>
          </Card>
          <Card>
            {currencies.loading ? <Spinner label="Loading currencies" /> : (
              <DataTable
                rows={listFrom(currencies.data, "currencies", "records")}
                rowKey={(row) => row._id || row.code}
                empty="No currencies configured."
                columns={[
                  { key: "code", label: "Code", render: (row) => <span className="font-mono text-xs font-semibold">{row.code}</span> },
                  { key: "name", label: "Name" },
                  { key: "symbol", label: "Symbol" },
                  { key: "isBase", label: "Base", render: (row) => (row.isBase ? "Yes" : "—") },
                  { key: "status", label: "Status", render: (row) => (row.isActive === false ? "Inactive" : "Active") },
                ]}
              />
            )}
          </Card>
        </div>
      )}

      {tab === "rates" && (
        <div className="space-y-4">
          <Card>
            <form onSubmit={addRate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <Field label="Currency" required><input required className={inputClass} value={rate.currency} onChange={(event) => setRate({ ...rate, currency: event.target.value.toUpperCase() })} placeholder="USD" /></Field>
              <Field label="Rate to base" required><input type="number" min="0" step="0.000001" required className={inputClass} value={rate.rate} onChange={(event) => setRate({ ...rate, rate: event.target.value })} /></Field>
              <Field label="Effective date"><input type="date" className={inputClass} value={rate.date} onChange={(event) => setRate({ ...rate, date: event.target.value })} /></Field>
              <Button type="submit">Save rate</Button>
            </form>
          </Card>
          <Card>
            {rates.loading ? <Spinner label="Loading rates" /> : (
              <DataTable
                rows={listFrom(rates.data, "rates", "exchangeRates", "records")}
                rowKey={(row) => row._id || `${row.currency}-${row.date}`}
                empty="No exchange rates set."
                columns={[
                  { key: "currency", label: "Currency", render: (row) => row.currency || row.code },
                  { key: "rate", label: "Rate", align: "right", render: (row) => Number(row.rate || 0).toLocaleString() },
                  { key: "date", label: "Effective", render: (row) => dateTime(row.date || row.effectiveDate) },
                ]}
              />
            )}
          </Card>
        </div>
      )}

      {tab === "audit" && (
        <Card>
          {audit.loading ? <Spinner label="Loading audit trail" /> : (
            <DataTable
              rows={listFrom(audit.data, "logs", "auditLogs", "records")}
              rowKey={(row) => row._id}
              empty="No finance audit records."
              columns={[
                { key: "createdAt", label: "When", render: (row) => dateTime(row.createdAt) },
                { key: "action", label: "Action", render: (row) => String(row.action || "").replace(/_/g, " ") },
                { key: "entityType", label: "Entity", render: (row) => String(row.entityType || "").replace(/_/g, " ") },
                { key: "user", label: "User", render: (row) => row.userId?.name || row.userName || "—" },
                { key: "amount", label: "Amount", align: "right", render: (row) => (row.amount ? money(row.amount) : "—") },
              ]}
            />
          )}
        </Card>
      )}
    </Page>
  );
}
