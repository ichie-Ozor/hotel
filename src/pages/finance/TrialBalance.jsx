import React, { useState } from "react";
import { HiOutlineScale, HiOutlineDownload } from "react-icons/hi";
import {
  Page,
  PageHeader,
  Card,
  Spinner,
  EmptyState,
  DataTable,
  Button,
  Field,
  inputClass,
  money,
  downloadCsv,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

export default function TrialBalance() {
  const [filters, setFilters] = useState({ startDate: "", endDate: "" });
  const { data, loading, error, reload } = useFinanceResource(
    () =>
      financeService.getTrialBalance({
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      }),
    [filters.startDate, filters.endDate],
  );

  return (
    <Page>
      <PageHeader
        title="Trial Balance"
        subtitle="Debits and credits for every account as at the selected date."
        icon={<HiOutlineScale className="w-5 h-5" />}
        actions={
          <Button
            variant="secondary"
            disabled={!data?.rows?.length}
            onClick={() =>
              downloadCsv(
                "trial-balance.csv",
                (data?.rows || []).map((row) => ({
                  Code: row.code,
                  Account: row.name,
                  Type: row.type,
                  Debit: row.debit,
                  Credit: row.credit,
                  Balance: row.balance,
                })),
              )
            }
          >
            <HiOutlineDownload className="w-4 h-4" /> Export
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-3">
          <Field label="From">
            <input type="date" value={filters.startDate} onChange={(event) => setFilters({ ...filters, startDate: event.target.value })} className={inputClass} />
          </Field>
          <Field label="To">
            <input type="date" value={filters.endDate} onChange={(event) => setFilters({ ...filters, endDate: event.target.value })} className={inputClass} />
          </Field>
          <Button variant="secondary" onClick={reload}>Apply</Button>
          {data && (
            <span className={`ml-auto px-3 py-1.5 rounded-full text-xs font-semibold ${data.balanced ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
              {data.balanced ? "Balanced" : "Out of balance"}
            </span>
          )}
        </div>

        {loading ? (
          <Spinner label="Preparing trial balance" />
        ) : error ? (
          <EmptyState icon="⚠️" title="Could not prepare trial balance" message={error} />
        ) : (
          <>
            <DataTable
              rows={data?.rows || []}
              rowKey={(row) => row.accountId}
              empty="No posted balances in this range."
              columns={[
                { key: "code", label: "Code", render: (row) => <span className="font-mono text-xs">{row.code}</span> },
                { key: "name", label: "Account" },
                { key: "type", label: "Type", render: (row) => row.type.replace(/_/g, " ") },
                { key: "debit", label: "Debit", align: "right", render: (row) => money(row.debit) },
                { key: "credit", label: "Credit", align: "right", render: (row) => money(row.credit) },
                { key: "balance", label: "Balance", align: "right", render: (row) => <span className="font-semibold">{money(row.balance)}</span> },
              ]}
            />
            <div className="flex flex-wrap justify-end gap-6 border-t border-slate-200 mt-2 pt-3 text-sm">
              <p>Total debits <span className="font-bold">{money(data?.totals?.debit)}</span></p>
              <p>Total credits <span className="font-bold">{money(data?.totals?.credit)}</span></p>
              <p className={data?.balanced ? "text-emerald-600" : "text-rose-600"}>
                Difference <span className="font-bold">{money((data?.totals?.debit || 0) - (data?.totals?.credit || 0))}</span>
              </p>
            </div>
          </>
        )}
      </Card>
    </Page>
  );
}
