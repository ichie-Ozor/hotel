import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  HiOutlineArrowDown,
  HiOutlineArrowUp,
  HiOutlineCash,
  HiOutlineChartBar,
  HiOutlineCreditCard,
  HiOutlineCube,
  HiOutlineRefresh,
  HiOutlineScale,
  HiOutlineShoppingCart,
  HiOutlineTrendingUp,
  HiOutlineUserGroup,
} from "react-icons/hi";
import {
  Page,
  PageHeader,
  Card,
  StatCard,
  Spinner,
  Button,
  RangeSelect,
  TrendChart,
  BarList,
  money,
  useFinanceResource,
  EmptyState,
} from "./ui";
import financeService from "../../services/finance/finance";

const KPI = ({ label, value, hint }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-3">
    <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{label}</p>
    <p className="text-lg font-bold text-slate-800 mt-1">{value}</p>
    {hint && <p className="text-[11px] text-slate-400 mt-0.5">{hint}</p>}
  </div>
);

export default function FinanceDashboard() {
  const [range, setRange] = useState("month");
  const { data, loading, error, reload } = useFinanceResource(
    () => financeService.getDashboard({ range }),
    [range],
  );

  if (loading && !data) return <Spinner label="Loading financial position" />;
  if (error) {
    return (
      <Page>
        <EmptyState icon="⚠️" title="Could not load the finance dashboard" message={error} />
      </Page>
    );
  }
  if (!data) return null;

  const summary = data.summary || {};
  const kpis = data.kpis || {};

  return (
    <Page>
      <PageHeader
        title="Financial Overview"
        subtitle="Revenue earned, cash received, receivables and liabilities from posted records."
        icon={<HiOutlineChartBar className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <RangeSelect value={range} onChange={setRange} />
            <Button variant="secondary" onClick={reload}>
              <HiOutlineRefresh className="w-4 h-4" /> Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard
          label="Revenue earned"
          value={money(summary.revenue)}
          icon={<HiOutlineTrendingUp className="w-5 h-5" />}
          tone="emerald"
          hint="Posted revenue, net of discounts"
          index={0}
        />
        <StatCard
          label="Cash & bank received"
          value={money(summary.cashReceived)}
          icon={<HiOutlineCash className="w-5 h-5" />}
          tone="blue"
          hint="Money actually collected in the period"
          index={1}
        />
        <StatCard
          label="Outstanding receivables"
          value={money(summary.receivables)}
          icon={<HiOutlineCreditCard className="w-5 h-5" />}
          tone="amber"
          hint="Guest folios plus corporate credit"
          index={2}
        />
        <StatCard
          label="Supplier payables"
          value={money(summary.supplierPayables)}
          icon={<HiOutlineShoppingCart className="w-5 h-5" />}
          tone="rose"
          hint="Approved supplier invoices still unpaid"
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <HiOutlineCash className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Cash on hand</p>
            <p className="text-base font-bold text-slate-800">{money(summary.cash)}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <HiOutlineCash className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Bank balances</p>
            <p className="text-base font-bold text-slate-800">{money(summary.bank)}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
            <HiOutlineCube className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Inventory value</p>
            <p className="text-base font-bold text-slate-800">{money(summary.inventoryValue)}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <HiOutlineScale className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Tax liabilities</p>
            <p className="text-base font-bold text-slate-800">{money(summary.taxLiabilities)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Revenue vs Expense</h3>
              <p className="text-[11px] text-slate-400">Daily movement from the general ledger</p>
            </div>
            <span className="text-[11px] text-slate-400">
              {data.range?.start?.slice(0, 10)} → {data.range?.end?.slice(0, 10)}
            </span>
          </div>
          <TrendChart data={data.series} />
        </Card>

        <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3">Profitability</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Revenue</span>
              <span className="font-semibold text-slate-800">{money(summary.revenue)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cost of sales</span>
              <span className="font-semibold text-rose-600">-{money(summary.costOfSales)}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-slate-100 pt-2">
              <span className="text-slate-500">Gross profit</span>
              <span className="font-semibold text-slate-800">{money(summary.grossProfit)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Operating expenses</span>
              <span className="font-semibold text-rose-600">-{money(summary.expenses)}</span>
            </div>
            <div className="flex justify-between text-base border-t border-slate-200 pt-3">
              <span className="font-semibold text-slate-700">Net profit</span>
              <span
                className={`font-bold ${
                  summary.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {money(summary.netProfit)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              {summary.netProfit >= 0 ? (
                <HiOutlineArrowUp className="w-4 h-4 text-emerald-500" />
              ) : (
                <HiOutlineArrowDown className="w-4 h-4 text-rose-500" />
              )}
              GST not included; figures follow posted journals only.
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3">Revenue by department</h3>
          <BarList
            items={data.revenueByDepartment || []}
            labelKey="department"
            valueKey="amount"
            tone="emerald"
          />
        </Card>
        <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3">Revenue by payment method</h3>
          <BarList
            items={data.revenueByMethod || []}
            labelKey="method"
            valueKey="amount"
            tone="blue"
          />
        </Card>
        <Card>
          <h3 className="text-sm font-bold text-slate-800 mb-3">Expense by account</h3>
          <BarList
            items={(data.expenseByAccount || []).slice(0, 6)}
            labelKey="name"
            valueKey="amount"
            tone="rose"
          />
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Hotel performance indicators</h3>
            <p className="text-[11px] text-slate-400">
              Operational metrics use rooms and stays; accounting profit is separate.
            </p>
          </div>
          <HiOutlineUserGroup className="w-5 h-5 text-slate-400" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KPI label="ADR" value={money(kpis.adr)} hint="Room revenue / occupied room nights" />
          <KPI label="RevPAR" value={money(kpis.revpar)} hint="Room revenue / available room nights" />
          <KPI label="Occupancy" value={`${kpis.occupancy || 0}%`} hint={`${kpis.occupiedRooms || 0} of ${kpis.rooms || 0} rooms`} />
          <KPI label="GOP margin" value={`${kpis.gopMargin || 0}%`} hint="Gross operating profit / revenue" />
          <KPI label="Payroll ratio" value={`${kpis.payrollCostPercent || 0}%`} hint="Payroll / revenue" />
          <KPI label="Operating expense ratio" value={`${kpis.operatingExpenseRatio || 0}%`} hint="Total cost / revenue" />
          <KPI label="Net margin" value={`${kpis.netProfitMargin || 0}%`} hint="Net profit / revenue" />
          <KPI label="TRevPAR" value={money(kpis.totalRevenuePerAvailableRoom)} hint="Total revenue / available room nights" />
        </div>
      </Card>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-[11px] text-slate-400"
      >
        Cash received is a movement of money, not revenue. Deferred revenue and guest deposits are
        liabilities until the service is delivered.
      </motion.p>
    </Page>
  );
}
