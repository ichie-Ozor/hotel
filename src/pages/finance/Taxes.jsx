import React, { useState } from "react";
import { HiOutlineScale, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
import toast from "react-hot-toast";
import {
  Page,
  PageHeader,
  Card,
  Button,
  Modal,
  Field,
  inputClass,
  DataTable,
  Spinner,
  EmptyState,
  TabsBar,
  money,
  shortDate,
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const TABS = [
  { id: "taxes", label: "Tax codes" },
  { id: "calculator", label: "Calculator" },
];

export default function Taxes() {
  const [tab, setTab] = useState("taxes");
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});
  const [calc, setCalc] = useState({ amount: "", rate: "" });
  const [result, setResult] = useState(null);

  const taxes = useFinanceResource(() => financeService.getTaxes(), [], { taxes: [] });
  const accounts = useFinanceResource(() => financeService.getAccounts({ activeOnly: true }), [], []);
  const rows = listFrom(taxes.data, "taxes", "records");
  const accountRows = listFrom(accounts.data, "accounts", "records");

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await financeService.createTax({
        code: form.code,
        name: form.name,
        rate: Number(form.rate),
        type: form.type,
        inclusive: form.inclusive,
        appliesTo: form.appliesTo ? [form.appliesTo] : ["ALL"],
        accountId: form.accountId || undefined,
      });
      toast.success("Tax configuration saved");
      setModal(false);
      setForm({});
      taxes.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save tax");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (row) => {
    try {
      await financeService.updateTax(row._id, { isActive: !row.isActive });
      toast.success(`Tax ${row.isActive ? "deactivated" : "activated"}`);
      taxes.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  const calculate = async (event) => {
    event.preventDefault();
    try {
      const data = await financeService.calculateTax({
        amount: Number(calc.amount),
        rate: Number(calc.rate),
      });
      setResult(data);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not calculate tax");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Taxes"
        subtitle="VAT, withholding tax and other statutory codes with their liability accounts."
        icon={<HiOutlineScale className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => taxes.reload()}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => { setForm({ type: "PERCENTAGE", inclusive: false, appliesTo: "ALL" }); setModal(true); }}>
              <HiOutlinePlus className="w-4 h-4" /> New tax
            </Button>
          </div>
        }
      />

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "taxes" ? (
        <Card>
          {taxes.loading ? <Spinner label="Loading taxes" /> : taxes.error ? (
            <EmptyState icon="⚠️" title="Could not load taxes" message={taxes.error} />
          ) : (
            <DataTable
              rows={rows}
              rowKey={(row) => row._id}
              empty="No tax codes configured."
              columns={[
                { key: "code", label: "Code", render: (row) => <span className="font-mono text-xs font-semibold">{row.code}</span> },
                { key: "name", label: "Name" },
                { key: "rate", label: "Rate", align: "right", render: (row) => `${row.rate}${row.type === "FIXED" ? "" : "%"}` },
                { key: "type", label: "Type" },
                { key: "inclusive", label: "Inclusive", render: (row) => (row.inclusive ? "Yes" : "No") },
                { key: "appliesTo", label: "Applies to", render: (row) => (row.appliesTo || []).join(", ") || "All" },
                { key: "effectiveFrom", label: "From", render: (row) => shortDate(row.effectiveFrom) },
                { key: "isActive", label: "Status", render: (row) => <FinanceStatus status={row.isActive === false ? "INACTIVE" : "ACTIVE"} /> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => toggle(row)}>
                      {row.isActive === false ? "Activate" : "Deactivate"}
                    </Button>
                  ),
                },
              ]}
            />
          )}
        </Card>
      ) : (
        <Card className="max-w-xl">
          <form onSubmit={calculate} className="space-y-3">
            <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={calc.amount} onChange={(event) => setCalc({ ...calc, amount: event.target.value })} /></Field>
            <Field label="Rate %" required><input type="number" min="0" step="0.01" required className={inputClass} value={calc.rate} onChange={(event) => setCalc({ ...calc, rate: event.target.value })} /></Field>
            <Button type="submit">Calculate</Button>
          </form>
          {result && (
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <p className="text-slate-500">Tax amount</p>
              <p className="font-semibold text-right">{money(result.taxAmount ?? result.tax)}</p>
              <p className="text-slate-500">Net</p>
              <p className="font-semibold text-right">{money(result.netAmount ?? result.net)}</p>
              <p className="text-slate-500">Gross</p>
              <p className="font-semibold text-right">{money(result.grossAmount ?? result.gross ?? result.total)}</p>
            </div>
          )}
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="New tax code">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Code" required><input required className={inputClass} value={form.code || ""} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="VAT" /></Field>
            <Field label="Name" required><input required className={inputClass} value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Value added tax" /></Field>
            <Field label="Rate" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.rate || ""} onChange={(event) => setForm({ ...form, rate: event.target.value })} /></Field>
            <Field label="Type">
              <select className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                <option value="PERCENTAGE">Percentage</option>
                <option value="FIXED">Fixed amount</option>
              </select>
            </Field>
          </div>
          <Field label="Liability account" hint="Defaults to the VAT payable account">
            <select className={inputClass} value={form.accountId || ""} onChange={(event) => setForm({ ...form, accountId: event.target.value })}>
              <option value="">Use default</option>
              {accountRows.map((row) => <option key={row._id} value={row._id}>{row.code} · {row.name}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={Boolean(form.inclusive)} onChange={(event) => setForm({ ...form, inclusive: event.target.checked })} />
            Rate is included in the price
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save tax"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
