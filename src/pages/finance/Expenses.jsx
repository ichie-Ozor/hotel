import React, { useState } from "react";
import { HiOutlineReceiptRefund, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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

const DEPARTMENTS = ["ADMINISTRATION", "FRONT_OFFICE", "HOUSEKEEPING", "KITCHEN", "RESTAURANT", "BAR", "MAINTENANCE", "SALES", "SECURITY"];

export default function Expenses() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const expenses = useFinanceResource(
    () => financeService.getExpenses({ status: status || undefined, search: search || undefined, limit: 100 }),
    [status, search],
    { expenses: [] },
  );
  const categories = useFinanceResource(() => financeService.getExpenseCategories(), [], []);
  const rows = listFrom(expenses.data, "expenses", "records");
  const categoryRows = listFrom(categories.data, "categories", "records");

  const reload = () => expenses.reload();

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "create") {
        await financeService.createExpense({
          categoryId: form.categoryId,
          department: form.department,
          payee: form.payee,
          description: form.description,
          amount: Number(form.amount),
          taxAmount: Number(form.taxAmount || 0),
          paymentMethod: form.paymentMethod,
          paymentSource: form.paymentSource,
          expenseDate: form.expenseDate,
          dueDate: form.dueDate,
        });
        toast.success("Expense created");
      } else if (modal === "reject") {
        await financeService.rejectExpense(target._id, { reason: form.reason });
        toast.success("Expense rejected");
      } else if (modal === "pay") {
        await financeService.payExpense(target._id, {
          amount: Number(form.amount || target.outstandingAmount),
          method: form.method,
        });
        toast.success("Expense paid");
      }
      setModal(null);
      setTarget(null);
      setForm({});
      reload();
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
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Expenses"
        subtitle="Departmental spend with approval, posting and payment control."
        icon={<HiOutlineReceiptRefund className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={reload}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => { setForm({ department: "ADMINISTRATION", paymentSource: "UNPAID", expenseDate: today(), paymentMethod: "BANK_TRANSFER" }); setModal("create"); }}>
              <HiOutlinePlus className="w-4 h-4" /> New expense
            </Button>
          </div>
        }
      />

      <Card>
        <div className="flex flex-wrap gap-2 mb-3">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search payee, number or description" className={inputClass + " flex-1 min-w-[220px]"} />
          <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass + " max-w-[190px]"}>
            <option value="">All statuses</option>
            {["DRAFT", "SUBMITTED", "PENDING_APPROVAL", "APPROVED", "PARTIALLY_PAID", "PAID", "REJECTED", "CANCELLED"].map((value) => (
              <option key={value} value={value}>{value.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>

        {expenses.loading ? <Spinner label="Loading expenses" /> : expenses.error ? (
          <EmptyState icon="⚠️" title="Could not load expenses" message={expenses.error} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(row) => row._id}
            empty="No expenses recorded."
            columns={[
              { key: "expenseNumber", label: "Number", render: (row) => <span className="font-mono text-xs font-semibold">{row.expenseNumber}</span> },
              { key: "expenseDate", label: "Date", render: (row) => shortDate(row.expenseDate) },
              { key: "payee", label: "Payee" },
              { key: "department", label: "Department", render: (row) => String(row.department || "").replace(/_/g, " ") },
              { key: "description", label: "Description", render: (row) => <span className="text-xs line-clamp-2 max-w-[220px]">{row.description}</span> },
              { key: "totalAmount", label: "Total", align: "right", render: (row) => money(row.totalAmount) },
              { key: "outstandingAmount", label: "Outstanding", align: "right", render: (row) => money(row.outstandingAmount) },
              { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="flex justify-end gap-1">
                    {["DRAFT", "SUBMITTED"].includes(row.status) && (
                      <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.submitExpense(row._id), "Submitted for approval")}>Submit</Button>
                    )}
                    {["SUBMITTED", "PENDING_APPROVAL"].includes(row.status) && (
                      <>
                        <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => financeService.approveExpense(row._id, { approve: true }), "Expense approved and posted")}>Approve</Button>
                        <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({}); setModal("reject"); }}>Reject</Button>
                      </>
                    )}
                    {["APPROVED", "PARTIALLY_PAID"].includes(row.status) && (
                      <Button className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ amount: row.outstandingAmount, method: row.paymentMethod }); setModal("pay"); }}>Pay</Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal open={Boolean(modal)} onClose={() => { setModal(null); setTarget(null); }} title={modal === "create" ? "New expense" : modal === "reject" ? "Reject expense" : "Pay expense"}>
        <form onSubmit={submit} className="space-y-3">
          {modal === "create" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Category" required>
                  <select required className={inputClass} value={form.categoryId || ""} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
                    <option value="">Select category…</option>
                    {categoryRows.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                  </select>
                </Field>
                <Field label="Department">
                  <select className={inputClass} value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}>
                    {DEPARTMENTS.map((row) => <option key={row} value={row}>{row.replace(/_/g, " ")}</option>)}
                  </select>
                </Field>
                <Field label="Payee" required><input required className={inputClass} value={form.payee || ""} onChange={(event) => setForm({ ...form, payee: event.target.value })} /></Field>
                <Field label="Date"><input type="date" className={inputClass} value={form.expenseDate} onChange={(event) => setForm({ ...form, expenseDate: event.target.value })} /></Field>
                <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
                <Field label="Tax amount"><input type="number" min="0" step="0.01" className={inputClass} value={form.taxAmount || 0} onChange={(event) => setForm({ ...form, taxAmount: event.target.value })} /></Field>
                <Field label="Payment method">
                  <select className={inputClass} value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}>
                    {["BANK_TRANSFER", "CASH", "POS", "CHEQUE"].map((row) => <option key={row} value={row}>{row.replace(/_/g, " ")}</option>)}
                  </select>
                </Field>
                <Field label="Due date"><input type="date" className={inputClass} value={form.dueDate || ""} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></Field>
              </div>
              <Field label="Description" required><input required className={inputClass} value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
            </>
          )}

          {modal === "reject" && (
            <Field label="Reason" required><input required className={inputClass} value={form.reason || ""} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></Field>
          )}

          {modal === "pay" && (
            <>
              <p className="text-xs text-slate-500">Outstanding on {target?.expenseNumber}: {money(target?.outstandingAmount)}</p>
              <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
              <Field label="Method">
                <select className={inputClass} value={form.method || "BANK_TRANSFER"} onChange={(event) => setForm({ ...form, method: event.target.value })}>
                  {["BANK_TRANSFER", "CASH", "POS", "CHEQUE"].map((row) => <option key={row} value={row}>{row.replace(/_/g, " ")}</option>)}
                </select>
              </Field>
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
