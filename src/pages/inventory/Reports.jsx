import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useParams } from "react-router-dom";
import { inventoryService } from "../../services/inventory/inventory";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  Spinner,
  inputClass,
  money,
  titleCase,
} from "./ui";

const formatCell = (value, key) => {
  if (value === null || value === undefined || value === "") return "—";
  if (key && /value|cost|total|price|impact/i.test(key) && typeof value === "number") {
    return money(value);
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return new Date(value).toLocaleString();
  }
  if (typeof value === "number") return Number(value).toLocaleString();
  return String(value);
};

export default function InventoryReports() {
  const { type: routeType } = useParams();
  const [types, setTypes] = useState([]);
  const [type, setType] = useState(routeType || "inventory-summary");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stores, setStores] = useState([]);
  const [filters, setFilters] = useState({ startDate: "", endDate: "", storeId: "", department: "" });

  useEffect(() => {
    Promise.all([
      inventoryService.getReportTypes().catch(() => []),
      inventoryService.getStores().catch(() => []),
    ]).then(([reportTypes, storeRows]) => {
      setTypes(Array.isArray(reportTypes) ? reportTypes : []);
      setStores(Array.isArray(storeRows) ? storeRows : []);
    });
  }, []);

  useEffect(() => {
    if (routeType) setType(routeType);
  }, [routeType]);

  const run = async () => {
    try {
      setLoading(true);
      const params = {};
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });
      setReport(await inventoryService.getReport(type, params));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not generate report");
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    run();
  }, [type]);

  const csv = useMemo(() => {
    if (!report) return "";
    const header = report.columns.map((column) => `"${column.label}"`).join(",");
    const body = report.rows
      .map((row) =>
        report.columns
          .map((column) => `"${String(row[column.key] ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");
    return `${header}\n${body}`;
  }, [report]);

  const exportCsv = () => {
    if (!report) return;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Inventory Reports"
        subtitle="Every report is generated from live stock records and the immutable movement ledger."
        icon="📑"
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!report || report.rows.length === 0}>Export CSV</Button>
            <Button variant="secondary" onClick={() => window.print()} disabled={!report}>Print</Button>
            <Button onClick={run} disabled={loading}>{loading ? "Generating…" : "Run report"}</Button>
          </>
        }
      />

      <Card className="p-3 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        <select className={inputClass} value={type} onChange={(event) => setType(event.target.value)}>
          {(types.length ? types : [{ type: "inventory-summary", name: "Inventory Summary" }]).map((row) => (
            <option key={row.type} value={row.type}>{row.name}</option>
          ))}
        </select>
        <input type="date" className={inputClass} value={filters.startDate} onChange={(event) => setFilters({ ...filters, startDate: event.target.value })} />
        <input type="date" className={inputClass} value={filters.endDate} onChange={(event) => setFilters({ ...filters, endDate: event.target.value })} />
        <select className={inputClass} value={filters.storeId} onChange={(event) => setFilters({ ...filters, storeId: event.target.value })}>
          <option value="">All locations</option>
          {stores.map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
        </select>
        <select className={inputClass} value={filters.department} onChange={(event) => setFilters({ ...filters, department: event.target.value })}>
          <option value="">All departments</option>
          {["KITCHEN", "RESTAURANT", "BAR", "HOUSEKEEPING", "LAUNDRY", "MAINTENANCE", "RECEPTION", "ADMINISTRATION", "SECURITY", "OTHER"].map((row) => (
            <option key={row} value={row}>{titleCase(row)}</option>
          ))}
        </select>
      </Card>

      {loading ? (
        <Spinner label="Generating report" />
      ) : !report ? (
        <Card><EmptyState icon="📑" title="No report yet" message="Choose a report and press Run report." /></Card>
      ) : (
        <Card className="print:shadow-none">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800">{report.title}</h2>
              <p className="text-[11px] text-slate-500">
                Generated {new Date(report.generatedAt).toLocaleString()} · {report.count} rows
              </p>
            </div>
            <span className="text-[11px] text-slate-400 print:hidden">Hotel inventory</span>
          </div>

          {report.rows.length === 0 ? (
            <EmptyState icon="📭" title="No data for this report" message="Adjust the filters or record more transactions." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {report.columns.map((column) => (
                      <th key={column.key} className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-wide text-slate-500 ${column.align === "right" ? "text-right" : ""}`}>
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.rows.map((row, index) => (
                    <tr key={index} className="hover:bg-slate-50">
                      {report.columns.map((column) => (
                        <td key={column.key} className={`px-3 py-2.5 text-sm text-slate-700 ${column.align === "right" ? "text-right" : ""}`}>
                          {formatCell(row[column.key], column.key)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {Object.keys(report.summary || {}).length > 0 && (
            <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap gap-6 text-xs text-slate-500">
              {Object.entries(report.summary)
                .filter(([, value]) => typeof value !== "object")
                .map(([key, value]) => (
                  <span key={key}>
                    {titleCase(key)}: <strong className="text-slate-700">{formatCell(value, key)}</strong>
                  </span>
                ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
