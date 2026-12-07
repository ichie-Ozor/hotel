import React, { useState } from "react";
import { HiOutlineCreditCard, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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
  { id: "customers", label: "Customer accounts" },
  { id: "aging", label: "Aging" },
];

const CUSTOMER_TYPES = ["CORPORATE", "TRAVEL_AGENCY", "EVENT_ORGANIZER", "GOVERNMENT", "INDIVIDUAL", "OTHER"];

export default function Receivables() {
  const [tab, setTab] = useState("customers");
  const [modal, setModal] = useState(null);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const customers = useFinanceResource(() => financeService.getCustomers({ limit: 100 }), [], { customers: [] });
  const aging = useFinanceResource(() => financeService.getReceivableAging(), []);
  const rows = listFrom(customers.data, "customers", "receivables", "records");
  const agingRows = listFrom(aging.data, "aging", "buckets", "customers", "records");
  const totalOutstanding = rows.reduce((sum, row) => sum + Number(row.balance || row.outstanding || 0), 0);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "customer") {
        await financeService.createCustomer({
          code: form.code || undefined,
          name: form.name,
          type: form.type,
          contactPerson: form.contactPerson,
          phone: form.phone,
          email: form.email,
          creditLimit: Number(form.creditLimit || 0),
          creditPeriodDays: Number(form.creditPeriodDays || 30),
        });
        toast.success("Customer account created");
      } else if (modal === "collection") {
        await financeService.logCollection(target._id, {
          amount: Number(form.amount),
          method: form.method,
          reference: form.reference,
          notes: form.notes,
        });
        toast.success("Collection recorded");
      }
      setModal(null);
      setTarget(null);
      setForm({});
      customers.reload();
      aging.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Receivables"
        subtitle="Corporate credit, guest balances and collections."
        icon={<HiOutlineCreditCard className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => { customers.reload(); aging.reload(); }}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => { setForm({ type: "CORPORATE", creditPeriodDays: 30, creditLimit: 0 }); setModal("customer"); }}>
              <HiOutlinePlus className="w-4 h-4" /> New customer
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Total outstanding</p><p className="text-xl font-bold text-amber-600 mt-1">{money(totalOutstanding)}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Customer accounts</p><p className="text-xl font-bold text-slate-800 mt-1">{rows.length}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Over credit limit</p><p className="text-xl font-bold text-rose-600 mt-1">{rows.filter((row) => Number(row.balance || 0) > Number(row.creditLimit || 0) && Number(row.creditLimit) > 0).length}</p></Card>
      </div>

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "customers" ? (
        <Card>
          {customers.loading ? <Spinner label="Loading customer accounts" /> : customers.error ? (
            <EmptyState icon="⚠️" title="Could not load receivables" message={customers.error} />
          ) : (
            <DataTable
              rows={rows}
              rowKey={(row) => row._id}
              empty="No customer accounts yet."
              columns={[
                { key: "code", label: "Code", render: (row) => <span className="font-mono text-xs">{row.code}</span> },
                { key: "name", label: "Customer" },
                { key: "type", label: "Type", render: (row) => String(row.type || "").replace(/_/g, " ") },
                { key: "creditLimit", label: "Credit limit", align: "right", render: (row) => money(row.creditLimit) },
                { key: "creditPeriodDays", label: "Terms", align: "right", render: (row) => `${row.creditPeriodDays || 0} days` },
                { key: "balance", label: "Balance", align: "right", render: (row) => <span className="font-semibold">{money(row.balance ?? row.outstanding)}</span> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status || "ACTIVE"} /> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <div className="flex justify-end gap-1">
                      <Button className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ method: "BANK_TRANSFER", amount: row.balance ?? row.outstanding }); setModal("collection"); }}>Collect</Button>
                      <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => {
                        financeService.getCustomerStatement(row._id)
                          .then((data) => toast.success(`${row.name}: ${money(data?.closingBalance ?? data?.balance ?? row.balance)} closing balance`))
                          .catch((err) => toast.error(err?.response?.data?.message || "Could not load statement"));
                      }}>Statement</Button>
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
              rowKey={(row) => row._id || row.customerId || row.name}
              empty="No aging data."
              columns={[
                { key: "name", label: "Customer", render: (row) => row.name || row.customerName || row.partyName || "—" },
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

      <Modal open={Boolean(modal)} onClose={() => { setModal(null); setTarget(null); }} title={modal === "customer" ? "New customer account" : `Collection from ${target?.name || "customer"}`}>
        <form onSubmit={submit} className="space-y-3">
          {modal === "customer" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Name" required><input required className={inputClass} value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
                <Field label="Code" hint="Generated from the name when blank"><input className={inputClass} value={form.code || ""} onChange={(event) => setForm({ ...form, code: event.target.value })} /></Field>
                <Field label="Type">
                  <select className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                    {CUSTOMER_TYPES.map((row) => <option key={row} value={row}>{row.replace(/_/g, " ")}</option>)}
                  </select>
                </Field>
                <Field label="Contact person"><input className={inputClass} value={form.contactPerson || ""} onChange={(event) => setForm({ ...form, contactPerson: event.target.value })} /></Field>
                <Field label="Phone"><input className={inputClass} value={form.phone || ""} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field>
                <Field label="Email"><input type="email" className={inputClass} value={form.email || ""} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
                <Field label="Credit limit"><input type="number" min="0" step="0.01" className={inputClass} value={form.creditLimit || 0} onChange={(event) => setForm({ ...form, creditLimit: event.target.value })} /></Field>
                <Field label="Credit period (days)"><input type="number" min="0" className={inputClass} value={form.creditPeriodDays || 30} onChange={(event) => setForm({ ...form, creditPeriodDays: event.target.value })} /></Field>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-500">Outstanding balance: {money(target?.balance ?? target?.outstanding)}</p>
              <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
              <Field label="Method">
                <select className={inputClass} value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })}>
                  {["BANK_TRANSFER", "CASH", "POS", "CHEQUE"].map((row) => <option key={row} value={row}>{row.replace(/_/g, " ")}</option>)}
                </select>
              </Field>
              <Field label="Reference"><input className={inputClass} value={form.reference || ""} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>
              <Field label="Notes"><input className={inputClass} value={form.notes || ""} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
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
