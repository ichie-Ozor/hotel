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
  dateTime,
  today,
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const TABS = [
  { id: "shifts", label: "Shifts" },
  { id: "movements", label: "Cash movements" },
  { id: "accounts", label: "Cash accounts" },
  { id: "petty", label: "Petty cash" },
];

export default function Cashier() {
  const [tab, setTab] = useState("shifts");
  const [modal, setModal] = useState(null);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const shifts = useFinanceResource(() => financeService.getShifts({ limit: 60 }), [], { shifts: [] });
  const movements = useFinanceResource(() => financeService.getCashMovements({ limit: 100 }), [], { movements: [] });
  const accounts = useFinanceResource(() => financeService.getCashAccounts(), [], []);
  const petty = useFinanceResource(() => financeService.getPettyCash(), [], []);
  const categories = useFinanceResource(() => financeService.getExpenseCategories(), [], []);

  const shiftRows = listFrom(shifts.data, "shifts", "records");
  const movementRows = listFrom(movements.data, "movements", "records");
  const accountRows = listFrom(accounts.data, "accounts", "records");
  const pettyRows = listFrom(petty.data, "accounts", "pettyCash", "records");
  const categoryRows = listFrom(categories.data, "categories", "records");
  const cashAccounts = accountRows.filter((row) => row.type !== "PETTY_CASH");
  const pettyAccounts = accountRows.filter((row) => row.type === "PETTY_CASH");

  const reloadAll = () => {
    shifts.reload();
    movements.reload();
    accounts.reload();
    petty.reload();
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "open") {
        await financeService.openShift({
          cashAccountId: form.cashAccountId,
          openingCash: Number(form.openingCash || 0),
          outlet: form.outlet,
          cashierName: form.cashierName,
          notes: form.notes,
        });
        toast.success("Shift opened");
      } else if (modal === "close") {
        await financeService.closeCurrentShift({
          actualCash: Number(form.actualCash || 0),
          discrepancyReason: form.discrepancyReason,
          notes: form.notes,
        });
        toast.success("Shift submitted for approval");
      } else if (modal === "approve") {
        await financeService.approveShift(target._id, { approve: true });
        toast.success("Shift approved");
      } else if (modal === "movement") {
        await financeService.createCashMovement({
          cashAccountId: form.cashAccountId,
          direction: form.direction,
          amount: Number(form.amount),
          type: form.type,
          description: form.description,
          reference: form.reference,
        });
        toast.success("Cash movement recorded");
      } else if (modal === "fundPetty") {
        await financeService.fundPettyCash({
          cashAccountId: form.cashAccountId,
          sourceCashAccountId: form.sourceCashAccountId,
          amount: Number(form.amount),
          reference: form.reference,
        });
        toast.success("Petty cash funded");
      } else if (modal === "spendPetty") {
        await financeService.spendPettyCash({
          cashAccountId: form.cashAccountId,
          categoryId: form.categoryId,
          amount: Number(form.amount),
          description: form.description,
          receiptReference: form.receiptReference,
        });
        toast.success("Petty cash expense recorded");
      }
      setModal(null);
      setTarget(null);
      setForm({});
      reloadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  const open = (name, values = {}) => {
    setForm(values);
    setModal(name);
  };

  return (
    <Page>
      <PageHeader
        title="Cashier & Cash"
        subtitle="Drawers, shifts, petty cash and cash-on-hand control."
        icon={<HiOutlineCreditCard className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={reloadAll}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button onClick={() => open("open", { outlet: "FRONT_DESK", openingCash: 0 })}><HiOutlinePlus className="w-4 h-4" /> Open shift</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Cash on hand</p><p className="text-xl font-bold text-slate-800 mt-1">{money(cashAccounts.reduce((sum, row) => sum + Number(row.currentBalance || 0), 0))}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Open shifts</p><p className="text-xl font-bold text-emerald-600 mt-1">{shiftRows.filter((row) => row.status === "OPEN").length}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Petty cash balance</p><p className="text-xl font-bold text-amber-600 mt-1">{money(pettyAccounts.reduce((sum, row) => sum + Number(row.currentBalance || 0), 0))}</p></Card>
      </div>

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "shifts" && (
        <Card>
          {shifts.loading ? <Spinner label="Loading shifts" /> : (
            <DataTable
              rows={shiftRows}
              rowKey={(row) => row._id}
              empty="No cashier shifts yet."
              columns={[
                { key: "shiftNumber", label: "Shift", render: (row) => <span className="font-mono text-xs font-semibold">{row.shiftNumber}</span> },
                { key: "cashierName", label: "Cashier", render: (row) => row.cashierName || row.cashierId?.name || "—" },
                { key: "openedAt", label: "Opened", render: (row) => dateTime(row.openedAt) },
                { key: "expectedCash", label: "Expected", align: "right", render: (row) => money(row.expectedCash) },
                { key: "actualCash", label: "Actual", align: "right", render: (row) => money(row.actualCash) },
                { key: "variance", label: "Variance", align: "right", render: (row) => <span className={Number(row.variance) < 0 ? "text-rose-600 font-semibold" : "text-slate-700"}>{money(row.variance)}</span> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <div className="flex justify-end gap-1">
                      {row.status === "OPEN" && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); open("close", { actualCash: row.expectedCash || 0 }); }}>Close</Button>
                      )}
                      {row.status === "PENDING_APPROVAL" && (
                        <Button className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); open("approve", {}); }}>Approve</Button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </Card>
      )}

      {tab === "movements" && (
        <Card>
          <div className="flex justify-end mb-2">
            <Button onClick={() => open("movement", { direction: "IN", type: "OTHER", amount: "" })}><HiOutlinePlus className="w-4 h-4" /> Cash movement</Button>
          </div>
          {movements.loading ? <Spinner label="Loading cash movements" /> : (
            <DataTable
              rows={movementRows}
              rowKey={(row) => row._id}
              empty="No cash movements recorded."
              columns={[
                { key: "createdAt", label: "Date", render: (row) => dateTime(row.createdAt || row.date || row.movementDate) },
                { key: "cashAccountId", label: "Account", render: (row) => row.cashAccount?.name || accountRows.find((item) => item._id === row.cashAccountId)?.name || "—" },
                { key: "type", label: "Type", render: (row) => String(row.type || "").replace(/_/g, " ") },
                { key: "description", label: "Description", render: (row) => row.description || "—" },
                { key: "direction", label: "Dir", render: (row) => row.direction },
                { key: "amount", label: "Amount", align: "right", render: (row) => <span className={row.direction === "OUT" ? "text-rose-600 font-semibold" : "text-emerald-700 font-semibold"}>{money(row.amount)}</span> },
              ]}
            />
          )}
        </Card>
      )}

      {tab === "accounts" && (
        <Card>
          {accounts.loading ? <Spinner label="Loading cash accounts" /> : (
            <DataTable
              rows={accountRows}
              rowKey={(row) => row._id}
              empty="No cash accounts configured."
              columns={[
                { key: "code", label: "Code", render: (row) => <span className="font-mono text-xs">{row.code}</span> },
                { key: "name", label: "Account" },
                { key: "type", label: "Type", render: (row) => String(row.type || "").replace(/_/g, " ") },
                { key: "openingBalance", label: "Opening", align: "right", render: (row) => money(row.openingBalance) },
                { key: "currentBalance", label: "Balance", align: "right", render: (row) => <span className="font-semibold">{money(row.currentBalance)}</span> },
                { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status || "ACTIVE"} /> },
              ]}
            />
          )}
        </Card>
      )}

      {tab === "petty" && (
        <Card>
          <div className="flex justify-end gap-2 mb-2">
            <Button variant="secondary" onClick={() => open("fundPetty", { cashAccountId: pettyAccounts[0]?._id, amount: "" })}>Fund</Button>
            <Button onClick={() => open("spendPetty", { cashAccountId: pettyAccounts[0]?._id, amount: "" })}><HiOutlinePlus className="w-4 h-4" /> Spend</Button>
          </div>
          {petty.loading ? <Spinner label="Loading petty cash" /> : (
            <DataTable
              rows={listFrom(petty.data, "accounts", "pettyCash", "records", "transactions")}
              rowKey={(row) => row._id || row.reference}
              empty="No petty cash activity."
              columns={[
                { key: "name", label: "Account", render: (row) => row.name || row.cashAccount?.name || "Petty cash" },
                { key: "reference", label: "Reference", render: (row) => row.reference || row.referenceNumber || "—" },
                { key: "description", label: "Description", render: (row) => row.description || "—" },
                { key: "amount", label: "Amount", align: "right", render: (row) => money(row.amount ?? row.currentBalance) },
                { key: "date", label: "Date", render: (row) => dateTime(row.date || row.createdAt) },
              ]}
            />
          )}
        </Card>
      )}

      <Modal open={Boolean(modal)} onClose={() => { setModal(null); setTarget(null); }} title={
        modal === "open" ? "Open cashier shift" :
        modal === "close" ? "Close shift" :
        modal === "approve" ? "Approve shift" :
        modal === "movement" ? "Record cash movement" :
        modal === "fundPetty" ? "Fund petty cash" :
        "Record petty cash expense"
      }>
        <form onSubmit={submit} className="space-y-3">
          {modal === "open" && (
            <>
              <Field label="Cash account" required>
                <select required className={inputClass} value={form.cashAccountId || ""} onChange={(event) => setForm({ ...form, cashAccountId: event.target.value })}>
                  <option value="">Select account…</option>
                  {cashAccounts.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </Field>
              <Field label="Opening cash"><input type="number" min="0" step="0.01" className={inputClass} value={form.openingCash || 0} onChange={(event) => setForm({ ...form, openingCash: event.target.value })} /></Field>
              <Field label="Outlet"><input className={inputClass} value={form.outlet || ""} onChange={(event) => setForm({ ...form, outlet: event.target.value })} /></Field>
              <Field label="Cashier name"><input className={inputClass} value={form.cashierName || ""} onChange={(event) => setForm({ ...form, cashierName: event.target.value })} /></Field>
            </>
          )}

          {modal === "close" && (
            <>
              <p className="text-xs text-slate-500">Expected cash: {money(target?.expectedCash)}</p>
              <Field label="Actual cash counted" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.actualCash || 0} onChange={(event) => setForm({ ...form, actualCash: event.target.value })} /></Field>
              <Field label="Discrepancy reason" hint="Required when the drawer does not balance"><input className={inputClass} value={form.discrepancyReason || ""} onChange={(event) => setForm({ ...form, discrepancyReason: event.target.value })} /></Field>
              <Field label="Notes"><input className={inputClass} value={form.notes || ""} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
            </>
          )}

          {modal === "approve" && <p className="text-sm text-slate-600">Approve shift {target?.shiftNumber} with variance {money(target?.variance)}?</p>}

          {modal === "movement" && (
            <>
              <Field label="Cash account" required>
                <select required className={inputClass} value={form.cashAccountId || ""} onChange={(event) => setForm({ ...form, cashAccountId: event.target.value })}>
                  <option value="">Select account…</option>
                  {cashAccounts.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Direction">
                  <select className={inputClass} value={form.direction} onChange={(event) => setForm({ ...form, direction: event.target.value })}>
                    <option value="IN">Cash in</option>
                    <option value="OUT">Cash out</option>
                  </select>
                </Field>
                <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
              </div>
              <Field label="Description" required><input required className={inputClass} value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
              <Field label="Reference"><input className={inputClass} value={form.reference || ""} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>
            </>
          )}

          {(modal === "fundPetty" || modal === "spendPetty") && (
            <>
              <Field label="Petty cash account" required>
                <select required className={inputClass} value={form.cashAccountId || ""} onChange={(event) => setForm({ ...form, cashAccountId: event.target.value })}>
                  <option value="">Select account…</option>
                  {pettyAccounts.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </Field>
              {modal === "fundPetty" ? (
                <Field label="Source cash account" required>
                  <select required className={inputClass} value={form.sourceCashAccountId || ""} onChange={(event) => setForm({ ...form, sourceCashAccountId: event.target.value })}>
                    <option value="">Select source…</option>
                    {cashAccounts.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                  </select>
                </Field>
              ) : (
                <Field label="Expense category" required>
                  <select required className={inputClass} value={form.categoryId || ""} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
                    <option value="">Select category…</option>
                    {categoryRows.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Amount" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.amount || ""} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></Field>
              {modal === "spendPetty" && (
                <>
                  <Field label="Description" required><input required className={inputClass} value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
                  <Field label="Receipt reference" required><input required className={inputClass} value={form.receiptReference || ""} onChange={(event) => setForm({ ...form, receiptReference: event.target.value })} /></Field>
                </>
              )}
              {modal === "fundPetty" && <Field label="Reference"><input className={inputClass} value={form.reference || ""} onChange={(event) => setForm({ ...form, reference: event.target.value })} /></Field>}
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
