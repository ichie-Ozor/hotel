import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Plus,
  Search,
  RefreshCw,
  AlertTriangle,
  Package,
  TrendingDown,
  Boxes,
  SlidersHorizontal,
} from "lucide-react";
import { barStockService } from "../../services/barService";
import {
  PageHeader,
  StatCard,
  Modal,
  Field,
  inputClass,
  primaryButton,
  secondaryButton,
  EmptyState,
  money,
  Table,
} from "./utilities/ui";

const EMPTY_STOCK = {
  name: "",
  sku: "",
  category: "Beverage",
  unit: "ml",
  currentQuantity: 0,
  minimumStock: 0,
  costPerUnit: 0,
  supplier: "",
  batchNumber: "",
  expiryDate: "",
  conversionFactor: 750,
};

export default function Stock() {
  const [rows, setRows] = useState([]);
  const [valuation, setValuation] = useState(null);
  const [search, setSearch] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_STOCK);
  const [adjusting, setAdjusting] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    mode: "INCREMENT",
    quantity: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [stockData, valuationData] = await Promise.all([
        barStockService.list(),
        barStockService.valuation(),
      ]);
      setRows(stockData || []);
      setValuation(valuationData);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load stock");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const matchesSearch = row.name
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        return matchesSearch && (!onlyLow || row.isLowStock);
      }),
    [rows, search, onlyLow],
  );

  const createStock = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.unit) {
      return toast.error("Name and unit are required");
    }
    setSaving(true);
    try {
      await barStockService.create({
        ...form,
        currentQuantity: Number(form.currentQuantity) || 0,
        minimumStock: Number(form.minimumStock) || 0,
        costPerUnit: Number(form.costPerUnit) || 0,
        conversionFactor: Number(form.conversionFactor) || 0,
        expiryDate: form.expiryDate || undefined,
      });
      toast.success("Stock item created");
      setAddOpen(false);
      setForm(EMPTY_STOCK);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create stock item");
    } finally {
      setSaving(false);
    }
  };

  const adjustStock = async (event) => {
    event.preventDefault();
    if (!adjusting) return;
    setSaving(true);
    try {
      await barStockService.adjust({
        ingredientId: adjusting.ingredientId,
        mode: adjustForm.mode,
        quantity: Number(adjustForm.quantity),
        notes: adjustForm.notes,
      });
      toast.success("Stock adjusted");
      setAdjusting(null);
      setAdjustForm({ mode: "INCREMENT", quantity: "", notes: "" });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Adjustment failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-slate-500">Loading bar stock...</div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bar Stock"
        subtitle="Shared hotel inventory, with bar-specific batches, suppliers and pour conversions"
        actions={
          <>
            <Link to="/bar/stock-requests" className={secondaryButton}>
              Stock requests
            </Link>
            <button className={secondaryButton} onClick={load}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button className={primaryButton} onClick={() => setAddOpen(true)}>
              <Plus size={16} /> New stock item
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Stock value"
          value={money(valuation?.totalValue)}
          icon={<Boxes size={18} />}
          tone="amber"
        />
        <StatCard
          label="Tracked items"
          value={valuation?.items || 0}
          icon={<Package size={18} />}
          tone="sky"
        />
        <StatCard
          label="Low stock"
          value={valuation?.lowStock || 0}
          icon={<AlertTriangle size={18} />}
          tone="rose"
        />
        <StatCard
          label="Out of stock"
          value={valuation?.outOfStock || 0}
          icon={<TrendingDown size={18} />}
          tone="rose"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-56">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Search stock items..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
          <input
            type="checkbox"
            checked={onlyLow}
            onChange={(event) => setOnlyLow(event.target.checked)}
          />
          Low stock only
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<Boxes size={26} />}
            title="No stock items"
            description="Add beverages to bar stock, or receive a stock request from the warehouse."
          />
        </div>
      ) : (
        <Table
          headers={[
            "Item",
            "On hand",
            "Minimum",
            "Unit",
            "Pour conversion",
            "Expiry",
            "Cost",
            "Actions",
          ]}
        >
          {filtered.map((row) => (
            <tr key={row.ingredientId} className="hover:bg-slate-50">
              <td className="px-4 py-3">
                <p className="font-medium text-slate-800">{row.name}</p>
                <p className="text-[11px] text-slate-500">
                  {row.sku || row.category} {row.supplier ? `· ${row.supplier}` : ""}
                </p>
              </td>
              <td className="px-4 py-3">
                <span
                  className={`font-semibold ${
                    row.isOutOfStock
                      ? "text-rose-600"
                      : row.isLowStock
                        ? "text-amber-600"
                        : "text-slate-800"
                  }`}
                >
                  {row.currentQuantity}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-600">{row.minimumStock}</td>
              <td className="px-4 py-3 text-slate-600">{row.unit}</td>
              <td className="px-4 py-3 text-slate-600">
                {row.conversionFactor
                  ? `1 ${row.unit} = ${row.conversionFactor} ${row.baseUnit || "ml"}`
                  : "—"}
              </td>
              <td className="px-4 py-3 text-slate-600">
                {row.expiryDate
                  ? new Date(row.expiryDate).toLocaleDateString()
                  : "—"}
              </td>
              <td className="px-4 py-3 text-slate-600">{money(row.costPerUnit)}</td>
              <td className="px-4 py-3">
                <button
                  onClick={() => {
                    setAdjusting(row);
                    setAdjustForm({
                      mode: "INCREMENT",
                      quantity: "",
                      notes: "",
                    });
                  }}
                  className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <SlidersHorizontal size={12} /> Adjust
                </button>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal
        open={addOpen}
        title="New bar stock item"
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <button className={secondaryButton} onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="stock-form"
              disabled={saving}
              className={primaryButton}
            >
              {saving ? "Saving..." : "Create stock item"}
            </button>
          </>
        }
      >
        <form id="stock-form" onSubmit={createStock} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name">
              <input
                className={inputClass}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Jameson Whiskey 750ml"
              />
            </Field>
            <Field label="SKU">
              <input
                className={inputClass}
                value={form.sku}
                onChange={(event) => setForm({ ...form, sku: event.target.value })}
              />
            </Field>
            <Field label="Stock unit">
              <input
                className={inputClass}
                value={form.unit}
                onChange={(event) => setForm({ ...form, unit: event.target.value })}
                placeholder="ml, litre, bottle"
              />
            </Field>
            <Field label="Category">
              <input
                className={inputClass}
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value })
                }
              />
            </Field>
            <Field label="Opening quantity">
              <input
                type="number"
                step="0.01"
                className={inputClass}
                value={form.currentQuantity}
                onChange={(event) =>
                  setForm({ ...form, currentQuantity: event.target.value })
                }
              />
            </Field>
            <Field label="Minimum stock">
              <input
                type="number"
                step="0.01"
                className={inputClass}
                value={form.minimumStock}
                onChange={(event) =>
                  setForm({ ...form, minimumStock: event.target.value })
                }
              />
            </Field>
            <Field label="Cost per unit">
              <input
                type="number"
                step="0.01"
                className={inputClass}
                value={form.costPerUnit}
                onChange={(event) =>
                  setForm({ ...form, costPerUnit: event.target.value })
                }
              />
            </Field>
            <Field
              label="Base units per stock unit"
              hint="e.g. 750 for a 750ml bottle."
            >
              <input
                type="number"
                className={inputClass}
                value={form.conversionFactor}
                onChange={(event) =>
                  setForm({ ...form, conversionFactor: event.target.value })
                }
              />
            </Field>
            <Field label="Supplier">
              <input
                className={inputClass}
                value={form.supplier}
                onChange={(event) =>
                  setForm({ ...form, supplier: event.target.value })
                }
              />
            </Field>
            <Field label="Batch number">
              <input
                className={inputClass}
                value={form.batchNumber}
                onChange={(event) =>
                  setForm({ ...form, batchNumber: event.target.value })
                }
              />
            </Field>
            <Field label="Expiry date">
              <input
                type="date"
                className={inputClass}
                value={form.expiryDate}
                onChange={(event) =>
                  setForm({ ...form, expiryDate: event.target.value })
                }
              />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(adjusting)}
        title={`Adjust ${adjusting?.name || ""}`}
        onClose={() => setAdjusting(null)}
        footer={
          <>
            <button className={secondaryButton} onClick={() => setAdjusting(null)}>
              Cancel
            </button>
            <button
              type="submit"
              form="adjust-form"
              disabled={saving}
              className={primaryButton}
            >
              Apply adjustment
            </button>
          </>
        }
      >
        <form id="adjust-form" onSubmit={adjustStock} className="space-y-3">
          <p className="text-sm text-slate-600">
            Current on hand:{" "}
            <strong>
              {adjusting?.currentQuantity} {adjusting?.unit}
            </strong>
          </p>
          <Field label="Movement">
            <select
              className={inputClass}
              value={adjustForm.mode}
              onChange={(event) =>
                setAdjustForm({ ...adjustForm, mode: event.target.value })
              }
            >
              <option value="INCREMENT">Add stock</option>
              <option value="DECREMENT">Remove stock</option>
              <option value="SET">Set exact count</option>
            </select>
          </Field>
          <Field label={`Quantity (${adjusting?.unit || ""})`}>
            <input
              type="number"
              step="0.01"
              required
              className={inputClass}
              value={adjustForm.quantity}
              onChange={(event) =>
                setAdjustForm({ ...adjustForm, quantity: event.target.value })
              }
            />
          </Field>
          <Field label="Reason / note">
            <input
              className={inputClass}
              value={adjustForm.notes}
              onChange={(event) =>
                setAdjustForm({ ...adjustForm, notes: event.target.value })
              }
              placeholder="Stock count correction"
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
