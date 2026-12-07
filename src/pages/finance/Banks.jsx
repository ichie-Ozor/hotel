import React, { useState } from "react";
import { HiOutlineOfficeBuilding, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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
  today,
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const TABS = [
  { id: "accounts", label: "Bank accounts" },
  { id: "transactions", label: "Transactions" },
  { id: "reconciliations", label: "Reconciliations" },
];

export default function Banks() {
  const [tab, setTab] = useState("accounts");
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const banks = useFinanceResource(() => financeService.getBanks(), [], { banks: [] });
  const transactions = useFinanceResource(() => financeService.getBankTransactions({ limit: 100 }), [], { transactions: [] });
  const reconciliations = useFinanceResource(() => financeService.getReconciliations({ limit: 50 }), [], { reconciliations: [] });
  const accounts = useFinanceResource(() => financeService.getAccounts({ activeOnly: true }), [], []);

  const bankRows = listFrom(banks.data, "banks", "accounts", "records");
  const txRows = listFrom(transactions.data, "transactions", "records");
  const recRows = listFrom(reconciliations.data, "reconciliations", "records");
  const ledgerAccounts = listFrom(accounts.data, "accounts", "records").filter((row) => String(row.type).includes("ASSET") || row.category === "ASSET");
  const totalBank = bankRows.reduce((sum, row) => sum + Number(row.currentBalance || 0), 0);

  const reloadAll = () => { banks.reload(); transactions.reload(); reconciliations.reload(); };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "bank") {
        await financeService.createBank({
          code: form.code,
          bankName: form.bankName,
          accountName: form.accountName,
          accountNumber: form.accountNumber,
          accountType: form.accountType,
          ledgerAccountId: form.ledgerAccountId,
          openingBalance: Number(form.openingBalance || 0),
          notes: form.notes,
        });
        toast.success("Bank account added");
      } else if (modal === "transfer") {
        await financeService.transferBetweenBanks({
          fromBankAccountId: form.fromBankAccountId,
          toBankAccountId: form.toBankAccountId,
          amount: Number(form.amount),
          reference: form.reference,
          notes: form.notes,
        });
        toast.success("Bank transfer recorded");
      } else if (modal === "reconcile") {
        await financeService.createReconciliation({
          bankAccountId: form.bankAccountId,
          periodStart: form.periodStart,
          periodEnd: form.periodEnd,
          statementBalance: Number(form.statementBalance),
          outstandingDeposits: Number(form.outstandingDeposits || 0),
          outstandingCheques: Number(form.outstandingCheques || 0),
          status: form.status || "DRAFT",
        });
        toast.success("Reconciliation created");
      }
      setModal(null);
      setForm({});
      reloadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  const open = (name, values = {}) => { setForm(values); setModal(name); };

  return (
    <Page>
      <PageHeader
        title="Banking"
        subtitle="Bank accounts, transfers and statement reconciliation."
        icon={<HiOutlineOfficeBuilding className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={reloadAll}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => open("bank", { accountType: "CURRENT", openingBalance: 0 })}><HiOutlinePlus className="w-4 h-4" /> New bank</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Total bank balances</p><p className="text-xl font-bold text-slate-800 mt-1">{money(totalBank)}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Accounts</p><p className="text-xl font-bold text-slate-800 mt-1">{bankRows.length}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Open reconciliations</p><p className="text-xl font-bold text-amber-600 mt-1">{recRows.filter((row) => row.status !== "COMPLETED").length}</p></Card>
      </div>

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "accounts" && (
        <Card>
          <div className="flex justify-end gap-2 mb-2">
            <Button variant="secondary" onClick={() => open("transfer", { reference: `TRF-${Date.now()}` })}>Transfer between banks</Button>
            <Button onClick={() => open("reconcile", { periodStart: today(), periodEnd: today(), status: "DRAFT" })}>Reconcile</Button>
          </div>
          {banks.loading ? <Spinner label="Loading banks" /> : (
            <DataTable
              rows={bankRows}
              rowKey={(row) => row._id}
              empty="No bank accounts configured."
              columns={[
                { key: "code", label: "Code", render: (row) => <span className="font-mono text-xs">{row.code}</span> },
                { key: "bankName", label: "Bank" },
                { key: "accountName", label: "Account name" },
                { key: "accountNumber", label: "Number", render: (row) => <span className="font-mono text-xs">{row.accountNumber}</span> },
                { key: "accountType", label: "Type", render: (row) => String(row.accountType || "").replace(/_/g, " ") },
                { key: "currentBalance", label: "Balance", align: "right", render: (row) => <span className="font-semibold">{money(row.currentBalance)}</span> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status || "ACTIVE"} /> },
              ]}
            />
          )}
        </Card>
      )}

      {tab === "transactions" && (
        <Card>
          {transactions.loading ? <Spinner label="Loading bank transactions" /> : (
            <DataTable
              rows={txRows}
              rowKey={(row) => row._id}
              empty="No bank transactions recorded."
              columns={[
                { key: "date", label: "Date", render: (row) => shortDate(row.transactionDate || row.date || row.createdAt) },
                { key: "reference", label: "Reference", render: (row) => row.reference || row.transactionReference || "—" },
                { key: "description", label: "Description", render: (row) => row.description || "—" },
                { key: "bankAccount", label: "Bank", render: (row) => row.bankAccount?.bankName || bankRows.find((item) => item._id === row.bankAccountId)?.bankName || "—" },
                { key: "direction", label: "Dir", render: (row) => row.direction || (row.type === "DEPOSIT" ? "IN" : "OUT") },
                { key: "amount", label: "Amount", align: "right", render: (row) => <span className={(row.direction || "").toUpperCase() === "OUT" ? "text-rose-600 font-semibold" : "text-emerald-700 font-semibold"}>{money(row.amount)}</span> },
                { key: "reconciled", label: "Reconciled", render: (row) => (row.reconciled || row.isReconciled ? "Yes" : "No") },
              ]}
            />
          )}
        </Card>
      )}

      {tab === "reconciliations" && (
        <Card>
          {reconciliations.loading ? <Spinner label="Loading reconciliations" /> : (
            <DataTable
              rows={recRows}
              rowKey={(row) => row._id}
              empty="No reconciliations yet."
              columns={[
                { key: "reconciliationNumber", label: "Number", render: (row) => <span className="font-mono text-xs">{row.reconciliationNumber || String(row._id).slice(-6)}</span> },
                { key: "bank", label: "Bank", render: (row) => row.bankAccount?.bankName || bankRows.find((item) => item._id === row.bankAccountId)?.bankName || "—" },
                { key: "periodEnd", label: "Period end", render: (row) => shortDate(row.periodEnd) },
                { key: "statementBalance", label: "Statement", align: "right", render: (row) => money(row.statementBalance) },
                { key: "bookBalance", label: "Book", align: "right", render: (row) => money(row.bookBalance) },
                { key: "difference", label: "Difference", align: "right", render: (row) => <span className={Math.abs(Number(row.difference || 0)) > 0.01 ? "text-rose-600 font-semibold" : "text-emerald-700"}>{money(row.difference)}</span> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              ]}
            />
          )}
        </Card>
      )}

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} title={modal === "bank" ? "New bank account" : modal === "transfer" ? "Bank transfer" : "Bank reconciliation"}>
        <form onSubmit={submit} className="space-y-3">
          {modal === "bank" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Code" required><input required className={inputClass} value={form.code || ""} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="ZENITH-001" /></Field>
                <Field label="Bank name" required><input required className={inputClass} value={form.bankName || ""} onChange={(event) => setForm({ ...form, bankName: event.target.value })} /></Field>
                <Field label="Account name" required><input required className={inputClass} value={form.accountName || ""} onChange={(event) => setForm({ ...form, accountName: event.target.value })} /></Field>
                <Field label="Account number" required><input required className={inputClass} value={form.accountNumber || ""} onChange={(event) => setForm({ ...form, accountNumber: event.target.value })} /></Field>
                <Field label="Account type">
                  <select className={inputClass} value={form.accountType} onChange={(event) => setForm({ ...form, accountType: event.target.value })}>
                    {["CURRENT", "SAVINGS", "DOMICILIARY", "POS_SETTLEMENT"].map((type) => <option key={type} value={type}>{type.replace(/_/g, " ")}</option>)}
                  </select>
                </Field>
                <Field label="Opening balance"><input type="number" step="0.01" className={inputClass} value={form.openingBalance || 0} onChange={(event) => setForm({ ...form, openingBalance: event.target.value })} /></Field>
              </div>
              <Field label="Ledger account" required hint="Bank balances post to this chart-of-accounts entry">
                <select required className={inputClass} value={form.ledgerAccountId || ""} onChange={(event) => setForm({ ...form, ledgerAccountId: event.target.value })}>
                  <option value="">Select ledger account…</option>
                  {ledgerAccounts.map((row) => <option key={row._id} value={row._id}>{row.code} · {row.name}</option>)}
                </select>
              </Field>
            </>
          )}

          {modal === "transfer" && (
            <>
              <Field label="From bank" required>
                <select required className={inputClass} value={form.fromBankAccountId || ""} onChange={(event) => setForm({ ...form, fromBankAccountId: event.target.value })}>
                  <option value="">Select bank…</option>
                  {bankRows.map((row) => <option key={row._id} value={row._id}>{row.bankName} · {row.accountNumber}</option>)}
                </select>
              </Field>
              <Field label="To bank" required>
                <select required className={inputClass} value={form.toBankAccountId || ""} onChange={(event) => setForm({ ...form, toBankAccountId: event.target.value })}>
                  <option value="">Select bank…</option>
                  {bankRows.map((row) => <option key={row._id} value={row._id}>{row.bankName} · {row.accountNumber}</option>)}
                </select>
              </Field>
              <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
              <Field label="Reference" required><input required className={inputClass} value={form.reference || ""} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>
            </>
          )}

          {modal === "reconcile" && (
            <>
              <Field label="Bank account" required>
                <select required className={inputClass} value={form.bankAccountId || ""} onChange={(event) => setForm({ ...form, bankAccountId: event.target.value })}>
                  <option value="">Select bank…</option>
                  {bankRows.map((row) => <option key={row._id} value={row._id}>{row.bankName} · {row.accountNumber}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Period start"><input type="date" className={inputClass} value={form.periodStart || ""} onChange={(event) => setForm({ ...form, periodStart: event.target.value })} /></Field>
                <Field label="Period end"><input type="date" className={inputClass} value={form.periodEnd || ""} onChange={(event) => setForm({ ...form, periodEnd: event.target.value })} /></Field>
              </div>
              <Field label="Statement balance" required><input type="number" step="0.01" required className={inputClass} value={form.statementBalance || ""} onChange={(event) => setForm({ ...form, statementBalance: event.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Outstanding deposits"><input type="number" step="0.01" className={inputClass} value={form.outstandingDeposits || 0} onChange={(event) => setForm({ ...form, outstandingDeposits: event.target.value })} /></Field>
                <Field label="Outstanding cheques"><input type="number" step="0.01" className={inputClass} value={form.outstandingCheques || 0} onChange={(event) => setForm({ ...form, outstandingCheques: event.target.value })} /></Field>
              </div>
              <Field label="Status">
                <select className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option value="DRAFT">Draft</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </Field>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Confirm"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
