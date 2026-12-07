import React, { useState } from "react";
import { HiOutlineUserGroup, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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
  { id: "runs", label: "Payroll runs" },
  { id: "compensation", label: "Staff compensation" },
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function Payroll() {
  const [tab, setTab] = useState("runs");
  const [modal, setModal] = useState(null);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const payrolls = useFinanceResource(() => financeService.getPayrolls({ limit: 50 }), [], { payrolls: [] });
  const compensations = useFinanceResource(() => financeService.getCompensations(), [], { compensations: [] });

  const rows = listFrom(payrolls.data, "payrolls", "records");
  const compRows = listFrom(compensations.data, "compensations", "records");

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "run") {
        await financeService.createPayroll({ year: Number(form.year), month: Number(form.month) });
        toast.success("Payroll draft created");
      } else if (modal === "pay") {
        await financeService.payPayroll(target._id, { method: form.method, reference: form.reference });
        toast.success("Payroll paid");
      } else if (modal === "compensation") {
        await financeService.saveCompensation({
          employeeId: target.employeeId?._id || target.employeeId,
          basicSalary: Number(form.basicSalary || 0),
          allowances: Number(form.allowances || 0),
          taxRate: Number(form.taxRate || 0),
          pensionRate: Number(form.pensionRate || 0),
          paymentMethod: form.paymentMethod,
        });
        toast.success("Compensation updated");
        compensations.reload();
      }
      setModal(null);
      setTarget(null);
      setForm({});
      payrolls.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  const act = async (fn, message) => {
    try {
      await fn();
      toast.success(message);
      payrolls.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Payroll"
        subtitle="Salary runs, statutory deductions and staff compensation."
        icon={<HiOutlineUserGroup className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => { payrolls.reload(); compensations.reload(); }}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => { const now = new Date(); setForm({ year: now.getFullYear(), month: now.getMonth() + 1 }); setModal("run"); }}>
              <HiOutlinePlus className="w-4 h-4" /> New payroll run
            </Button>
          </div>
        }
      />

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "runs" ? (
        <Card>
          {payrolls.loading ? <Spinner label="Loading payroll" /> : payrolls.error ? (
            <EmptyState icon="⚠️" title="Could not load payroll" message={payrolls.error} />
          ) : (
            <DataTable
              rows={rows}
              rowKey={(row) => row._id}
              empty="No payroll runs yet."
              columns={[
                { key: "payrollNumber", label: "Payroll", render: (row) => <span className="font-mono text-xs font-semibold">{row.payrollNumber}</span> },
                { key: "periodKey", label: "Period" },
                { key: "employees", label: "Staff", align: "right", render: (row) => row.totals?.employees ?? (row.lines || []).length },
                { key: "gross", label: "Gross", align: "right", render: (row) => money(row.totals?.gross) },
                { key: "deductions", label: "Deductions", align: "right", render: (row) => money(row.totals?.deductions) },
                { key: "net", label: "Net pay", align: "right", render: (row) => <span className="font-semibold">{money(row.totals?.net)}</span> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <div className="flex justify-end gap-1">
                      {row.status === "DRAFT" && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.submitPayroll(row._id), "Submitted for approval")}>Submit</Button>
                      )}
                      {row.status === "PENDING_APPROVAL" && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.approvePayroll(row._id), "Payroll approved and posted")}>Approve</Button>
                      )}
                      {row.status === "APPROVED" && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ method: "BANK_TRANSFER" }); setModal("pay"); }}>Pay</Button>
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
          {compensations.loading ? <Spinner label="Loading compensation" /> : (
            <DataTable
              rows={compRows}
              rowKey={(row) => row._id}
              empty="No staff compensation configured. Add one from an existing staff record."
              columns={[
                { key: "employee", label: "Employee", render: (row) => row.employeeId?.name || row.employeeName || row.employeeId?.email || "—" },
                { key: "department", label: "Department", render: (row) => row.employeeId?.department || row.department || "—" },
                { key: "basicSalary", label: "Basic", align: "right", render: (row) => money(row.basicSalary) },
                { key: "allowances", label: "Allowances", align: "right", render: (row) => money(row.allowances) },
                { key: "taxRate", label: "Tax %", align: "right", render: (row) => `${row.taxRate || 0}%` },
                { key: "pensionRate", label: "Pension %", align: "right", render: (row) => `${row.pensionRate || 0}%` },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => {
                      setTarget(row);
                      setForm({
                        basicSalary: row.basicSalary,
                        allowances: row.allowances,
                        taxRate: row.taxRate,
                        pensionRate: row.pensionRate,
                        paymentMethod: row.paymentMethod || "BANK_TRANSFER",
                      });
                      setModal("compensation");
                    }}>Edit</Button>
                  ),
                },
              ]}
            />
          )}
        </Card>
      )}

      <Modal open={Boolean(modal)} onClose={() => { setModal(null); setTarget(null); }} title={modal === "run" ? "New payroll run" : modal === "pay" ? "Pay payroll" : "Staff compensation"}>
        <form onSubmit={submit} className="space-y-3">
          {modal === "run" && (
            <>
              <Field label="Year" required><input type="number" min="2000" max="2100" required className={inputClass} value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} /></Field>
              <Field label="Month" required>
                <select className={inputClass} value={form.month} onChange={(event) => setForm({ ...form, month: event.target.value })}>
                  {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
                </select>
              </Field>
              <p className="text-xs text-slate-500">Lines are generated from configured staff compensation.</p>
            </>
          )}

          {modal === "pay" && (
            <>
              <p className="text-xs text-slate-500">Net pay for {target?.payrollNumber}: {money(target?.totals?.net)}</p>
              <Field label="Method">
                <select className={inputClass} value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })}>
                  {["BANK_TRANSFER", "CASH", "CHEQUE"].map((row) => <option key={row} value={row}>{row.replace(/_/g, " ")}</option>)}
                </select>
              </Field>
              <Field label="Reference"><input className={inputClass} value={form.reference || ""} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>
            </>
          )}

          {modal === "compensation" && (
            <>
              <p className="text-xs text-slate-500">{target?.employeeId?.name || target?.employeeId?.email || "Staff member"}</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Basic salary"><input type="number" min="0" step="0.01" className={inputClass} value={form.basicSalary ?? 0} onChange={(event) => setForm({ ...form, basicSalary: event.target.value })} /></Field>
                <Field label="Allowances"><input type="number" min="0" step="0.01" className={inputClass} value={form.allowances ?? 0} onChange={(event) => setForm({ ...form, allowances: event.target.value })} /></Field>
                <Field label="Tax rate %"><input type="number" min="0" step="0.01" className={inputClass} value={form.taxRate ?? 0} onChange={(event) => setForm({ ...form, taxRate: event.target.value })} /></Field>
                <Field label="Pension rate %"><input type="number" min="0" step="0.01" className={inputClass} value={form.pensionRate ?? 0} onChange={(event) => setForm({ ...form, pensionRate: event.target.value })} /></Field>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => { setModal(null); setTarget(null); }}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Confirm"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
