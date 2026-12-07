import React, { useMemo, useState } from "react";
import {
  HiOutlineLibrary,
  HiOutlinePlus,
  HiOutlineSearch,
} from "react-icons/hi";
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

const TYPES = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "COST_OF_SALES", "EXPENSE"];

const blank = {
  code: "",
  name: "",
  type: "EXPENSE",
  category: "",
  description: "",
  openingBalance: 0,
};

export default function Accounts() {
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [ledgerAccount, setLedgerAccount] = useState(null);

  const { data, loading, error, reload } = useFinanceResource(
    () => financeService.getAccounts({ type: type || undefined, search: search || undefined }),
    [type, search],
    [],
  );
  const ledger = useFinanceResource(
    () =>
      ledgerAccount
        ? financeService.getAccountLedger(ledgerAccount._id, {})
        : Promise.resolve(null),
    [ledgerAccount?._id],
    null,
  );

  const accounts = Array.isArray(data) ? data : [];
  const totals = useMemo(
    () =>
      accounts.reduce(
        (acc, account) => {
          acc[account.type] = (acc[account.type] || 0) + Number(account.currentBalance || 0);
          return acc;
        },
        {},
      ),
    [accounts],
  );

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await financeService.createAccount(form);
      toast.success("Account created");
      setModal(false);
      setForm(blank);
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create account");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (account) => {
    try {
      if (account.isActive) {
        await financeService.deactivateAccount(account._id);
        toast.success("Account deactivated");
      } else {
        await financeService.updateAccount(account._id, { isActive: true });
        toast.success("Account reactivated");
      }
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update account");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Chart of Accounts"
        subtitle="The accounting backbone. Every journal line resolves to one of these accounts."
        icon={<HiOutlineLibrary className="w-5 h-5" />}
        actions={
          <Button onClick={() => setModal(true)}>
            <HiOutlinePlus className="w-4 h-4" /> New account
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {TYPES.map((row) => (
          <div key={row} className="bg-white border border-slate-200 rounded-xl p-3">
            <p className="text-[10px] uppercase tracking-wide text-slate-400 font-bold">
              {row.replace(/_/g, " ")}
            </p>
            <p className="text-sm font-bold text-slate-800 mt-1">{money(totals[row])}</p>
          </div>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="relative flex-1 min-w-[220px]">
            <HiOutlineSearch className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search code or account name"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={type} onChange={(event) => setType(event.target.value)} className={inputClass + " max-w-[190px]"}>
            <option value="">All types</option>
            {TYPES.map((row) => (
              <option key={row} value={row}>
                {row.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <Button variant="secondary" onClick={reload}>Refresh</Button>
        </div>

        {loading ? (
          <Spinner label="Loading accounts" />
        ) : error ? (
          <EmptyState icon="⚠️" title="Could not load accounts" message={error} />
        ) : (
          <DataTable
            rows={accounts}
            rowKey={(row) => row._id}
            columns={[
              { key: "code", label: "Code", render: (row) => <span className="font-mono text-xs font-semibold">{row.code}</span> },
              {
                key: "name",
                label: "Account",
                render: (row) => (
                  <button
                    type="button"
                    onClick={() => setLedgerAccount(row)}
                    className="text-left hover:text-emerald-700"
                  >
                    <p className="font-medium text-slate-800">{row.name}</p>
                    <p className="text-[11px] text-slate-400">{row.category || row.type}</p>
                  </button>
                ),
              },
              { key: "type", label: "Type", render: (row) => row.type.replace(/_/g, " ") },
              { key: "normalBalance", label: "Normal", render: (row) => row.normalBalance },
              {
                key: "currentBalance",
                label: "Balance",
                align: "right",
                render: (row) => <span className="font-semibold">{money(row.currentBalance)}</span>,
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <FinanceStatus status={row.isActive ? "ACTIVE" : "CLOSED"} />,
              },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <Button
                    variant={row.isActive ? "ghost" : "secondary"}
                    className="text-[11px] px-2 py-1"
                    onClick={() => toggle(row)}
                  >
                    {row.isActive ? "Deactivate" : "Activate"}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title="New account" subtitle="Create a posting account in the chart of accounts.">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Account code" required>
              <input
                required
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value })}
                className={inputClass}
                placeholder="e.g. 6295"
              />
            </Field>
            <Field label="Account name" required>
              <input
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className={inputClass}
                placeholder="e.g. Event security"
              />
            </Field>
            <Field label="Account type" required>
              <select
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value })}
                className={inputClass}
              >
                {TYPES.map((row) => (
                  <option key={row} value={row}>
                    {row.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Category">
              <input
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                className={inputClass}
                placeholder="e.g. Operations"
              />
            </Field>
            <Field label="Opening balance">
              <input
                type="number"
                step="0.01"
                value={form.openingBalance}
                onChange={(event) => setForm({ ...form, openingBalance: event.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Description">
              <input
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Create account"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(ledgerAccount)}
        onClose={() => setLedgerAccount(null)}
        title={ledgerAccount ? `${ledgerAccount.code} · ${ledgerAccount.name}` : "Account ledger"}
        subtitle="Running balance from posted journal entries."
        width="max-w-5xl"
      >
        {ledger.loading ? (
          <Spinner label="Loading ledger" />
        ) : ledger.error ? (
          <EmptyState icon="⚠️" title="Could not load ledger" message={ledger.error} />
        ) : ledger.data ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-[11px] text-slate-400">Opening</p>
                <p className="font-semibold">{money(ledger.data.openingBalance)}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-[11px] text-slate-400">Debits / Credits</p>
                <p className="font-semibold text-xs">
                  {money(ledger.data.totals?.debit)} / {money(ledger.data.totals?.credit)}
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-[11px] text-slate-400">Closing</p>
                <p className="font-semibold">{money(ledger.data.closingBalance)}</p>
              </div>
            </div>
            <DataTable
              rows={ledger.data.entries || []}
              rowKey={(row) => row._id}
              empty="No posted entries for this account yet."
              columns={[
                { key: "date", label: "Date", render: (row) => new Date(row.date).toLocaleDateString() },
                { key: "journalNumber", label: "Journal" },
                { key: "description", label: "Description", render: (row) => <span className="text-xs">{row.description}</span> },
                { key: "debit", label: "Debit", align: "right", render: (row) => money(row.debit) },
                { key: "credit", label: "Credit", align: "right", render: (row) => money(row.credit) },
                { key: "balance", label: "Balance", align: "right", render: (row) => <span className="font-semibold">{money(row.balance)}</span> },
              ]}
            />
          </div>
        ) : null}
      </Modal>
    </Page>
  );
}
