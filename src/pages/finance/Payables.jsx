import React, { useState } from "react";
import { HiOutlineShoppingCart, HiOutlineRefresh } from "react-icons/hi";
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
  { id: "invoices", label: "Supplier invoices" },
  { id: "aging", label: "Aging" },
];

export default function Payables() {
  const [tab, setTab] = useState("invoices");
  const [modal, setModal] = useState(null);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const payables = useFinanceResource(() => financeService.getPayables({ limit: 100 }), [], { invoices: [] });
  const aging = useFinanceResource(() => financeService.getPayableAging(), []);
  const banks = useFinanceResource(() => financeService.getBanks(), [], { banks: [] });

  const rows = listFrom(payables.data, "invoices", "payables", "records");
  const bankRows = listFrom(banks.data, "banks", "accounts", "records");
  const agingRows = listFrom(aging.data, "aging", "buckets", "suppliers", "records");
  const totals = payables.data?.totals || payables.data?.summary || {};

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await financeService.payPayable(target._id, {
        amount: Number(form.amount),
        method: form.method,
        bankAccountId: form.bankAccountId || undefined,
        reference: form.reference,
      });
      toast.success("Supplier payment recorded");
      setModal(null);
      setTarget(null);
      payables.reload();
      aging.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Payment failed");
    } finally {
      setSaving(false);
    }
  };

  const act = async (fn, message) => {
    try {
      await fn();
      toast.success(message);
      payables.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Payables"
        subtitle="Supplier liabilities, matching and payment runs."
        icon={<HiOutlineShoppingCart className="w-5 h-5" />}
        actions={<Button variant="secondary" onClick={() => { payables.reload(); aging.reload(); }}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Outstanding payables</p><p className="text-xl font-bold text-rose-600 mt-1">{money(totals.outstanding ?? totals.totalOutstanding ?? rows.reduce((sum, row) => sum + Number(row.balance || 0), 0))}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Open invoices</p><p className="text-xl font-bold text-slate-800 mt-1">{rows.filter((row) => Number(row.balance) > 0).length}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Overdue</p><p className="text-xl font-bold text-amber-600 mt-1">{rows.filter((row) => row.status === "OVERDUE").length}</p></Card>
      </div>

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "invoices" ? (
        <Card>
          {payables.loading ? <Spinner label="Loading payables" /> : payables.error ? (
            <EmptyState icon="⚠️" title="Could not load payables" message={payables.error} />
          ) : (
            <DataTable
              rows={rows}
              rowKey={(row) => row._id}
              empty="No supplier invoices."
              columns={[
                { key: "invoiceNumber", label: "Invoice", render: (row) => <span className="font-mono text-xs font-semibold">{row.invoiceNumber}</span> },
                { key: "partyName", label: "Supplier" },
                { key: "issueDate", label: "Issued", render: (row) => shortDate(row.issueDate) },
                { key: "dueDate", label: "Due", render: (row) => shortDate(row.dueDate) },
                { key: "total", label: "Total", align: "right", render: (row) => money(row.total) },
                { key: "balance", label: "Balance", align: "right", render: (row) => <span className="font-semibold">{money(row.balance)}</span> },
                { key: "matchStatus", label: "Match", render: (row) => <FinanceStatus status={row.matchStatus} /> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <div className="flex justify-end gap-1">
                      {["DRAFT", "PENDING_APPROVAL"].includes(row.status) && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.approvePayable(row._id), "Payable approved")}>Approve</Button>
                      )}
                      {row.matchStatus === "PENDING" && (
                        <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.matchPayable(row._id), "Payable matched")}>Match</Button>
                      )}
                      {Number(row.balance) > 0 && ["APPROVED", "PARTIALLY_PAID", "OVERDUE"].includes(row.status) && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ amount: row.balance, method: "BANK_TRANSFER" }); setModal(true); }}>Pay</Button>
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
          {aging.loading ? <Spinner label="Loading aging" /> : (
            <DataTable
              rows={agingRows}
              rowKey={(row) => row._id || row.supplierId || row.name}
              empty="No aging data."
              columns={[
                { key: "name", label: "Supplier", render: (row) => row.name || row.supplierName || row.partyName || "—" },
                { key: "current", label: "Current", align: "right", render: (row) => money(row.current ?? row.buckets?.current) },
                { key: "days30", label: "1-30", align: "right", render: (row) => money(row.days30 ?? row.buckets?.days30) },
                { key: "days60", label: "31-60", align: "right", render: (row) => money(row.days60 ?? row.buckets?.days60) },
                { key: "days90", label: "61-90", align: "right", render: (row) => money(row.days90 ?? row.buckets?.days90) },
                { key: "over90", label: "90+", align: "right", render: (row) => money(row.over90 ?? row.buckets?.over90) },
                { key: "total", label: "Total", align: "right", render: (row) => <span className="font-semibold">{money(row.total ?? row.balance)}</span> },
              ]}
            />
          )}
        </Card>
      )}

      <Modal open={modal} onClose={() => { setModal(false); setTarget(null); }} title={`Pay ${target?.partyName || "supplier"}`}>
        <form onSubmit={submit} className="space-y-3">
          <p className="text-xs text-slate-500">Invoice {target?.invoiceNumber} · balance {money(target?.balance)}</p>
          <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
          <Field label="Method">
            <select className={inputClass} value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })}>
              {["BANK_TRANSFER", "CASH", "CHEQUE", "POS"].map((row) => <option key={row} value={row}>{row.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          {form.method === "BANK_TRANSFER" && (
            <Field label="Bank account">
              <select className={inputClass} value={form.bankAccountId || ""} onChange={(event) => setForm({ ...form, bankAccountId: event.target.value })}>
                <option value="">Default bank</option>
                {bankRows.map((row) => <option key={row._id} value={row._id}>{row.bankName} · {row.accountNumber}</option>)}
              </select>
            </Field>
          )}
          <Field label="Reference"><input className={inputClass} value={form.reference || ""} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => { setModal(false); setTarget(null); }}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Paying…" : "Record payment"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
