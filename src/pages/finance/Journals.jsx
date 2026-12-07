import React, { useMemo, useState } from "react";
import { HiOutlineClipboardList, HiOutlinePlus, HiOutlineSearch } from "react-icons/hi";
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
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const blankLine = () => ({ accountId: "", debit: "", credit: "", description: "" });

export default function Journals() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    reference: "",
    description: "",
    transactionDate: new Date().toISOString().slice(0, 10),
    lines: [blankLine(), blankLine()],
  });

  const journals = useFinanceResource(
    () =>
      financeService.getJournals({
        status: status || undefined,
        search: search || undefined,
        limit: 100,
      }),
    [status, search],
    { journals: [], total: 0 },
  );
  const accounts = useFinanceResource(
    () => financeService.getAccounts({ activeOnly: true }),
    [],
    [],
  );

  const accountList = Array.isArray(accounts.data) ? accounts.data : [];
  const lines = form.lines;
  const totals = useMemo(
    () => ({
      debit: lines.reduce((sum, line) => sum + Number(line.debit || 0), 0),
      credit: lines.reduce((sum, line) => sum + Number(line.credit || 0), 0),
    }),
    [lines],
  );
  const balanced = Math.abs(totals.debit - totals.credit) < 0.01 && totals.debit > 0;

  const updateLine = (index, key, value) => {
    setForm((current) => ({
      ...current,
      lines: current.lines.map((line, rowIndex) =>
        rowIndex === index ? { ...line, [key]: value } : line,
      ),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!balanced) {
      toast.error("Debits and credits must balance");
      return;
    }
    setSaving(true);
    try {
      await financeService.createJournal({
        ...form,
        lines: form.lines
          .filter((line) => line.accountId)
          .map((line) => ({
            accountId: line.accountId,
            debit: Number(line.debit) || 0,
            credit: Number(line.credit) || 0,
            description: line.description,
          })),
      });
      toast.success("Journal created as a draft");
      setModal(false);
      setForm({
        reference: "",
        description: "",
        transactionDate: new Date().toISOString().slice(0, 10),
        lines: [blankLine(), blankLine()],
      });
      journals.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create journal");
    } finally {
      setSaving(false);
    }
  };

  const post = async (journal) => {
    try {
      await financeService.postJournal(journal._id);
      toast.success(`${journal.journalNumber} posted`);
      journals.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not post journal");
    }
  };

  const reverse = async (journal) => {
    const reason = window.prompt(`Reason for reversing ${journal.journalNumber}:`);
    if (!reason) return;
    try {
      await financeService.reverseJournal(journal._id, { reason });
      toast.success("Reversal posted");
      journals.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not reverse journal");
    }
  };

  const rows = journals.data?.journals || [];

  return (
    <Page>
      <PageHeader
        title="Journal Entries"
        subtitle="Every posted journal is balanced and immutable; corrections use reversals."
        icon={<HiOutlineClipboardList className="w-5 h-5" />}
        actions={<Button onClick={() => setModal(true)}><HiOutlinePlus className="w-4 h-4" /> Manual journal</Button>}
      />

      <Card>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="relative flex-1 min-w-[220px]">
            <HiOutlineSearch className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search journal number, reference or description"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass + " max-w-[180px]"}>
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="POSTED">Posted</option>
            <option value="REVERSED">Reversed</option>
          </select>
          <Button variant="secondary" onClick={journals.reload}>Refresh</Button>
        </div>

        {journals.loading ? (
          <Spinner label="Loading journals" />
        ) : journals.error ? (
          <EmptyState icon="⚠️" title="Could not load journals" message={journals.error} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(row) => row._id}
            empty="No journals recorded yet."
            columns={[
              { key: "journalNumber", label: "Journal", render: (row) => <button type="button" onClick={() => setDetail(row)} className="font-mono text-xs font-semibold text-emerald-700 hover:underline">{row.journalNumber}</button> },
              { key: "transactionDate", label: "Date", render: (row) => new Date(row.transactionDate).toLocaleDateString() },
              { key: "reference", label: "Reference" },
              { key: "description", label: "Description", render: (row) => <span className="text-xs line-clamp-2 max-w-[260px]">{row.description}</span> },
              { key: "sourceModule", label: "Source", render: (row) => <span className="text-[11px] uppercase text-slate-500">{row.sourceModule}</span> },
              { key: "totalDebit", label: "Amount", align: "right", render: (row) => <span className="font-semibold">{money(row.totalDebit)}</span> },
              { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="flex justify-end gap-1">
                    {row.status === "DRAFT" && (
                      <Button className="px-2 py-1 text-[11px]" onClick={() => post(row)}>Post</Button>
                    )}
                    {row.status === "POSTED" && (
                      <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => reverse(row)}>Reverse</Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title="Manual journal" subtitle="A reference and a documented reason are required for every manual entry." width="max-w-4xl">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Reference" required>
              <input required value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} className={inputClass} placeholder="e.g. ADJ-0042" />
            </Field>
            <Field label="Transaction date" required>
              <input type="date" required value={form.transactionDate} onChange={(event) => setForm({ ...form, transactionDate: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Description" required>
              <input required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={inputClass} placeholder="Reason for this entry" />
            </Field>
          </div>

          <div className="space-y-2">
            {form.lines.map((line, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2">
                <div className="col-span-5">
                  <select value={line.accountId} onChange={(event) => updateLine(index, "accountId", event.target.value)} className={inputClass}>
                    <option value="">Select account…</option>
                    {accountList.map((account) => (
                      <option key={account._id} value={account._id}>{account.code} · {account.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <input type="number" min="0" step="0.01" placeholder="Debit" value={line.debit} onChange={(event) => updateLine(index, "debit", event.target.value)} className={inputClass} />
                </div>
                <div className="col-span-3">
                  <input type="number" min="0" step="0.01" placeholder="Credit" value={line.credit} onChange={(event) => updateLine(index, "credit", event.target.value)} className={inputClass} />
                </div>
                <div className="col-span-1 flex justify-end">
                  <button type="button" onClick={() => setForm({ ...form, lines: form.lines.filter((_, rowIndex) => rowIndex !== index) })} className="text-xs text-rose-600">✕</button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setForm({ ...form, lines: [...form.lines, blankLine()] })} className="text-xs font-medium text-emerald-700 hover:underline">
              + Add line
            </button>
          </div>

          <div className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${balanced ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            <span>Debits {money(totals.debit)} · Credits {money(totals.credit)}</span>
            <span className="font-semibold">{balanced ? "Balanced" : "Out of balance"}</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || !balanced}>{saving ? "Saving…" : "Save draft"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.journalNumber} subtitle={detail?.description} width="max-w-3xl">
        {detail && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <p><span className="text-slate-400">Reference:</span> {detail.reference}</p>
              <p><span className="text-slate-400">Date:</span> {new Date(detail.transactionDate).toLocaleDateString()}</p>
              <p><span className="text-slate-400">Source:</span> {detail.sourceModule} / {detail.sourceType}</p>
              <p><span className="text-slate-400">Status:</span> {detail.status}</p>
            </div>
            <DataTable
              rows={detail.lines || []}
              rowKey={(row) => row._id}
              columns={[
                { key: "accountCode", label: "Account", render: (row) => `${row.accountCode} · ${row.accountName}` },
                { key: "debit", label: "Debit", align: "right", render: (row) => money(row.debit) },
                { key: "credit", label: "Credit", align: "right", render: (row) => money(row.credit) },
              ]}
            />
          </div>
        )}
      </Modal>
    </Page>
  );
}
