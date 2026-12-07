import React, { useEffect, useState } from "react";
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
  Spinner,
  StatCard,
  StatusBadge,
  Tabs,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

const emptyStore = {
  name: "",
  code: "",
  storeType: "STORE",
  department: "",
  location: "",
  description: "",
  managerId: "",
  isDefault: false,
};

const DEPARTMENTS = [
  "KITCHEN",
  "RESTAURANT",
  "BAR",
  "HOUSEKEEPING",
  "LAUNDRY",
  "MAINTENANCE",
  "RECEPTION",
  "ADMINISTRATION",
  "SECURITY",
  "OTHER",
];

export default function InventoryStores() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState("locations");
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState("");
  const [stock, setStock] = useState(null);
  const [department, setDepartment] = useState("KITCHEN");
  const [departmentData, setDepartmentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyStore);

  const load = async () => {
    try {
      setLoading(true);
      const rows = await inventoryService.getStores();
      const list = Array.isArray(rows) ? rows : [];
      setStores(list);
      if (!selectedStore && list.length > 0) {
        setSelectedStore(list.find((row) => row.storeType === "STORE")?._id || list[0]._id);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load stores");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selectedStore) return;
    inventoryService
      .getStoreStock(selectedStore)
      .then(setStock)
      .catch((error) => toast.error(error.response?.data?.message || "Could not load store stock"));
  }, [selectedStore]);

  useEffect(() => {
    if (tab !== "departments") return;
    inventoryService
      .getDepartmentInventory(department)
      .then(setDepartmentData)
      .catch((error) => toast.error(error.response?.data?.message || "Could not load department stock"));
  }, [tab, department]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyStore);
    setOpen(true);
  };

  const openEdit = (store) => {
    setEditing(store);
    setForm({
      name: store.name || "",
      code: store.code || "",
      storeType: store.storeType || "STORE",
      department: store.department || "",
      location: store.location || "",
      description: store.description || "",
      managerId: store.managerId?._id || "",
      isDefault: Boolean(store.isDefault),
    });
    setOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      if (editing) {
        await inventoryService.updateStore(editing._id, form);
        toast.success("Store updated");
      } else {
        await inventoryService.createStore(form);
        toast.success("Store created");
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save store");
    }
  };

  if (loading) return <Spinner label="Loading stores" />;

  const storesOnly = stores.filter((row) => row.storeType === "STORE");
  const departmentsOnly = stores.filter((row) => row.storeType === "DEPARTMENT");

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Stores & Warehouses"
        subtitle="Each location keeps its own stock balance. Department stock is never merged with store stock."
        icon="🏬"
        actions={
          <>
            <Tabs
              tabs={[
                { id: "locations", label: "Locations" },
                { id: "stock", label: "Store stock" },
                { id: "departments", label: "Department stock" },
              ]}
              active={tab}
              onChange={setTab}
            />
            {hasPermission("inventory.stores.manage") && <Button onClick={openCreate}>+ New location</Button>}
          </>
        }
      />

      {tab === "locations" && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <StatCard label="Stores" value={storesOnly.length} icon="🏬" tone="blue" index={0} />
            <StatCard label="Departments" value={departmentsOnly.length} icon="🏨" tone="violet" index={1} />
            <StatCard
              label="Stock value"
              value={money(stores.reduce((sum, row) => sum + Number(row.totals?.value || 0), 0))}
              icon="💰"
              tone="emerald"
              index={2}
            />
            <StatCard
              label="Items tracked"
              value={stores.reduce((sum, row) => sum + Number(row.totals?.items || 0), 0)}
              icon="📦"
              tone="amber"
              index={3}
            />
          </div>

          <Card>
            <DataTable
              columns={[
                {
                  key: "name",
                  label: "Location",
                  render: (row) => (
                    <div>
                      <p className="font-semibold text-slate-800">{row.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {row.code} · {row.location || "No physical location"} {row.isDefault ? "· default" : ""}
                      </p>
                    </div>
                  ),
                },
                { key: "type", label: "Type", render: (row) => <Badge tone={row.storeType === "DEPARTMENT" ? "violet" : "blue"}>{titleCase(row.storeType)}</Badge> },
                { key: "department", label: "Department", render: (row) => row.department || "—" },
                { key: "manager", label: "Manager", render: (row) => (row.managerId ? `${row.managerId.firstName} ${row.managerId.lastName}` : "—") },
                { key: "items", label: "Items", align: "right", render: (row) => row.totals?.items || 0 },
                { key: "value", label: "Value", align: "right", render: (row) => money(row.totals?.value) },
                { key: "status", label: "Status", align: "center", render: (row) => <Badge tone={row.isActive ? "emerald" : "slate"}>{row.isActive ? "Active" : "Inactive"}</Badge> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) =>
                    hasPermission("inventory.stores.manage") && (
                      <button type="button" onClick={() => openEdit(row)} className="text-xs text-emerald-600 hover:underline">Edit</button>
                    ),
                },
              ]}
              rows={stores}
              empty="No locations yet."
            />
          </Card>
        </>
      )}

      {tab === "stock" && (
        <>
          <Card className="p-3 mb-4">
            <select className={inputClass} value={selectedStore} onChange={(event) => setSelectedStore(event.target.value)}>
              {stores.map((store) => (
                <option key={store._id} value={store._id}>
                  {store.name} ({store.code})
                </option>
              ))}
            </select>
          </Card>
          {!stock ? (
            <Spinner label="Loading store stock" />
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <StatCard label="Items" value={stock.totals.items} icon="📦" tone="blue" index={0} />
                <StatCard label="Low stock" value={stock.totals.lowStock} icon="⚠️" tone="amber" index={1} />
                <StatCard label="Out of stock" value={stock.totals.outOfStock} icon="🚫" tone="rose" index={2} />
                <StatCard label="Value" value={money(stock.totals.value)} icon="💰" tone="emerald" index={3} />
              </div>
              <Card>
                <DataTable
                  columns={[
                    { key: "item", label: "Item", render: (row) => <div><p className="font-semibold text-slate-800">{row.item.name}</p><p className="text-[11px] text-slate-400">{row.item.itemCode} · {row.item.categoryId?.name}</p></div> },
                    { key: "quantity", label: "On hand", align: "right", render: (row) => qty(row.quantity, row.unit) },
                    { key: "avgCost", label: "Avg cost", align: "right", render: (row) => money(row.avgCost) },
                    { key: "value", label: "Value", align: "right", render: (row) => money(row.totalValue) },
                    { key: "status", label: "Status", align: "center", render: (row) => <StatusBadge status={row.status} /> },
                  ]}
                  rows={stock.rows}
                  empty="No stock balances in this location yet."
                />
              </Card>
            </>
          )}
        </>
      )}

      {tab === "departments" && (
        <>
          <Card className="p-3 mb-4">
            <select className={inputClass} value={department} onChange={(event) => setDepartment(event.target.value)}>
              {DEPARTMENTS.map((row) => <option key={row} value={row}>{titleCase(row)}</option>)}
            </select>
          </Card>
          {!departmentData ? (
            <Spinner label="Loading department inventory" />
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <StatCard label="Items held" value={departmentData.totals.items} icon="📦" tone="blue" index={0} />
                <StatCard label="Quantity" value={qty(departmentData.totals.quantity)} icon="⚖️" tone="violet" index={1} />
                <StatCard label="Value" value={money(departmentData.totals.value)} icon="💰" tone="emerald" index={2} />
                <StatCard label="Pending requests" value={departmentData.pendingRequests} icon="📋" tone="amber" index={3} />
              </div>
              <Card className="mb-4">
                <DataTable
                  columns={[
                    { key: "item", label: "Issued item", render: (row) => <span className="font-medium">{row.itemId?.name}</span> },
                    { key: "quantity", label: "Current department stock", align: "right", render: (row) => qty(row.quantity, row.itemId?.issueUnit) },
                    { key: "value", label: "Value", align: "right", render: (row) => money(row.totalValue) },
                  ]}
                  rows={departmentData.stock}
                  empty="Nothing has been issued to this department yet."
                />
              </Card>
              <Card className="p-4">
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600 mb-3">Recent department transactions</h3>
                <DataTable
                  columns={[
                    { key: "date", label: "When", render: (row) => new Date(row.createdAt).toLocaleString() },
                    { key: "item", label: "Item", render: (row) => row.itemId?.name },
                    { key: "type", label: "Type", render: (row) => <Badge tone={row.quantity < 0 ? "rose" : "emerald"}>{titleCase(row.type)}</Badge> },
                    { key: "quantity", label: "Change", align: "right", render: (row) => `${row.quantity > 0 ? "+" : ""}${qty(row.quantity, row.unit)}` },
                  ]}
                  rows={departmentData.recentMovements}
                  empty="No transactions yet."
                />
              </Card>
            </>
          )}
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.name}` : "New store or department"} width="max-w-2xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Name" required><input required className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Code" required><input required className={inputClass} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} disabled={Boolean(editing)} /></Field>
            <Field label="Type">
              <select className={inputClass} value={form.storeType} onChange={(event) => setForm({ ...form, storeType: event.target.value })} disabled={Boolean(editing)}>
                <option value="STORE">Store / warehouse</option>
                <option value="DEPARTMENT">Department</option>
              </select>
            </Field>
            {form.storeType === "DEPARTMENT" && (
              <Field label="Department">
                <select className={inputClass} value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}>
                  <option value="">Select</option>
                  {DEPARTMENTS.map((row) => <option key={row} value={row}>{titleCase(row)}</option>)}
                </select>
              </Field>
            )}
            <Field label="Physical location"><input className={inputClass} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></Field>
            <Field label="Description"><input className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
          </div>
          {form.storeType === "STORE" && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={form.isDefault} onChange={(event) => setForm({ ...form, isDefault: event.target.checked })} />
              Make this the default receiving store
            </label>
          )}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save location</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
