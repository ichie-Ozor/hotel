import React, { useState } from "react";
import { HiOutlineCurrencyDollar, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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
  money,
  shortDate,
  today,
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

export default function Loans() {
  const [modal, setModal] = useState(null);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const loans = useFinanceResource(() => financeService.getLoans({ limit: 100 }), [], { loans: [] });
  const banks = useFinanceResource(() => financeService.getBanks(), [], { banks: [] });

  const rows = listFrom(loans.data, "loans", "records");
  const bankRows = listFrom(banks.data, "banks", "accounts", "records");
  const outstanding = rows.reduce((sum, row) => sum + Number(row.outstandingPrincipal || 0), 0);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "loan") {
        await financeService.createLoan({
          lender: form.lender,
          type: form.type,
          principal: Number(form.principal),
          interestRate: Number(form.interestRate || 0),
          loanDate: form.loanDate,
          maturityDate: form.maturityDate,
          repaymentFrequency: form.repaymentFrequency,
        });
        toast.success("Loan recorded");
      } else if (modal === "disburse") {
        await financeService.disburseLoan(target._id, {
          bankAccountId: form.bankAccountId,
          date: form.date,
        });
        toast.success("Loan disbursed");
      } else if (modal === "repay") {
        await financeService.repayLoan(target._id, {
          amount: Number(form.amount),
          principal: Number(form.principal || 0),
          interest: Number(form.interest || 0),
          reference: form.reference,
          date: form.date,
        });
        toast.success("Repayment recorded");
      }
      setModal(null);
      setTarget(null);
      setForm({});
      loans.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Loans"
        subtitle="Bank and business borrowings with repayment schedules."
        icon={<HiOutlineCurrencyDollar className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => loans.reload()}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => { setForm({ type: "BANK", loanDate: today(), repaymentFrequency: "MONTHLY", interestRate: 0 }); setModal("loan"); }}>
              <HiOutlinePlus className="w-4 h-4" /> New loan
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Outstanding principal</p><p className="text-xl font-bold text-rose-600 mt-1">{money(outstanding)}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Active loans</p><p className="text-xl font-bold text-slate-800 mt-1">{rows.filter((row) => row.status === "ACTIVE").length}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Total borrowed</p><p className="text-xl font-bold text-slate-800 mt-1">{money(rows.reduce((sum, row) => sum + Number(row.principal || 0), 0))}</p></Card>
      </div>

      <Card>
        {loans.loading ? <Spinner label="Loading loans" /> : loans.error ? (
          <EmptyState icon="⚠️" title="Could not load loans" message={loans.error} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(row) => row._id}
            empty="No loans recorded."
            columns={[
              { key: "loanNumber", label: "Loan", render: (row) => <span className="font-mono text-xs font-semibold">{row.loanNumber}</span> },
              { key: "lender", label: "Lender" },
              { key: "type", label: "Type" },
              { key: "principal", label: "Principal", align: "right", render: (row) => money(row.principal) },
              { key: "interestRate", label: "Rate", align: "right", render: (row) => `${row.interestRate || 0}%` },
              { key: "maturityDate", label: "Maturity", render: (row) => shortDate(row.maturityDate) },
              { key: "outstandingPrincipal", label: "Outstanding", align: "right", render: (row) => <span className="font-semibold">{money(row.outstandingPrincipal)}</span> },
              { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="flex justify-end gap-1">
                    {!row.disbursementJournalId && row.status === "ACTIVE" && (
                      <Button className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ date: today() }); setModal("disburse"); }}>Disburse</Button>
                    )}
                    {row.status === "ACTIVE" && Number(row.outstandingPrincipal) > 0 && (
                      <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ amount: row.outstandingPrincipal, date: today() }); setModal("repay"); }}>Repay</Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal open={Boolean(modal)} onClose={() => { setModal(null); setTarget(null); }} title={modal === "loan" ? "New loan" : modal === "disburse" ? `Disburse ${target?.loanNumber || "loan"}` : "Record repayment"}>
        <form onSubmit={submit} className="space-y-3">
          {modal === "loan" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Lender" required><input required className={inputClass} value={form.lender || ""} onChange={(event) => setForm({ ...form, lender: event.target.value })} /></Field>
                <Field label="Type">
                  <select className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                    {["BANK", "BUSINESS", "OWNER", "OTHER"].map((row) => <option key={row} value={row}>{row}</option>)}
                  </select>
                </Field>
                <Field label="Principal" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.principal || ""} onChange={(event) => setForm({ ...form, principal: event.target.value })} /></Field>
                <Field label="Interest rate %"><input type="number" min="0" step="0.01" className={inputClass} value={form.interestRate || 0} onChange={(event) => setForm({ ...form, interestRate: event.target.value })} /></Field>
                <Field label="Loan date"><input type="date" className={inputClass} value={form.loanDate} onChange={(event) => setForm({ ...form, loanDate: event.target.value })} /></Field>
                <Field label="Maturity date" required><input type="date" required className={inputClass} value={form.maturityDate || ""} onChange={(event) => setForm({ ...form, maturityDate: event.target.value })} /></Field>
              </div>
              <Field label="Repayment frequency">
                <select className={inputClass} value={form.repaymentFrequency} onChange={(event) => setForm({ ...form, repaymentFrequency: event.target.value })}>
                  {["MONTHLY", "QUARTERLY", "ANNUALLY"].map((row) => <option key={row} value={row}>{row}</option>)}
                </select>
              </Field>
            </>
          )}

          {modal === "disburse" && (
            <>
              <p className="text-xs text-slate-500">Principal {money(target?.principal)} will be booked to the selected bank.</p>
              <Field label="Bank account" required>
                <select required className={inputClass} value={form.bankAccountId || ""} onChange={(event) => setForm({ ...form, bankAccountId: event.target.value })}>
                  <option value="">Select bank…</option>
                  {bankRows.map((row) => <option key={row._id} value={row._id}>{row.bankName} · {row.accountNumber}</option>)}
                </select>
              </Field>
              <Field label="Date"><input type="date" className={inputClass} value={form.date || ""} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
            </>
          )}

          {modal === "repay" && (
            <>
              <p className="text-xs text-slate-500">Outstanding principal: {money(target?.outstandingPrincipal)}</p>
              <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Principal portion"><input type="number" min="0" step="0.01" className={inputClass} value={form.principal || 0} onChange={(event) => setForm({ ...form, principal: event.target.value })} /></Field>
                <Field label="Interest portion"><input type="number" min="0" step="0.01" className={inputClass} value={form.interest || 0} onChange={(event) => setForm({ ...form, interest: event.target.value })} /></Field>
              </div>
              <Field label="Reference"><input className={inputClass} value={form.reference || ""} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>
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
