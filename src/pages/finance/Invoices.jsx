import React, { useState } from "react";
import { HiOutlineDocumentReport, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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

const line = () => ({ description: "", quantity: 1, unitPrice: "", taxRate: "" });

export default function Invoices() {
  const [tab, setTab] = useState("AR");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: "AR",
    customerId: "",
    supplierId: "",
    issueDate: today(),
    dueDate: today(),
    notes: "",
    lines: [line()],
  });

  const invoices = useFinanceResource(
    () => financeService.getInvoices({ type: tab, status: status || undefined, limit: 100 }),
    [tab, status],
    { invoices: [] },
  );
  const customers = useFinanceResource(() => financeService.getCustomers({ limit: 200 }), [], []);
  const suppliers = useFinanceResource(() => financeService.getPayableSuppliers({ limit: 200 }), [], []);

  const rows = listFrom(invoices.data, "invoices", "records");
  const customerList = listFrom(customers.data, "customers", "records");
  const supplierList = listFrom(suppliers.data, "suppliers", "records");

  const total = form.lines.reduce(
    (sum, row) => sum + Number(row.quantity || 0) * Number(row.unitPrice || 0),
    0,
  );

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await financeService.createInvoice({
        type: form.type,
        customerId: form.type === "AR" ? form.customerId : undefined,
        supplierId: form.type === "AP" ? form.supplierId : undefined,
        issueDate: form.issueDate,
        dueDate: form.dueDate,
        notes: form.notes,
        lines: form.lines
          .filter((row) => row.description && Number(row.unitPrice) >= 0)
          .map((row) => ({
            description: row.description,
            quantity: Number(row.quantity) || 1,
            unitPrice: Number(row.unitPrice) || 0,
            taxRate: Number(row.taxRate) || 0,
          })),
      });
      toast.success("Invoice saved as draft");
      setModal(false);
      setForm({ type: tab, customerId: "", supplierId: "", issueDate: today(), dueDate: today(), notes: "", lines: [line()] });
      invoices.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create invoice");
    } finally {
      setSaving(false);
    }
  };

  const act = async (fn, success) => {
    try {
      await fn();
      toast.success(success);
      invoices.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Invoices"
        subtitle="Receivable and payable invoices with approval, credit control and 3-way matching."
        icon={<HiOutlineDocumentReport className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={invoices.reload}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => { setForm({ ...form, type: tab }); setModal(true); }}><HiOutlinePlus className="w-4 h-4" /> New invoice</Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
          {["AR", "AP"].map((type) => (
            <button key={type} type="button" onClick={() => setTab(type)} className={`px-3 py-1.5 text-sm font-medium rounded-lg ${tab === type ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>
              {type === "AR" ? "Receivable" : "Payable"}
            </button>
          ))}
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass + " max-w-[180px]"}>
          <option value="">All statuses</option>
          {["DRAFT", "PENDING_APPROVAL", "APPROVED", "PARTIALLY_PAID", "PAID", "OVERDUE", "VOID"].map((value) => (
            <option key={value} value={value}>{value.replace(/_/g, " ")}</option>
          ))}
        </select>
      </div>

      <Card>
        {invoices.loading ? (
          <Spinner label="Loading invoices" />
        ) : invoices.error ? (
          <EmptyState icon="⚠️" title="Could not load invoices" message={invoices.error} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(row) => row._id}
            empty="No invoices for this filter."
            columns={[
              { key: "invoiceNumber", label: "Invoice", render: (row) => <span className="font-mono text-xs font-semibold">{row.invoiceNumber}</span> },
              { key: "partyName", label: tab === "AR" ? "Customer" : "Supplier" },
              { key: "issueDate", label: "Issued", render: (row) => shortDate(row.issueDate) },
              { key: "dueDate", label: "Due", render: (row) => shortDate(row.dueDate) },
              { key: "total", label: "Total", align: "right", render: (row) => money(row.total) },
              { key: "balance", label: "Balance", align: "right", render: (row) => money(row.balance) },
              { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="flex justify-end gap-1">
                    {["DRAFT", "PENDING_APPROVAL"].includes(row.status) && tab === "AR" && (
                      <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.approveInvoice(row._id), "Invoice approved and posted")}>Approve</Button>
                    )}
                    {row.matchStatus === "PENDING" && (
                      <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.matchInvoice(row._id), "Invoice matched")}>Match</Button>
                    )}
                    {row.status !== "VOID" && row.status !== "PAID" && (
                      <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => {
                        const reason = window.prompt("Reason for voiding this invoice:");
                        if (reason) act(() => financeService.voidInvoice(row._id, { reason }), "Invoice voided");
                      }}>Void</Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title="New invoice" width="max-w-3xl">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Field label="Type">
              <select className={inputClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                <option value="AR">Receivable (AR)</option>
                <option value="AP">Payable (AP)</option>
              </select>
            </Field>
            {form.type === "AR" ? (
              <Field label="Customer" required>
                <select required className={inputClass} value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}>
                  <option value="">Select customer…</option>
                  {customerList.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </Field>
            ) : (
              <Field label="Supplier" required>
                <select required className={inputClass} value={form.supplierId} onChange={(event) => setForm({ ...form, supplierId: event.target.value })}>
                  <option value="">Select supplier…</option>
                  {supplierList.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </Field>
            )}
            <Field label="Issue date"><input type="date" className={inputClass} value={form.issueDate} onChange={(event) => setForm({ ...form, issueDate: event.target.value })} /></Field>
            <Field label="Due date"><input type="date" className={inputClass} value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></Field>
          </div>

          <div className="space-y-2">
            {form.lines.map((row, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2">
                <input placeholder="Description" className={`${inputClass} col-span-5`} value={row.description} onChange={(event) => setForm({ ...form, lines: form.lines.map((item, i) => i === index ? { ...item, description: event.target.value } : item) })} />
                <input type="number" min="0" step="0.01" placeholder="Qty" className={`${inputClass} col-span-2`} value={row.quantity} onChange={(event) => setForm({ ...form, lines: form.lines.map((item, i) => i === index ? { ...item, quantity: event.target.value } : item) })} />
                <input type="number" min="0" step="0.01" placeholder="Unit price" className={`${inputClass} col-span-2`} value={row.unitPrice} onChange={(event) => setForm({ ...form, lines: form.lines.map((item, i) => i === index ? { ...item, unitPrice: event.target.value } : item) })} />
                <input type="number" min="0" step="0.01" placeholder="Tax %" className={`${inputClass} col-span-2`} value={row.taxRate} onChange={(event) => setForm({ ...form, lines: form.lines.map((item, i) => i === index ? { ...item, taxRate: event.target.value } : item) })} />
                <button type="button" className="col-span-1 text-rose-600 text-xs" onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })}>✕</button>
              </div>
            ))}
            <button type="button" className="text-xs font-medium text-emerald-700" onClick={() => setForm({ ...form, lines: [...form.lines, line()] })}>+ Add line</button>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <span className="text-slate-500">Subtotal before tax</span>
            <span className="font-bold text-slate-800">{money(total)}</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save draft"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
