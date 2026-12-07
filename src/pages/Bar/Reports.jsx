import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { RefreshCw } from "lucide-react";
import { barReportService } from "../../services/barService";
import {
  PageHeader,
  StatusPill,
  money,
  secondaryButton,
  Table,
} from "./utilities/ui";

const TABS = [
  { key: "sales", label: "Sales" },
  { key: "items", label: "Drinks" },
  { key: "bartenders", label: "Bartenders" },
  { key: "categories", label: "Categories" },
  { key: "payments", label: "Payments" },
  { key: "stock", label: "Stock" },
  { key: "wastage", label: "Wastage" },
  { key: "promotions", label: "Promotions" },
  { key: "cancellations", label: "Cancellations" },
];

const today = () => new Date().toISOString().slice(0, 10);

const Cards = ({ rows }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
    {rows.map(([label, value]) => (
      <div key={label} className="bg-white border border-slate-200 rounded-2xl p-4">
        <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-lg font-bold text-slate-900 mt-1">{value}</p>
      </div>
    ))}
  </div>
);

const SimpleTable = ({ headers, rows }) => (
  <Table headers={headers}>
    {rows.length === 0 ? (
      <tr>
        <td colSpan={headers.length} className="px-4 py-8 text-center text-slate-500">
          No data for this period.
        </td>
      </tr>
    ) : (
      rows.map((row, index) => (
        <tr key={index} className="hover:bg-slate-50">
          {row.map((cell, cellIndex) => (
            <td key={cellIndex} className="px-4 py-3">
              {cell}
            </td>
          ))}
        </tr>
      ))
    )}
  </Table>
);

export default function Reports({ defaultTab = "sales" }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await barReportService.get(activeTab, {
          filter: "custom",
          startDate,
          endDate,
        }),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load report");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, startDate, endDate]);

  useEffect(() => {
    load();
  }, [load]);

  const body = () => {
    if (loading) return <div className="p-8 text-slate-500">Loading report...</div>;
    if (!data) return <div className="p-8 text-slate-500">No report data.</div>;

    if (activeTab === "sales") {
      return (
        <div className="space-y-5">
          <Cards
            rows={[
              ["Gross sales", money(data.summary.grossSales)],
              ["Net sales", money(data.summary.netSales)],
              ["Tax", money(data.summary.totalTax)],
              ["Service charge", money(data.summary.totalServiceCharge)],
              ["Discounts", money(data.summary.totalDiscount)],
              ["Orders", data.summary.totalOrders],
            ]}
          />
          <SimpleTable
            headers={["Date", "Orders", "Sales"]}
            rows={data.byDay.map((row) => [row.date, row.orders, money(row.sales)])}
          />
          <SimpleTable
            headers={["Order type", "Orders", "Sales"]}
            rows={data.byOrderType.map((row) => [
              row.orderType.replaceAll("_", " "),
              row.orders,
              money(row.sales),
            ])}
          />
          <SimpleTable
            headers={["Counter", "Orders", "Sales"]}
            rows={data.byCounter.map((row) => [row.counter, row.orders, money(row.sales)])}
          />
        </div>
      );
    }

    if (activeTab === "items") {
      return (
        <div className="space-y-5">
          <SimpleTable
            headers={["Drink", "Quantity sold", "Complimentary", "Revenue"]}
            rows={data.items.map((row) => [
              row.name,
              row.quantitySold,
              row.complimentary || 0,
              money(row.revenue),
            ])}
          />
          <SimpleTable
            headers={["Slow-moving drink", "Quantity sold", "Revenue"]}
            rows={data.slowMoving.map((row) => [
              row.name,
              row.quantitySold,
              money(row.revenue),
            ])}
          />
        </div>
      );
    }

    if (activeTab === "bartenders") {
      return (
        <SimpleTable
          headers={["Bartender", "Orders", "Cancelled", "Sales"]}
          rows={data.bartenders.map((row) => [
            row.name,
            row.orders,
            row.cancelledOrders,
            money(row.sales),
          ])}
        />
      );
    }

    if (activeTab === "categories") {
      return (
        <SimpleTable
          headers={["Category", "Quantity sold", "Revenue"]}
          rows={data.categories.map((row) => [
            row.category,
            row.quantity,
            money(row.revenue),
          ])}
        />
      );
    }

    if (activeTab === "payments") {
      return (
        <div className="space-y-5">
          <Cards
            rows={[
              ["Collected", money(data.totalCollected)],
              ["Payments", data.paymentCount],
              ["Refunded", money(data.refunds.amount)],
              ["Refunds", data.refunds.count],
            ]}
          />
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
    }

    if (activeTab === "stock") {
      return (
        <div className="space-y-5">
          <Cards
            rows={[
              ["Stock value", money(data.valuation.totalValue)],
              ["Tracked items", data.valuation.items],
              ["Low stock", data.valuation.lowStock],
              ["Out of stock", data.valuation.outOfStock],
            ]}
          />
          <SimpleTable
            headers={["Ingredient", "Consumed", "Unit", "Movements", "Value"]}
            rows={data.consumption.map((row) => [
              row.name,
              row.quantity,
              row.unit,
              row.movements,
              money(row.value),
            ])}
          />
          <SimpleTable
            headers={["Movement", "Quantity", "Entries"]}
            rows={data.movements.map((row) => [
              row.type,
              row.quantity,
              row.count,
            ])}
          />
          <SimpleTable
            headers={["Low stock item", "On hand", "Minimum", "Unit"]}
            rows={data.lowStock.map((row) => [
              row.name,
              row.currentQuantity,
              row.minimumStock,
              row.unit,
            ])}
          />
        </div>
      );
    }

    if (activeTab === "wastage") {
      return (
        <div className="space-y-5">
          <Cards
            rows={[
              ["Wastage records", data.summary.records],
              ["Wastage cost", money(data.summary.totalCost)],
            ]}
          />
          <SimpleTable
            headers={["Reason", "Records", "Cost"]}
            rows={data.byReason.map((row) => [
              row.reason.replaceAll("_", " "),
              row.records,
              money(row.cost),
            ])}
          />
          <SimpleTable
            headers={["Item", "Quantity", "Reason", "Cost", "Reported"]}
            rows={data.records.map((row) => [
              row.ingredientId?.name || "—",
              `${row.quantity} ${row.unit}`,
              row.reason.replaceAll("_", " "),
              money(row.estimatedCost),
              new Date(row.createdAt).toLocaleString(),
            ])}
          />
        </div>
      );
    }

    if (activeTab === "promotions") {
      return (
        <div className="space-y-5">
          <SimpleTable
            headers={["Promotion", "Type", "Value", "Window", "Status"]}
            rows={data.promotions.map((promotion) => [
              promotion.name,
              promotion.discountType,
              promotion.discountType === "PERCENTAGE"
                ? `${promotion.discountValue}%`
                : promotion.discountType === "BOGO"
                  ? "Buy 1 get 1"
                  : money(promotion.discountValue),
              `${new Date(promotion.startDate).toLocaleDateString()} – ${new Date(
                promotion.endDate,
              ).toLocaleDateString()}`,
              <StatusPill
                key={promotion._id}
                status={promotion.isActive ? "APPROVED" : "CLOSED"}
              />,
            ])}
          />
          <SimpleTable
            headers={["Promotion", "Drinks sold", "Discount given", "Revenue"]}
            rows={data.usage.map((row) => [
              row.name || "Unnamed promotion",
              row.drinks,
              money(row.discount),
              money(row.revenue),
            ])}
          />
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <SimpleTable
          headers={["Order", "Counter", "Amount", "Cancelled at"]}
          rows={data.cancelledOrders.map((row) => [
            row.orderNumber,
            row.counter,
            money(row.amount),
            row.cancelledAt ? new Date(row.cancelledAt).toLocaleString() : "—",
          ])}
        />
        <SimpleTable
          headers={["Drink", "Quantity", "Value", "Reason", "Order"]}
          rows={data.cancelledItems.map((row) => [
            row.name,
            row.quantity,
            money(row.value),
            row.reason || "—",
            row.orderNumber,
          ])}
        />
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bar Reports"
        subtitle="Sales, drinks, bartenders, stock, wastage and promotions from live data"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
            />
            <span className="text-slate-400 text-sm">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
            />
            <button onClick={load} className={secondaryButton}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
              activeTab === tab.key
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {body()}
    </div>
  );
}
