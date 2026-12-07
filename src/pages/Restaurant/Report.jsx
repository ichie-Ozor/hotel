import React, { useEffect, useState } from "react";
import { reportService } from "../../services/restaurantService";
import { RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

const TABS = [
  { key: "sales", label: "Sales" },
  { key: "items", label: "Item performance" },
  { key: "waiters", label: "Waiters" },
  { key: "tables", label: "Tables" },
  { key: "payments", label: "Payments" },
  { key: "cancellations", label: "Cancellations" },
];

const money = (value) => `₦${Number(value || 0).toLocaleString()}`;

const todayInput = () => new Date().toISOString().slice(0, 10);

export default function Reports() {
  const [activeTab, setActiveTab] = useState("sales");
  const [startDate, setStartDate] = useState(todayInput());
  const [endDate, setEndDate] = useState(todayInput());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params = { startDate, endDate };
      const loaders = {
        sales: () => reportService.getSalesReport(params),
        items: () => reportService.getItemsReport(params),
        waiters: () => reportService.getWaitersReport(params),
        tables: () => reportService.getTablesReport(params),
        payments: () => reportService.getPaymentsReport(params),
        cancellations: () => reportService.getCancellationsReport(params),
      };
      setData(await loaders[activeTab]());
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load the report");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [activeTab]);

  const renderSales = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ["Gross sales", money(data.summary.grossSales)],
          ["Net sales", money(data.summary.netSales)],
          ["Tax", money(data.summary.totalTax)],
          ["Service charge", money(data.summary.totalServiceCharge)],
          ["Discounts", money(data.summary.totalDiscount)],
          ["Orders", data.summary.totalOrders],
        ].map(([label, value]) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200 p-4"
          >
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-lg font-bold text-slate-800 mt-1">{value}</p>
          </div>
        ))}
      </div>

      <SimpleTable
        headers={["Date", "Orders", "Sales"]}
        rows={data.byDay.map((row) => [row.date, row.orders, money(row.sales)])}
      />
      <SimpleTable
        headers={["Order type", "Orders", "Sales"]}
        rows={data.byOrderType.map((row) => [
          row.orderType,
          row.orders,
          money(row.sales),
        ])}
      />
    </div>
  );

  const renderItems = () => (
    <SimpleTable
      headers={["Item", "Quantity sold", "Revenue"]}
      rows={data.items.map((row) => [
        row.name,
        row.quantitySold,
        money(row.revenue),
      ])}
    />
  );

  const renderWaiters = () => (
    <SimpleTable
      headers={["Waiter", "Orders", "Cancelled", "Sales"]}
      rows={data.waiters.map((row) => [
        row.name,
        row.orders,
        row.cancelledOrders,
        money(row.sales),
      ])}
    />
  );

  const renderTables = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {Object.entries(data.statusCounts).map(([status, count]) => (
          <span
            key={status}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm"
          >
            {status.replaceAll("_", " ")}: <strong>{count}</strong>
          </span>
        ))}
      </div>
      <SimpleTable
        headers={["Table", "Section", "Orders", "Sales"]}
        rows={data.tables.map((row) => [
          row.tableNumber,
          row.section || "—",
          row.orders,
          money(row.sales),
        ])}
      />
    </div>
  );

  const renderPayments = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 max-w-md">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Collected</p>
          <p className="text-lg font-bold text-slate-800 mt-1">
            {money(data.totalCollected)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Refunded</p>
          <p className="text-lg font-bold text-rose-600 mt-1">
            {money(data.refunds.amount)}
          </p>
        </div>
      </div>
      <SimpleTable
        headers={["Method", "Payments", "Amount"]}
        rows={data.byMethod.map((row) => [
          row.paymentMethod.replaceAll("_", " "),
          row.count,
          money(row.amount),
        ])}
      />
    </div>
  );

  const renderCancellations = () => (
    <div className="space-y-5">
      <SimpleTable
        headers={["Order", "Type", "Amount", "Cancelled at", "Reason"]}
        rows={data.cancelledOrders.map((row) => [
          row.orderNumber,
          row.orderType,
          money(row.amount),
          row.cancelledAt ? new Date(row.cancelledAt).toLocaleString() : "—",
          row.reason || "—",
        ])}
      />
      <SimpleTable
        headers={["Item", "Quantity", "Value", "Reason"]}
        rows={data.cancelledItems.map((row) => [
          row.name,
          row.quantity,
          money(row.value),
          row.reason || "—",
        ])}
      />
    </div>
  );

  const renderBody = () => {
    if (loading) return <div className="p-8 text-slate-500">Loading report...</div>;
    if (!data) return <div className="p-8 text-slate-500">No report data.</div>;

    switch (activeTab) {
      case "sales":
        return renderSales();
      case "items":
        return renderItems();
      case "waiters":
        return renderWaiters();
      case "tables":
        return renderTables();
      case "payments":
        return renderPayments();
      case "cancellations":
        return renderCancellations();
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-slate-800">Reports & Analytics</h2>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          />
          <button
            onClick={load}
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white px-3 py-2 rounded-lg text-sm font-medium"
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-2 rounded-lg text-sm font-medium ${
              activeTab === tab.key
                ? "bg-sky-600 text-white"
                : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {renderBody()}
    </div>
  );
}

function SimpleTable({ headers, rows }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-6 py-3">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={headers.length}
                className="px-6 py-8 text-center text-slate-500"
              >
                No data for this period.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={index} className="hover:bg-slate-50">
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-6 py-3">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
