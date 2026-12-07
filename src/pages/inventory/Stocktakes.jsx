import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  Button,
  Card,
  DataTable,
  Field,
  Modal,
  PageHeader,
  Spinner,
  StatusBadge,
  inputClass,
  money,
  qty,
  shortDate,
  titleCase,
} from "./ui";

export default function InventoryStocktakes() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ storeId: "", scope: "ALL", categoryId: "", notes: "" });
  const [detail, setDetail] = useState(null);
  const [counts, setCounts] = useState({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getStocktakes();
      setRows(data?.stocktakes || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load stocktakes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      load(),
      inventoryService.getStores().catch(() => []),
      inventoryService.getCategories().catch(() => []),
    ]).then(([, storeRows, categoryRows]) => {
      const storeList = Array.isArray(storeRows) ? storeRows : [];
      setStores(storeList);
      setCategories(Array.isArray(categoryRows) ? categoryRows : []);
      setForm((current) => ({ ...current, storeId: current.storeId || storeList[0]?._id || "" }));
    });
  }, []);

  const start = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const stocktake = await inventoryService.startStocktake({
        storeId: form.storeId,
        scope: form.scope,
        categoryId: form.scope === "CATEGORY" ? form.categoryId : undefined,
        notes: form.notes,
      });
      toast.success("Stocktake started with a balance snapshot");
      setOpen(false);
      await openDetail(stocktake);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not start stocktake");
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (row) => {
    try {
      const stocktake = await inventoryService.getStocktake(row._id);
      setDetail(stocktake);
      const initial = {};
      (stocktake.lines || []).forEach((line) => {
        initial[line._id] =
          line.countedQuantity === null || line.countedQuantity === undefined
            ? ""
            : line.countedQuantity;
      });
      setCounts(initial);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load stocktake");
    }
  };

  const saveCounts = async () => {
    const lines = Object.entries(counts)
      .filter(([, value]) => value !== "" && value !== null)
      .map(([lineId, value]) => ({ lineId, countedQuantity: Number(value) }));
    if (lines.length === 0) {
      toast.error("Enter at least one counted quantity");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.recordCounts(detail._id, lines);
      toast.success("Counts saved");
      await openDetail(detail);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save counts");
    } finally {
      setSaving(false);
    }
  };

  const act = async (action) => {
    try {
      if (action === "submit") await inventoryService.submitStocktake(detail._id);
      if (action === "approve") await inventoryService.approveStocktake(detail._id);
      toast.success(`Stocktake ${action}ted`);
      await openDetail(detail);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${action} stocktake`);
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading stocktakes" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Stocktaking"
        subtitle="Count sheets compare physical counts against a snapshot, reconciled with movements during the count."
        icon="🧮"
        actions={hasPermission("inventory.stocktake.create") && <Button onClick={() => setOpen(true)}>+ Start stocktake</Button>}
      />

      <Card>
        <DataTable
          columns={[
            { key: "number", label: "Stocktake", render: (row) => <div><p className="font-semibold">{row.stocktakeNumber}</p><p className="text-[11px] text-slate-400">{row.storeId?.name} · {titleCase(row.scope)}</p></div> },
            { key: "started", label: "Started", render: (row) => shortDate(row.snapshotAt) },
            { key: "lines", label: "Items", align: "right", render: (row) => row.lines.length },
            { key: "variance", label: "Variance value", align: "right", render: (row) => money(row.lines.reduce((sum, line) => sum + Number(line.varianceValue || 0), 0)) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <button type="button" onClick={() => openDetail(row)} className="text-xs text-emerald-600 hover:underline">Open count sheet</button>
              ),
            },
          ]}
          rows={rows}
          empty="No stocktakes yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Start a stocktake" width="max-w-xl">
        <form onSubmit={start} className="space-y-4">
          <Field label="Store" required>
            <select required className={inputClass} value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}>
              <option value="">Select store</option>
              {stores.map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
            </select>
          </Field>
          <Field label="Scope">
            <select className={inputClass} value={form.scope} onChange={(event) => setForm({ ...form, scope: event.target.value })}>
              <option value="ALL">All active items</option>
              <option value="CATEGORY">One category</option>
            </select>
          </Field>
          {form.scope === "CATEGORY" && (
            <Field label="Category" required>
              <select required className={inputClass} value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
                <option value="">Select category</option>
                {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Starting…" : "Start stocktake"}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.stocktakeNumber || "Stocktake"}
        subtitle={detail ? `${detail.storeId?.name} · snapshot ${shortDate(detail.snapshotAt)}` : ""}
        width="max-w-5xl"
      >
        {!detail ? null : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={detail.status} />
              {detail.status === "IN_PROGRESS" && hasPermission("inventory.stocktake.create") && (
                <>
                  <Button onClick={saveCounts} disabled={saving}>Save counts</Button>
                  <Button variant="success" onClick={() => act("submit")}>Submit for review</Button>
                </>
              )}
              {detail.status === "SUBMITTED" && hasPermission("inventory.stocktake.approve") && (
                <Button variant="success" onClick={() => act("approve")}>Approve variances</Button>
              )}
            </div>

            <div className="max-h-[26rem] overflow-y-auto border border-slate-100 rounded-lg">
              <table className="w-full text-left">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    {["Item", "Snapshot", "Movements", "Counted", "Difference", "Variance value"].map((header, index) => (
                      <th key={header} className={`px-3 py-2 text-[11px] uppercase text-slate-500 ${index > 0 ? "text-right" : ""}`}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detail.lines.map((line) => (
                    <tr key={line._id}>
                      <td className="px-3 py-2 text-sm">
                        <p className="font-medium text-slate-700">{line.name}</p>
                        <p className="text-[11px] text-slate-400">{line.unit}</p>
                      </td>
                      <td className="px-3 py-2 text-sm text-right">{qty(line.snapshotQuantity)}</td>
                      <td className="px-3 py-2 text-sm text-right">{qty(line.movementQuantity)}</td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          step="0.0001"
                          disabled={!["IN_PROGRESS"].includes(detail.status)}
                          className={`${inputClass} w-24 text-right`}
                          value={counts[line._id] ?? ""}
                          onChange={(event) => setCounts({ ...counts, [line._id]: event.target.value })}
                        />
                      </td>
                      <td className={`px-3 py-2 text-sm text-right font-semibold ${Number(line.difference) < 0 ? "text-rose-600" : Number(line.difference) > 0 ? "text-emerald-600" : "text-slate-500"}`}>
                        {detail.status === "IN_PROGRESS" ? "—" : qty(line.difference)}
                      </td>
                      <td className="px-3 py-2 text-sm text-right">{detail.status === "IN_PROGRESS" ? "—" : money(line.varianceValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Badge tone="blue">Cut-off</Badge>
              Movements after the snapshot are reconciled into the expected quantity before variances are calculated.
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
