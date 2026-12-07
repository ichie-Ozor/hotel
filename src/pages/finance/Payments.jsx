import React, { useMemo, useState } from "react";
import { HiOutlineCash, HiOutlinePlus, HiOutlineRefresh, HiOutlineSearch } from "react-icons/hi";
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
  today,
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const METHODS = ["CASH", "BANK_TRANSFER", "POS", "CARD", "CHEQUE", "MOBILE_MONEY"];
const TYPES = [
  ["GUEST_RECEIPT", "Guest receipt"],
  ["CUSTOMER_RECEIPT", "Customer receipt"],
  ["GUEST_DEPOSIT", "Guest deposit"],
  ["OTHER_RECEIPT", "Other receipt"],
  ["SUPPLIER_PAYMENT", "Supplier payment"],
  ["OTHER_PAYMENT", "Other payment"],
];

const blank = () => ({
  type: "GUEST_RECEIPT",
  amount: "",
  method: "CASH",
  partyName: "",
  transactionReference: "",
  paymentDate: today(),
  notes: "",
});

export default function Payments() {
  const [filters, setFilters] = useState({ status: "", method: "", type: "", search: "" });
  const [modal, setModal] = useState(null); // create | split | refund | void
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(blank());
  const [components, setComponents] = useState([
    { method: "CASH", amount: "", transactionReference: "" },
    { method: "BANK_TRANSFER", amount: "", transactionReference: "" },
  ]);

  const payments = useFinanceResource(
    () =>
      financeService.getPayments({
        status: filters.status || undefined,
        method: filters.method || undefined,
        type: filters.type || undefined,
        search: filters.search || undefined,
        limit: 100,
      }),
    [filters],
    { payments: [], total: 0 },
  );

  const rows = listFrom(payments.data, "payments", "records", "items");
  const totalIn = useMemo(
    () => rows.filter((row) => row.direction === "IN" && row.status === "COMPLETED").reduce((sum, row) => sum + Number(row.amount || 0), 0),
    [rows],
  );
  const totalOut = useMemo(
    () => rows.filter((row) => row.direction === "OUT").reduce((sum, row) => sum + Number(row.amount || 0), 0),
    [rows],
  );

  const close = () => {
    setModal(null);
    setTarget(null);
    setForm(blank());
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "create") {
        await financeService.createPayment({ ...form, amount: Number(form.amount) });
        toast.success("Payment recorded");
      } else if (modal === "split") {
        const clean = components
          .filter((row) => Number(row.amount) > 0)
          .map((row) => ({ ...row, amount: Number(row.amount) }));
        await financeService.createSplitPayment({
          ...form,
          amount: clean.reduce((sum, row) => sum + row.amount, 0),
          components: clean,
        });
        toast.success("Split payment recorded");
      } else if (modal === "refund") {
        await financeService.refundPayment({
          paymentId: target._id,
          amount: Number(form.amount),
          method: form.method,
          reason: form.notes || "Guest refund",
        });
        toast.success("Refund recorded");
      } else if (modal === "void") {
        await financeService.voidPayment(target._id, { reason: form.notes });
        toast.success("Payment voided");
      }
      close();
      payments.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Payments & Receipts"
        subtitle="Money in and out of the hotel, with split tenders, refunds and voids."
        icon={<HiOutlineCash className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => { setModal("split"); setForm(blank()); }}>
              Split payment
            </Button>
            <Button onClick={() => { setModal("create"); setForm(blank()); }}>
              <HiOutlinePlus className="w-4 h-4" /> Record payment
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Received</p><p className="text-xl font-bold text-emerald-600 mt-1">{money(totalIn)}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Paid out</p><p className="text-xl font-bold text-rose-600 mt-1">{money(totalOut)}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Transactions</p><p className="text-xl font-bold text-slate-800 mt-1">{rows.length}</p></Card>
      </div>

      <Card>
        <div className="flex flex-wrap gap-2 mb-3">
          <div className="relative flex-1 min-w-[220px]">
            <HiOutlineSearch className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              placeholder="Search payment number, party or reference"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })} className={inputClass + " max-w-[180px]"}>
            <option value="">All types</option>
            {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            <option value="REFUND">Refund</option>
          </select>
          <select value={filters.method} onChange={(event) => setFilters({ ...filters, method: event.target.value })} className={inputClass + " max-w-[160px]"}>
            <option value="">All methods</option>
            {METHODS.map((method) => <option key={method} value={method}>{method.replace(/_/g, " ")}</option>)}
          </select>
          <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className={inputClass + " max-w-[160px]"}>
            <option value="">All statuses</option>
            {["COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED", "VOID", "FAILED"].map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
          </select>
          <Button variant="secondary" onClick={payments.reload}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
        </div>

        {payments.loading ? (
          <Spinner label="Loading payments" />
        ) : payments.error ? (
          <EmptyState icon="⚠️" title="Could not load payments" message={payments.error} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(row) => row._id}
            empty="No payments recorded yet."
            columns={[
              { key: "paymentNumber", label: "Payment", render: (row) => <span className="font-mono text-xs font-semibold">{row.paymentNumber}</span> },
              { key: "paymentDate", label: "Date", render: (row) => new Date(row.paymentDate || row.createdAt).toLocaleDateString() },
              { key: "partyName", label: "Party", render: (row) => row.partyName || "—" },
              { key: "type", label: "Type", render: (row) => <span className="text-[11px] uppercase text-slate-500">{row.type?.replace(/_/g, " ")}</span> },
              { key: "method", label: "Method", render: (row) => row.method?.replace(/_/g, " ") },
              {
                key: "amount",
                label: "Amount",
                align: "right",
                render: (row) => (
                  <span className={`font-semibold ${row.direction === "OUT" ? "text-rose-600" : "text-emerald-700"}`}>
                    {row.direction === "OUT" ? "-" : ""}{money(row.amount)}
                  </span>
                ),
              },
              { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="flex justify-end gap-1">
                    {row.direction === "IN" && ["COMPLETED", "PARTIALLY_REFUNDED"].includes(row.status) && (
                      <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ ...blank(), amount: row.amount - (row.refundedAmount || 0), method: row.method }); setModal("refund"); }}>
                        Refund
                      </Button>
                    )}
                    {row.status === "COMPLETED" && (
                      <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm(blank()); setModal("void"); }}>
                        Void
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal open={Boolean(modal)} onClose={close} title={modal === "split" ? "Split payment" : modal === "refund" ? `Refund ${target?.paymentNumber || ""}` : modal === "void" ? `Void ${target?.paymentNumber || ""}` : "Record payment"} width="max-w-2xl">
        <form onSubmit={submit} className="space-y-3">
          {modal === "void" ? (
            <Field label="Reason" required>
              <input required className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
            </Field>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {modal !== "refund" && (
                <Field label="Type">
                  <select className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                    {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Party / payer">
                <input className={inputClass} value={form.partyName} onChange={(event) => setForm({ ...form, partyName: event.target.value })} placeholder="Guest or supplier name" />
              </Field>
              <Field label="Date">
                <input type="date" className={inputClass} value={form.paymentDate} onChange={(event) => setForm({ ...form, paymentDate: event.target.value })} />
              </Field>
              <Field label="Reference">
                <input className={inputClass} value={form.transactionReference} onChange={(event) => setForm({ ...form, transactionReference: event.target.value })} placeholder="Bank or POS reference" />
              </Field>
              {modal !== "split" && (
                <Field label="Amount" required>
                  <input type="number" min="0" step="0.01" required className={inputClass} value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
                </Field>
              )}
              {modal !== "split" && (
                <Field label="Method">
                  <select className={inputClass} value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })}>
                    {METHODS.map((method) => <option key={method} value={method}>{method.replace(/_/g, " ")}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Notes">
                <input className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
              </Field>
            </div>
          )}

          {modal === "split" && (
            <div className="space-y-2">
              <p className="text-xs text-slate-500">Each tender posts its own receipt against the same batch.</p>
              {components.map((row, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2">
                  <select className={`${inputClass} col-span-4`} value={row.method} onChange={(event) => setComponents(components.map((item, i) => i === index ? { ...item, method: event.target.value } : item))}>
                    {METHODS.map((method) => <option key={method} value={method}>{method.replace(/_/g, " ")}</option>)}
                  </select>
                  <input type="number" min="0" step="0.01" placeholder="Amount" className={`${inputClass} col-span-4`} value={row.amount} onChange={(event) => setComponents(components.map((item, i) => i === index ? { ...item, amount: event.target.value } : item))} />
                  <input placeholder="Reference" className={`${inputClass} col-span-3`} value={row.transactionReference} onChange={(event) => setComponents(components.map((item, i) => i === index ? { ...item, transactionReference: event.target.value } : item))} />
                  <button type="button" className="col-span-1 text-rose-600 text-xs" onClick={() => setComponents(components.filter((_, i) => i !== index))}>✕</button>
                </div>
              ))}
              <button type="button" className="text-xs font-medium text-emerald-700" onClick={() => setComponents([...components, { method: "CASH", amount: "", transactionReference: "" }])}>+ Add tender</button>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Confirm"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
