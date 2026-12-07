import React, { useState } from "react";
import { HiOutlineChartBar, HiOutlineDownload, HiOutlineRefresh } from "react-icons/hi";
import {
  Page,
  PageHeader,
  Card,
  StatCard,
  Button,
  DataTable,
  Spinner,
  EmptyState,
  RangeSelect,
  TrendChart,
  BarList,
  money,
  titleCase,
  listFrom,
  downloadCsv,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

export default function Revenue() {
  const [range, setRange] = useState("month");
  const dashboard = useFinanceResource(
    () => financeService.getDashboard({ range }),
    [range],
  );
  const report = useFinanceResource(
    () => financeService.getRevenueReport({ range }),
    [range],
  );

  if (dashboard.loading && !dashboard.data) return <Spinner label="Loading revenue" />;
  if (dashboard.error) {
    return (
      <Page>
        <EmptyState icon="⚠️" title="Could not load revenue" message={dashboard.error} />
      </Page>
    );
  }

  const summary = dashboard.data?.summary || {};
  const reportData = report.data || dashboard.data || {};
  const reportDepartments = listFrom(reportData, "byDepartment", "departments", "revenueByDepartment");
  const reportMethods = listFrom(reportData, "byMethod", "byPaymentMethod", "revenueByMethod");
  const departments = reportDepartments.length
    ? reportDepartments
    : dashboard.data?.revenueByDepartment || [];
  const methods = reportMethods.length
    ? reportMethods
    : dashboard.data?.revenueByMethod || [];

  return (
    <Page>
      <PageHeader
        title="Revenue"
        subtitle="Revenue earned by department and payment method, mirrored from posted journals."
        icon={<HiOutlineChartBar className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <RangeSelect value={range} onChange={setRange} />
            <Button variant="secondary" onClick={() => { dashboard.reload(); report.reload(); }}>
              <HiOutlineRefresh className="w-4 h-4" /> Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Revenue earned" value={money(summary.revenue)} tone="emerald" index={0} hint="Net of discounts and refunds" />
        <StatCard label="Cash collected" value={money(summary.cashReceived)} tone="blue" index={1} hint="Money received, not revenue" />
        <StatCard label="Cost of sales" value={money(summary.costOfSales)} tone="amber" index={2} />
        <StatCard label="Gross profit" value={money(summary.grossProfit)} tone="violet" index={3} />
      </div>

      <Card>
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Daily revenue vs expense</h3>
            <p className="text-[11px] text-slate-400">Posted ledger movement for the selected range</p>
          </div>
        </div>
        <TrendChart data={dashboard.data?.series || []} />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3">Revenue by department</h3>
          <BarList items={departments} labelKey="department" valueKey="amount" tone="emerald" />
        </Card>
        <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3">Revenue by payment method</h3>
          <BarList items={methods} labelKey="method" valueKey="amount" tone="blue" />
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-800">Revenue records</h3>
          <Button
            variant="secondary"
            onClick={() =>
              downloadCsv(
                "revenue.csv",
                departments.map((row) => ({
                  department: row.department || row.name || row.code,
                  amount: row.amount,
                })),
              )
            }
          >
            <HiOutlineDownload className="w-4 h-4" /> CSV
          </Button>
        </div>
        {report.loading ? (
          <Spinner label="Loading revenue records" />
        ) : (
          <DataTable
            rows={departments}
            rowKey={(row) => row.department || row.code || row.name}
            empty="No revenue recorded in this range."
            columns={[
              {
                key: "department",
                label: "Department",
                render: (row) => titleCase(row.department || row.name || row.code),
              },
              { key: "amount", label: "Revenue", align: "right", render: (row) => money(row.amount) },
            ]}
          />
        )}
      </Card>
    </Page>
  );
}
