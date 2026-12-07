import React, { useState } from "react";
import { HiOutlineChartBar, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const TABS = [
  { id: "budgets", label: "Budgets" },
  { id: "variance", label: "Variance" },
];

const line = () => ({ accountId: "", budgetedAmount: "" });

export default function Budgets() {
  const [tab, setTab] = useState("budgets");
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});
  const [lines, setLines] = useState([line()]);

  const budgets = useFinanceResource(() => financeService.getBudgets({ limit: 100 }), [], { budgets: [] });
  const variance = useFinanceResource(() => financeService.getBudgetVariance(), []);
  const accounts = useFinanceResource(() => financeService.getAccounts({ activeOnly: true }), [], []);

  const rows = listFrom(budgets.data, "budgets", "records");
  const varianceRows = listFrom(variance.data, "variance", "lines", "records");
  const accountRows = listFrom(accounts.data, "accounts", "records");
  const totalLines = lines.reduce((sum, row) => sum + Number(row.budgetedAmount || 0), 0);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await financeService.createBudget({
        name: form.name,
        year: Number(form.year),
        type: form.type,
        department: form.department || undefined,
        lines: lines
          .filter((row) => row.accountId && Number(row.budgetedAmount) > 0)
          .map((row) => ({ accountId: row.accountId, budgetedAmount: Number(row.budgetedAmount) })),
      });
      toast.success("Budget created");
      setModal(false);
      setLines([line()]);
      setForm({});
      budgets.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create budget");
    } finally {
      setSaving(false);
    }
  };

  const act = async (fn, message) => {
    try {
      await fn();
      toast.success(message);
      budgets.reload();
      variance.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Budgets"
        subtitle="Annual, monthly and departmental budgets with actual-versus-plan variance."
        icon={<HiOutlineChartBar className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => { budgets.reload(); variance.reload(); }}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => { setForm({ year: new Date().getFullYear(), type: "ANNUAL" }); setModal(true); }}><HiOutlinePlus className="w-4 h-4" /> New budget</Button>
          </div>
        }
      />

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "budgets" ? (
        <Card>
          {budgets.loading ? <Spinner label="Loading budgets" /> : budgets.error ? (
            <EmptyState icon="⚠️" title="Could not load budgets" message={budgets.error} />
          ) : (
            <DataTable
              rows={rows}
              rowKey={(row) => row._id}
              empty="No budgets created yet."
              columns={[
                { key: "name", label: "Budget" },
                { key: "year", label: "Year" },
                { key: "type", label: "Type", render: (row) => String(row.type || "").replace(/_/g, " ") },
                { key: "department", label: "Department", render: (row) => row.department || "All" },
                { key: "lines", label: "Lines", align: "right", render: (row) => (row.lines || []).length },
                { key: "totalBudget", label: "Total", align: "right", render: (row) => <span className="font-semibold">{money(row.totalBudget)}</span> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <div className="flex justify-end gap-1">
                      {["DRAFT", "PENDING_APPROVAL"].includes(row.status) && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.approveBudget(row._id), "Budget approved")}>Approve</Button>
                      )}
                      {["DRAFT", "PENDING_APPROVAL"].includes(row.status) && (
                        <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => {
                          const reason = window.prompt("Reason for rejecting this budget:");
                          if (reason) act(() => financeService.rejectBudget(row._id, { reason }), "Budget rejected");
                        }}>Reject</Button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </Card>
      ) : (
        <Card>
          {variance.loading ? <Spinner label="Loading variance" /> : (
            <DataTable
              rows={varianceRows}
              rowKey={(row) => row._id || row.accountId || row.name}
              empty="No variance data for approved budgets."
              columns={[
                { key: "account", label: "Account", render: (row) => row.accountName || row.name || row.account?.name || row.code || "—" },
                { key: "budgeted", label: "Budget", align: "right", render: (row) => money(row.budgeted ?? row.budgetedAmount ?? row.budget) },
                { key: "actual", label: "Actual", align: "right", render: (row) => money(row.actual ?? row.actualAmount) },
                { key: "variance", label: "Variance", align: "right", render: (row) => <span className={Number(row.variance) < 0 ? "text-rose-600 font-semibold" : "text-emerald-700 font-semibold"}>{money(row.variance)}</span> },
                { key: "variancePercent", label: "Variance %", align: "right", render: (row) => `${Number(row.variancePercent || 0).toFixed(1)}%` },
                { key: "utilisation", label: "Used", align: "right", render: (row) => `${Number(row.utilisation ?? row.usedPercent ?? 0).toFixed(1)}%` },
              ]}
            />
          )}
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="New budget" width="max-w-3xl">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" required><input required className={inputClass} value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder={`${form.year || ""} Operating Budget`} /></Field>
            <Field label="Year" required><input type="number" min="2000" max="2100" required className={inputClass} value={form.year || new Date().getFullYear()} onChange={(event) => setForm({ ...form, year: event.target.value })} /></Field>
            <Field label="Type">
              <select className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                {["ANNUAL", "MONTHLY", "DEPARTMENTAL"].map((row) => <option key={row} value={row}>{row}</option>)}
              </select>
            </Field>
            <Field label="Department"><input className={inputClass} value={form.department || ""} onChange={(event) => setForm({ ...form, department: event.target.value })} placeholder="Optional" /></Field>
          </div>

          <div className="space-y-2">
            {lines.map((row, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2">
                <select className={`${inputClass} col-span-8`} value={row.accountId} onChange={(event) => setLines(lines.map((item, i) => i === index ? { ...item, accountId: event.target.value } : item))}>
                  <option value="">Select account…</option>
                  {accountRows.map((account) => <option key={account._id} value={account._id}>{account.code} · {account.name}</option>)}
                </select>
                <input type="number" min="0" step="0.01" placeholder="Budgeted amount" className={`${inputClass} col-span-3`} value={row.budgetedAmount} onChange={(event) => setLines(lines.map((item, i) => i === index ? { ...item, budgetedAmount: event.target.value } : item))} />
                <button type="button" className="col-span-1 text-rose-600 text-xs" onClick={() => setLines(lines.filter((_, i) => i !== index))}>✕</button>
              </div>
            ))}
            <button type="button" className="text-xs font-medium text-emerald-700" onClick={() => setLines([...lines, line()])}>+ Add line</button>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <span className="text-slate-500">Total budget</span>
            <span className="font-bold text-slate-800">{money(totalLines)}</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || !totalLines}>{saving ? "Saving…" : "Save budget"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
