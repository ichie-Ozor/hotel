import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SectionTitle,
  Spinner,
  StatusBadge,
  dateTime,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

const ITEM_TYPES = [
  "FOOD_INGREDIENT",
  "BEVERAGE",
  "ALCOHOLIC_BEVERAGE",
  "NON_ALCOHOLIC_BEVERAGE",
  "CLEANING_MATERIAL",
  "TOILETRY",
  "GUEST_AMENITY",
  "KITCHEN_SUPPLY",
  "RESTAURANT_SUPPLY",
  "BAR_SUPPLY",
  "LAUNDRY_SUPPLY",
  "OFFICE_SUPPLY",
  "MAINTENANCE_MATERIAL",
  "SPARE_PART",
  "FURNITURE_EQUIPMENT",
  "GENERAL_CONSUMABLE",
];

const UNITS = ["piece", "kg", "g", "litre", "ml", "carton", "pack", "bottle", "crate", "bag", "box", "roll", "unit"];

const emptyForm = {
  name: "",
  itemCode: "",
  barcode: "",
  categoryId: "",
  subcategoryId: "",
  brand: "",
  itemType: "GENERAL_CONSUMABLE",
  unitOfMeasure: "piece",
  purchaseUnit: "carton",
  issueUnit: "piece",
  conversionFactor: 1,
  costPrice: 0,
  sellingPrice: 0,
  reorderLevel: 0,
  minimumStock: 0,
  maximumStock: 0,
  preferredSupplierId: "",
  trackExpiry: false,
  trackBatch: false,
  trackSerialNumber: false,
  description: "",
  openingStock: 0,
  storeId: "",
};

export default function InventoryItems() {
  const { id } = useParams();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stores, setStores] = useState([]);
  const [filters, setFilters] = useState({ search: "", categoryId: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const params = { withStock: "true" };
      if (filters.search) params.search = filters.search;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.status) params.status = filters.status;
      const [rows, cats] = await Promise.all([
        inventoryService.getItems(params),
        inventoryService.getCategories(),
      ]);
      setItems(Array.isArray(rows) ? rows : []);
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load items");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.search, filters.categoryId, filters.status]);

  useEffect(() => {
    Promise.all([
      inventoryService.getSuppliers().catch(() => ({ suppliers: [] })),
      inventoryService.getStores().catch(() => []),
    ]).then(([supplierData, storeRows]) => {
      setSuppliers(supplierData?.suppliers || []);
      setStores(Array.isArray(storeRows) ? storeRows : []);
    });
  }, []);

  const openDetail = async (itemId) => {
    try {
      setDetailLoading(true);
      setDetail(await inventoryService.getItem(itemId));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load item stock");
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    if (id) openDetail(id);
  }, [id]);

  const topCategories = useMemo(() => categories.filter((row) => !row.parentId), [categories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: topCategories[0]?._id || "" });
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name || "",
      itemCode: item.itemCode || "",
      barcode: item.barcode || "",
      categoryId: item.categoryId?._id || item.categoryId || "",
      subcategoryId: item.subcategoryId?._id || item.subcategoryId || "",
      brand: item.brand || "",
      itemType: item.itemType || "GENERAL_CONSUMABLE",
      unitOfMeasure: item.unitOfMeasure || "piece",
      purchaseUnit: item.purchaseUnit || "carton",
      issueUnit: item.issueUnit || "piece",
      conversionFactor: item.conversionFactor || 1,
      costPrice: item.costPrice || 0,
      sellingPrice: item.sellingPrice || 0,
      reorderLevel: item.reorderLevel || 0,
      minimumStock: item.minimumStock || 0,
      maximumStock: item.maximumStock || 0,
      preferredSupplierId: item.preferredSupplierId?._id || item.preferredSupplierId || "",
      trackExpiry: Boolean(item.trackExpiry),
      trackBatch: Boolean(item.trackBatch),
      trackSerialNumber: Boolean(item.trackSerialNumber),
      description: item.description || "",
      openingStock: 0,
      storeId: "",
    });
    setOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        categoryId: form.categoryId || undefined,
        subcategoryId: form.subcategoryId || undefined,
        preferredSupplierId: form.preferredSupplierId || undefined,
        conversionFactor: Number(form.conversionFactor) || 1,
        costPrice: Number(form.costPrice) || 0,
        sellingPrice: Number(form.sellingPrice) || 0,
        reorderLevel: Number(form.reorderLevel) || 0,
        minimumStock: Number(form.minimumStock) || 0,
        maximumStock: Number(form.maximumStock) || 0,
        openingStock: Number(form.openingStock) || 0,
        storeId: form.storeId || undefined,
      };
      if (editing) {
        delete payload.openingStock;
        delete payload.storeId;
        delete payload.itemCode;
        await inventoryService.updateItem(editing._id, payload);
        toast.success("Item updated");
      } else {
        await inventoryService.createItem(payload);
        toast.success("Item created");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save item");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item) => {
    if (!window.confirm(`${item.isActive ? "Deactivate" : "Activate"} ${item.name}?`)) return;
    try {
      await inventoryService.setItemStatus(item._id, !item.isActive);
      toast.success("Item status updated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update status");
    }
  };

  const columns = [
    {
      key: "item",
      label: "Item",
      render: (row) => (
        <button type="button" onClick={() => openDetail(row._id)} className="text-left">
          <p className="font-semibold text-slate-800 hover:text-emerald-600">{row.name}</p>
          <p className="text-[11px] text-slate-400">
            {row.itemCode} {row.brand ? `· ${row.brand}` : ""} · {titleCase(row.itemType)}
          </p>
        </button>
      ),
    },
    {
      key: "category",
      label: "Category",
      render: (row) => <Badge tone="slate">{row.categoryId?.name || "—"}</Badge>,
    },
    {
      key: "stock",
      label: "On hand",
      align: "right",
      render: (row) => (
        <span className="font-semibold">
          {qty(row.stockQuantity, row.issueUnit || row.unitOfMeasure)}
        </span>
      ),
    },
    { key: "reorder", label: "Reorder", align: "right", render: (row) => row.reorderLevel || row.minimumStock || 0 },
    { key: "cost", label: "Cost", align: "right", render: (row) => money(row.costPrice) },
    { key: "value", label: "Stock value", align: "right", render: (row) => money(row.stockValue) },
    {
      key: "status",
      label: "Status",
      align: "center",
      render: (row) => <StatusBadge status={row.stockStatus || (row.isActive ? "IN_STOCK" : "CANCELLED")} />,
    },
    {
      key: "actions",
      label: "",
      align: "right",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => openDetail(row._id)} className="text-xs text-emerald-600 hover:underline">
            Stock
          </button>
          {hasPermission("inventory.items.update") && (
            <button type="button" onClick={() => openEdit(row)} className="text-xs text-slate-500 hover:underline">
              Edit
            </button>
          )}
          {hasPermission("inventory.items.delete") && (
            <button type="button" onClick={() => toggleStatus(row)} className="text-xs text-rose-600 hover:underline">
              {row.isActive ? "Deactivate" : "Activate"}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Inventory Items"
        subtitle="One item master for the whole hotel. Stock changes are only made through the ledger."
        icon="📦"
        actions={
          hasPermission("inventory.items.create") && (
            <Button onClick={openCreate}>+ New item</Button>
          )
        }
      />

      <Card className="p-3 mb-4 grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          className={inputClass}
          placeholder="Search name, code or barcode…"
          value={filters.search}
          onChange={(event) => setFilters({ ...filters, search: event.target.value })}
        />
        <select className={inputClass} value={filters.categoryId} onChange={(event) => setFilters({ ...filters, categoryId: event.target.value })}>
          <option value="">All categories</option>
          {topCategories.map((category) => (
            <option key={category._id} value={category._id}>{category.name}</option>
          ))}
        </select>
        <select className={inputClass} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
          <option value="">All stock statuses</option>
          <option value="IN_STOCK">In stock</option>
          <option value="LOW_STOCK">Low stock</option>
          <option value="OUT_OF_STOCK">Out of stock</option>
        </select>
        <Button variant="secondary" onClick={load}>Refresh</Button>
      </Card>

      {loading ? (
        <Spinner label="Loading items" />
      ) : items.length === 0 ? (
        <Card><EmptyState icon="📦" title="No items yet" message="Create your first inventory item to start tracking stock." /></Card>
      ) : (
        <Card>
          <DataTable columns={columns} rows={items} rowKey={(row) => row._id} />
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : "New inventory item"}
        subtitle="Pack sizes are configured per item and never assumed."
        width="max-w-4xl"
      >
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Name" required><input required className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Item code" hint={editing ? "Codes cannot be changed" : "Leave blank to generate"}>
              <input className={inputClass} disabled={Boolean(editing)} value={form.itemCode} onChange={(event) => setForm({ ...form, itemCode: event.target.value })} />
            </Field>
            <Field label="Barcode"><input className={inputClass} value={form.barcode} onChange={(event) => setForm({ ...form, barcode: event.target.value })} /></Field>
            <Field label="Category" required>
              <select required className={inputClass} value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
                <option value="">Select category</option>
                {topCategories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
              </select>
            </Field>
            <Field label="Subcategory">
              <select className={inputClass} value={form.subcategoryId} onChange={(event) => setForm({ ...form, subcategoryId: event.target.value })}>
                <option value="">None</option>
                {categories.filter((row) => String(row.parentId?._id || row.parentId) === String(form.categoryId)).map((row) => (
                  <option key={row._id} value={row._id}>{row.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Item type">
              <select className={inputClass} value={form.itemType} onChange={(event) => setForm({ ...form, itemType: event.target.value })}>
                {ITEM_TYPES.map((type) => <option key={type} value={type}>{titleCase(type)}</option>)}
              </select>
            </Field>
            <Field label="Brand"><input className={inputClass} value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} /></Field>
            <Field label="Preferred supplier">
              <select className={inputClass} value={form.preferredSupplierId} onChange={(event) => setForm({ ...form, preferredSupplierId: event.target.value })}>
                <option value="">None</option>
                {suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
              </select>
            </Field>
            <Field label="Description"><input className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
          </div>

          <SectionTitle>Units and conversion</SectionTitle>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Stock (issue) unit" required>
              <select className={inputClass} value={form.issueUnit} onChange={(event) => setForm({ ...form, issueUnit: event.target.value, unitOfMeasure: event.target.value })}>
                {UNITS.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </Field>
            <Field label="Purchase unit">
              <select className={inputClass} value={form.purchaseUnit} onChange={(event) => setForm({ ...form, purchaseUnit: event.target.value })}>
                {UNITS.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </Field>
            <Field label="Units per purchase unit" hint="e.g. 24 bottles in a carton">
              <input type="number" min="0.0001" step="0.01" className={inputClass} value={form.conversionFactor} onChange={(event) => setForm({ ...form, conversionFactor: event.target.value })} />
            </Field>
            <Field label="Unit of measure"><input className={inputClass} value={form.unitOfMeasure} onChange={(event) => setForm({ ...form, unitOfMeasure: event.target.value })} /></Field>
          </div>

          <SectionTitle>Stock controls</SectionTitle>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Cost per stock unit"><input type="number" min="0" step="0.01" className={inputClass} value={form.costPrice} onChange={(event) => setForm({ ...form, costPrice: event.target.value })} /></Field>
            <Field label="Selling price"><input type="number" min="0" step="0.01" className={inputClass} value={form.sellingPrice} onChange={(event) => setForm({ ...form, sellingPrice: event.target.value })} /></Field>
            <Field label="Reorder level"><input type="number" min="0" step="0.01" className={inputClass} value={form.reorderLevel} onChange={(event) => setForm({ ...form, reorderLevel: event.target.value })} /></Field>
            <Field label="Minimum stock"><input type="number" min="0" step="0.01" className={inputClass} value={form.minimumStock} onChange={(event) => setForm({ ...form, minimumStock: event.target.value })} /></Field>
            <Field label="Maximum stock"><input type="number" min="0" step="0.01" className={inputClass} value={form.maximumStock} onChange={(event) => setForm({ ...form, maximumStock: event.target.value })} /></Field>
            {!editing && (
              <>
                <Field label="Opening stock"><input type="number" min="0" step="0.01" className={inputClass} value={form.openingStock} onChange={(event) => setForm({ ...form, openingStock: event.target.value })} /></Field>
                <Field label="Opening store">
                  <select className={inputClass} value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}>
                    <option value="">Default store</option>
                    {stores.filter((store) => store.storeType === "STORE").map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
                  </select>
                </Field>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-slate-600">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.trackBatch} onChange={(event) => setForm({ ...form, trackBatch: event.target.checked })} /> Track batches</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.trackExpiry} onChange={(event) => setForm({ ...form, trackExpiry: event.target.checked })} /> Track expiry</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.trackSerialNumber} onChange={(event) => setForm({ ...form, trackSerialNumber: event.target.checked })} /> Track serial numbers</label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save item"}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detail) || detailLoading}
        onClose={() => setDetail(null)}
        title={detail?.item?.name || "Item stock"}
        subtitle={detail?.item ? `${detail.item.itemCode} · ${qty(detail.totals.quantity, detail.item.issueUnit)} on hand · ${money(detail.totals.value)}` : "Loading…"}
        width="max-w-4xl"
      >
        {detailLoading || !detail ? (
          <Spinner label="Loading stock" />
        ) : (
          <div className="space-y-5">
            <div>
              <SectionTitle>Stock by location</SectionTitle>
              <DataTable
                columns={[
                  { key: "store", label: "Location", render: (row) => `${row.storeId?.name || "—"}${row.storeId?.department ? ` · ${row.storeId.department}` : ""}` },
                  { key: "quantity", label: "On hand", align: "right", render: (row) => qty(row.quantity, detail.item.issueUnit) },
                  { key: "avgCost", label: "Avg cost", align: "right", render: (row) => money(row.avgCost) },
                  { key: "value", label: "Value", align: "right", render: (row) => money(row.totalValue) },
                ]}
                rows={detail.stock}
                empty="This item has no stock in any location."
              />
            </div>

            {detail.batches?.length > 0 && (
              <div>
                <SectionTitle>Batches</SectionTitle>
                <DataTable
                  columns={[
                    { key: "batchNumber", label: "Batch" },
                    { key: "storeId", label: "Store", render: (row) => row.storeId?.name },
                    { key: "remaining", label: "Remaining", align: "right", render: (row) => qty(row.quantityRemaining, detail.item.issueUnit) },
                    { key: "expiry", label: "Expiry", render: (row) => (row.expiryDate ? new Date(row.expiryDate).toLocaleDateString() : "—") },
                    { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
                  ]}
                  rows={detail.batches}
                />
              </div>
            )}

            <div>
              <SectionTitle>Recent ledger entries</SectionTitle>
              <DataTable
                columns={[
                  { key: "date", label: "When", render: (row) => dateTime(row.createdAt) },
                  { key: "type", label: "Type", render: (row) => <Badge tone={row.quantity < 0 ? "rose" : "emerald"}>{titleCase(row.type)}</Badge> },
                  { key: "reference", label: "Reference", render: (row) => row.referenceNumber || row.movementNumber },
                  { key: "store", label: "Location", render: (row) => row.storeId?.name },
                  { key: "quantity", label: "Change", align: "right", render: (row) => `${row.quantity > 0 ? "+" : ""}${qty(row.quantity, row.unit)}` },
                  { key: "balance", label: "Balance", align: "right", render: (row) => qty(row.newQuantity, detail.item.issueUnit) },
                ]}
                rows={detail.movements}
                empty="No movements recorded yet."
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
