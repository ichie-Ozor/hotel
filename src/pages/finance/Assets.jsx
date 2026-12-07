import React, { useState } from "react";
import { HiOutlineOfficeBuilding, HiOutlinePlus, HiOutlineRefresh } from "react-icons/hi";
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
  shortDate,
  today,
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

export default function Assets() {
  const [modal, setModal] = useState(null);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const assets = useFinanceResource(() => financeService.getAssets({ limit: 100 }), [], { assets: [] });
  const report = useFinanceResource(() => financeService.getDepreciationReport(), []);

  const rows = listFrom(assets.data, "assets", "records");
  const totalCost = rows.reduce((sum, row) => sum + Number(row.purchaseCost || 0), 0);
  const totalBook = rows.reduce((sum, row) => sum + Number(row.bookValue || 0), 0);
  const totalDepreciation = rows.reduce((sum, row) => sum + Number(row.accumulatedDepreciation || 0), 0);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (modal === "asset") {
        await financeService.createAsset({
          assetCode: form.assetCode,
          name: form.name,
          category: form.category,
          description: form.description,
          purchaseDate: form.purchaseDate,
          purchaseCost: Number(form.purchaseCost),
          usefulLifeYears: Number(form.usefulLifeYears || 5),
          residualValue: Number(form.residualValue || 0),
          depreciationMethod: form.depreciationMethod,
          location: form.location,
          department: form.department,
        });
        toast.success("Asset registered");
      } else if (modal === "depreciation") {
        await financeService.runDepreciation({ date: form.date, periodKey: form.periodKey || undefined });
        toast.success("Depreciation posted");
        report.reload();
      } else if (modal === "dispose") {
        await financeService.disposeAsset(target._id, {
          proceeds: Number(form.proceeds || 0),
          reason: form.reason,
          disposalDate: form.disposalDate,
          status: form.status,
        });
        toast.success("Asset disposed");
      }
      setModal(null);
      setTarget(null);
      setForm({});
      assets.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Fixed Assets"
        subtitle="Asset register, straight-line depreciation and disposals."
        icon={<HiOutlineOfficeBuilding className="w-5 h-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => assets.reload()}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>
            <Button variant="secondary" onClick={() => { setForm({ date: today() }); setModal("depreciation"); }}>Run depreciation</Button>
            <Button onClick={() => { setForm({ purchaseDate: today(), depreciationMethod: "STRAIGHT_LINE", usefulLifeYears: 5, residualValue: 0 }); setModal("asset"); }}>
              <HiOutlinePlus className="w-4 h-4" /> New asset
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Purchase cost</p><p className="text-xl font-bold text-slate-800 mt-1">{money(totalCost)}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Accumulated depreciation</p><p className="text-xl font-bold text-amber-600 mt-1">{money(totalDepreciation)}</p></Card>
        <Card><p className="text-[11px] uppercase text-slate-400 font-semibold">Net book value</p><p className="text-xl font-bold text-emerald-600 mt-1">{money(totalBook)}</p></Card>
      </div>

      <Card>
        {assets.loading ? <Spinner label="Loading asset register" /> : assets.error ? (
          <EmptyState icon="⚠️" title="Could not load assets" message={assets.error} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(row) => row._id}
            empty="No fixed assets registered."
            columns={[
              { key: "assetCode", label: "Code", render: (row) => <span className="font-mono text-xs font-semibold">{row.assetCode}</span> },
              { key: "name", label: "Asset" },
              { key: "category", label: "Category" },
              { key: "purchaseDate", label: "Purchased", render: (row) => shortDate(row.purchaseDate) },
              { key: "purchaseCost", label: "Cost", align: "right", render: (row) => money(row.purchaseCost) },
              { key: "accumulatedDepreciation", label: "Depreciation", align: "right", render: (row) => money(row.accumulatedDepreciation) },
              { key: "bookValue", label: "Book value", align: "right", render: (row) => <span className="font-semibold">{money(row.bookValue)}</span> },
              { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => row.status === "ACTIVE" ? (
                  <Button variant="secondary" className="px-2 py-1 text-[11px]" onClick={() => { setTarget(row); setForm({ disposalDate: today(), status: "DISPOSED" }); setModal("dispose"); }}>Dispose</Button>
                ) : null,
              },
            ]}
          />
        )}
      </Card>

      <Modal open={Boolean(modal)} onClose={() => { setModal(null); setTarget(null); }} title={modal === "asset" ? "Register asset" : modal === "depreciation" ? "Run depreciation" : "Dispose asset"}>
        <form onSubmit={submit} className="space-y-3">
          {modal === "asset" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Asset code" required><input required className={inputClass} value={form.assetCode || ""} onChange={(event) => setForm({ ...form, assetCode: event.target.value })} placeholder="FA-001" /></Field>
                <Field label="Name" required><input required className={inputClass} value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
                <Field label="Category" required><input required className={inputClass} value={form.category || ""} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Furniture & fittings" /></Field>
                <Field label="Purchase date" required><input type="date" required className={inputClass} value={form.purchaseDate} onChange={(event) => setForm({ ...form, purchaseDate: event.target.value })} /></Field>
                <Field label="Purchase cost" required><input type="number" min="0" step="0.01" required className={inputClass} value={form.purchaseCost || ""} onChange={(event) => setForm({ ...form, purchaseCost: event.target.value })} /></Field>
                <Field label="Useful life (years)"><input type="number" min="1" className={inputClass} value={form.usefulLifeYears || 5} onChange={(event) => setForm({ ...form, usefulLifeYears: event.target.value })} /></Field>
                <Field label="Residual value"><input type="number" min="0" step="0.01" className={inputClass} value={form.residualValue || 0} onChange={(event) => setForm({ ...form, residualValue: event.target.value })} /></Field>
                <Field label="Department"><input className={inputClass} value={form.department || ""} onChange={(event) => setForm({ ...form, department: event.target.value })} /></Field>
              </div>
              <Field label="Location"><input className={inputClass} value={form.location || ""} onChange={(event) => setForm({ ...form, location: event.target.value })} /></Field>
            </>
          )}

          {modal === "depreciation" && (
            <>
              <p className="text-xs text-slate-500">One month of depreciation is posted for every active asset not yet depreciated for the period.</p>
              <Field label="Depreciation date" required><input type="date" required className={inputClass} value={form.date || ""} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="Period key" hint="Optional, e.g. 2026-11"><input className={inputClass} value={form.periodKey || ""} onChange={(event) => setForm({ ...form, periodKey: event.target.value })} /></Field>
            </>
          )}

          {modal === "dispose" && (
            <>
              <p className="text-xs text-slate-500">{target?.assetCode} · {target?.name} · book value {money(target?.bookValue)}</p>
              <Field label="Disposal date" required><input type="date" required className={inputClass} value={form.disposalDate} onChange={(event) => setForm({ ...form, disposalDate: event.target.value })} /></Field>
              <Field label="Proceeds"><input type="number" min="0" step="0.01" className={inputClass} value={form.proceeds || 0} onChange={(event) => setForm({ ...form, proceeds: event.target.value })} /></Field>
              <Field label="Outcome">
                <select className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option value="DISPOSED">Disposed / scrapped</option>
                  <option value="SOLD">Sold</option>
                </select>
              </Field>
              <Field label="Reason" required><input required className={inputClass} value={form.reason || ""} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></Field>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => { setModal(null); setTarget(null); }}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Confirm"}</Button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
