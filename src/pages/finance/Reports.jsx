import React, { useState } from "react";
import { HiOutlineDocumentReport, HiOutlineDownload, HiOutlineRefresh } from "react-icons/hi";
import {
  Page,
  PageHeader,
  Card,
  Button,
  DataTable,
  Spinner,
  EmptyState,
  TabsBar,
  money,
  titleCase,
  listFrom,
  downloadCsv,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const TABS = [
  { id: "profit-loss", label: "Profit & Loss" },
  { id: "balance-sheet", label: "Balance Sheet" },
  { id: "cash-flow", label: "Cash Flow" },
  { id: "revenue", label: "Revenue" },
  { id: "expenses", label: "Expenses" },
  { id: "receivables", label: "Receivables" },
  { id: "payables", label: "Payables" },
  { id: "tax", label: "Tax" },
  { id: "payroll", label: "Payroll" },
  { id: "departments", label: "Departments" },
];

const FETCHERS = {
  "profit-loss": () => financeService.getProfitLoss(),
  "balance-sheet": () => financeService.getBalanceSheet(),
  "cash-flow": () => financeService.getCashFlow(),
  revenue: () => financeService.getRevenueReport(),
  expenses: () => financeService.getExpenseReport(),
  receivables: () => financeService.getReceivablesReport(),
  payables: () => financeService.getPayablesReport(),
  tax: () => financeService.getTaxReport(),
  payroll: () => financeService.getPayrollReport(),
  departments: () => financeService.getDepartmentalProfitability(),
};

const LABEL_KEYS = ["name", "label", "account", "accountName", "category", "department", "supplier", "customer", "method", "code", "period"];
const VALUE_KEYS = ["amount", "total", "balance", "net", "value", "debit", "credit"];

const labelOf = (row) => {
  for (const key of LABEL_KEYS) if (row?.[key]) return row[key];
  return "—";
};
const valueOf = (row) => {
  for (const key of VALUE_KEYS) if (typeof row?.[key] === "number") return row[key];
  return 0;
};

const humanize = (value) =>
  titleCase(String(value || "").replace(/([a-z0-9])([A-Z])/g, "$1 $2"));

const isNumber = (value) => typeof value === "number";
const isPlainObject = (value) =>
  value && typeof value === "object" && !Array.isArray(value);

const MetricGrid = ({ entries }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
    {entries.map(([key, value]) => (
      <div key={key} className="bg-white border border-slate-200 rounded-xl p-3">
        <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{humanize(key)}</p>
        <p className={`text-lg font-bold mt-1 ${value < 0 ? "text-rose-600" : "text-slate-800"}`}>{money(value)}</p>
      </div>
    ))}
  </div>
);

const LineTable = ({ name, rows }) => (
  <div>
    <div className="flex items-center justify-between mb-2">
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">{humanize(name)}</h4>
      <Button
        variant="secondary"
        className="px-2 py-1 text-[11px]"
        onClick={() => downloadCsv(`${name}.csv`, rows.map((row) => ({ label: labelOf(row), amount: valueOf(row) })))}
      >
        <HiOutlineDownload className="w-3.5 h-3.5" /> CSV
      </Button>
    </div>
    <DataTable
      rows={rows}
      rowKey={(row, index) => `${name}-${row._id || index}`}
      columns={[
        { key: "label", label: "Description", render: (row) => titleCase(labelOf(row)) },
        { key: "value", label: "Amount", align: "right", render: (row) => money(valueOf(row)) },
      ]}
    />
  </div>
);

function Section({ name, value }) {
  if (Array.isArray(value)) {
    if (!value.length) return null;
    return (
      <Card>
        <LineTable name={name} rows={value} />
      </Card>
    );
  }
  if (!isPlainObject(value)) return null;

  const numbers = Object.entries(value).filter(([, row]) => isNumber(row));
  const arrays = Object.entries(value).filter(([, row]) => Array.isArray(row) && row.length);
  const nested = Object.entries(value).filter(
    ([, row]) => isPlainObject(row) && Object.values(row).some((item) => isNumber(item) || Array.isArray(item)),
  );

  if (!numbers.length && !arrays.length && !nested.length) return null;

  return (
    <Card>
      <h3 className="text-sm font-bold text-slate-800 mb-3">{humanize(name)}</h3>
      {numbers.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
          {numbers.map(([key, row]) => (
            <div key={key} className="flex items-center justify-between text-sm bg-slate-50 rounded-lg px-3 py-2">
              <span className="text-slate-500">{humanize(key)}</span>
              <span className={`font-semibold ${row < 0 ? "text-rose-600" : "text-slate-800"}`}>{money(row)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-4">
        {arrays.map(([key, rows]) => <LineTable key={key} name={key} rows={rows} />)}
        {nested.map(([key, row]) => <Section key={key} name={key} value={row} />)}
      </div>
    </Card>
  );
}

function Statement({ data }) {
  if (!data || typeof data !== "object") return null;
  const numbers = Object.entries(data).filter(([, value]) => isNumber(value));
  const sections = Object.entries(data).filter(
    ([key, value]) => key !== "period" && (Array.isArray(value) || isPlainObject(value)),
  );
  const rendered = sections.filter(([key, value]) => {
    if (Array.isArray(value)) return value.length > 0;
    return Object.values(value).some((item) => isNumber(item) || Array.isArray(item));
  });

  return (
    <div className="space-y-4">
      {numbers.length > 0 && <MetricGrid entries={numbers} />}
      {rendered.map(([key, value]) => <Section key={key} name={key} value={value} />)}
      {!numbers.length && !rendered.length && (
        <EmptyState icon="📄" title="Nothing to show" message="This report returned no lines for the period." />
      )}
    </div>
  );
}

export default function Reports() {
  const [tab, setTab] = useState("profit-loss");
  const report = useFinanceResource(() => FETCHERS[tab](), [tab]);
  const data = report.data || {};
  const lineArrays = Object.entries(data).flatMap(([key, value]) =>
    Array.isArray(value) ? [[key, value]] : isPlainObject(value) ? Object.entries(value).filter(([, row]) => Array.isArray(row) && row.length) : [],
  );

  return (
    <Page>
      <PageHeader
        title="Financial Reports"
        subtitle="Statements built from posted journals, with drill-down into each line."
        icon={<HiOutlineDocumentReport className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={report.reload}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button
              variant="secondary"
              onClick={() => {
                const rows = lineArrays.flatMap(([key, list]) =>
                  list.map((row) => ({ section: humanize(key), description: labelOf(row), amount: valueOf(row) })),
                );
                downloadCsv(`${tab}.csv`, rows);
              }}
            >
              <HiOutlineDownload className="w-4 h-4" /> Export
            </Button>
          </div>
        }
      />

      <TabsBar tabs={TABS} active={tab} onChange={setTab} />

      {report.loading ? (
        <Spinner label="Building report" />
      ) : report.error ? (
        <EmptyState icon="⚠️" title="Could not build report" message={report.error} />
      ) : (
        <Statement data={data} />
      )}
    </Page>
  );
}
