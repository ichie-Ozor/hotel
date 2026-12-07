import React, { useState } from "react";
import { HiOutlineSupport, HiOutlineLockClosed, HiOutlineLockOpen } from "react-icons/hi";
import toast from "react-hot-toast";
import {
  Page,
  PageHeader,
  Card,
  Button,
  DataTable,
  Spinner,
  EmptyState,
  FinanceStatus,
  money,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

export default function Periods() {
  const [year, setYear] = useState(new Date().getFullYear());
  const { data, loading, error, reload } = useFinanceResource(
    () => financeService.getPeriods({ year, limit: 24 }),
    [year],
    { periods: [] },
  );

  const close = async (period) => {
    const notes = window.prompt(`Close ${period.name}? Add a note (optional):`);
    if (notes === null) return;
    try {
      await financeService.closePeriod(period._id, { notes });
      toast.success(`${period.name} closed`);
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not close period");
    }
  };

  const reopen = async (period) => {
    const reason = window.prompt(`Reason for reopening ${period.name}:`);
    if (!reason) return;
    try {
      await financeService.reopenPeriod(period._id, { reason });
      toast.success(`${period.name} reopened`);
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not reopen period");
    }
  };

  const closeYear = async () => {
    if (!window.confirm(`Post the ${year} year-end closing entries into current-year earnings?`)) return;
    try {
      const result = await financeService.closeYear({ year });
      toast.success(
        result?.alreadyClosed
          ? `Year ${year} was already closed`
          : `Year ${year} closed. Profit ${money(result?.profit)}`,
      );
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not close financial year");
    }
  };

  const periods = data?.periods || [];

  return (
    <Page>
      <PageHeader
        title="Accounting Periods"
        subtitle="Posting is blocked in closed periods. Reopening requires a documented reason."
        icon={<HiOutlineSupport className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              {[0, 1, 2, 3].map((offset) => {
                const value = new Date().getFullYear() - offset;
                return <option key={value} value={value}>{value}</option>;
              })}
            </select>
            <Button variant="secondary" onClick={closeYear}>Year-end close</Button>
          </div>
        }
      />

      <Card>
        {loading ? (
          <Spinner label="Loading periods" />
        ) : error ? (
          <EmptyState icon="⚠️" title="Could not load periods" message={error} />
        ) : (
          <DataTable
            rows={periods}
            rowKey={(row) => row._id}
            empty="No accounting periods for this year yet."
            columns={[
              { key: "name", label: "Period" },
              { key: "periodKey", label: "Key", render: (row) => <span className="font-mono text-xs">{row.periodKey}</span> },
              { key: "startDate", label: "Start", render: (row) => new Date(row.startDate).toLocaleDateString() },
              { key: "endDate", label: "End", render: (row) => new Date(row.endDate).toLocaleDateString() },
              { key: "revenue", label: "Revenue", align: "right", render: (row) => money(row.summary?.revenue) },
              { key: "profit", label: "Profit", align: "right", render: (row) => <span className={row.summary?.profit >= 0 ? "text-emerald-600 font-semibold" : "text-rose-600 font-semibold"}>{money(row.summary?.profit)}</span> },
              { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <Button
                    variant={row.status === "OPEN" ? "secondary" : "ghost"}
                    className="px-2 py-1 text-[11px]"
                    onClick={() => (row.status === "OPEN" ? close(row) : reopen(row))}
                  >
                    {row.status === "OPEN" ? (
                      <><HiOutlineLockClosed className="w-3 h-3" /> Close</>
                    ) : (
                      <><HiOutlineLockOpen className="w-3 h-3" /> Reopen</>
                    )}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Card>
    </Page>
  );
}
