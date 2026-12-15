import React, { useEffect, useMemo, useState } from "react";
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
  StatCard,
  Tabs,
  dateTime,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

const DEPARTMENTS = ["KITCHEN", "RESTAURANT", "BAR", "RECEPTION"];

const ROLE_DEPARTMENT = {
  KITCHEN_MANAGER: "KITCHEN",
  CHEF: "KITCHEN",
  BAR_MANAGER: "BAR",
  BARTENDER: "BAR",
  RESTAURANT_MANAGER: "RESTAURANT",
  WAITER: "RESTAURANT",
  RECEPTION_MANAGER: "RECEPTION",
  RECEPTIONIST: "RECEPTION",
};

const INTAKE_TYPES = [
  "ISSUE_IN",
  "RETURN_IN",
  "TRANSFER_IN",
  "OPENING_STOCK",
  "ADJUSTMENT",
  "STOCKTAKE",
];

const emptyIntake = { sourceStoreId: "", itemId: "", quantity: "", unit: "", notes: "" };
const emptyUsage = { itemId: "", quantity: "", unit: "", notes: "" };

export default function DepartmentInventory() {
  const { user, hasPermission } = useAuth();
  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user?.role);
  const ownDepartment = ROLE_DEPARTMENT[String(user?.role || "").toUpperCase()];
  const canSeeAll =
    isAdmin ||
    hasPermission("inventory.stores.view") ||
    hasPermission("inventory.dashboard.view");
  const departments = canSeeAll || !ownDepartment ? DEPARTMENTS : [ownDepartment];

  const [department, setDepartment] = useState(
    ownDepartment && !canSeeAll ? ownDepartment : "KITCHEN",
  );
  const [data, setData] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [items, setItems] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);
  const [intakeForm, setIntakeForm] = useState(emptyIntake);
  const [usageForm, setUsageForm] = useState(emptyUsage);

  const canManage =
    isAdmin ||
    hasPermission("inventory.departments.manage") ||
    hasPermission("inventory.stock.issue");

  const load = async () => {
    try {
      setLoading(true);
      const [inventory, history, itemRows, storeRows] = await Promise.all([
        inventoryService.getDepartmentInventory(department),
        inventoryService
          .getDepartmentLedger(department, { limit: 100 })
          .catch(() => ({ movements: [] })),
        inventoryService.getItems({ withStock: "false" }).catch(() => []),
        inventoryService.getStores().catch(() => []),
      ]);
      setData(inventory);
      setLedger(history?.movements || []);
      setItems(Array.isArray(itemRows) ? itemRows : []);
      const storeList = Array.isArray(storeRows) ? storeRows : [];
      setStores(storeList);
      setIntakeForm((current) => ({
        ...current,
        sourceStoreId:
          current.sourceStoreId ||
          storeList.find((store) => store.storeType === "STORE")?._id ||
          "",
      }));
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not load department inventory",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [department]);

  const stockRows = data?.stock || [];

  const usageItems = useMemo(
    () =>
      stockRows
        .filter((row) => row.itemId)
        .map((row) => ({
          _id: row.itemId._id,
          name: row.itemId.name,
          itemCode: row.itemId.itemCode,
          unit: row.itemId.issueUnit || row.itemId.unitOfMeasure,
          available: row.quantity,
        })),
    [stockRows],
  );

  const pickIntakeItem = (itemId) => {
    const item = items.find((row) => String(row._id) === String(itemId));
    setIntakeForm((current) => ({
      ...current,
      itemId,
      unit: item ? item.issueUnit || item.unitOfMeasure : "",
    }));
  };

  const pickUsageItem = (itemId) => {
    const item = usageItems.find((row) => String(row._id) === String(itemId));
    setUsageForm((current) => ({
      ...current,
      itemId,
      unit: item ? item.unit : "",
    }));
  };

  const submitIntake = async (event) => {
    event.preventDefault();
    if (!intakeForm.itemId) {
      toast.error("Select the item taken from the store");
      return;
    }
    if (!(Number(intakeForm.quantity) > 0)) {
      toast.error("Enter a quantity greater than zero");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.recordDepartmentIntake(department, {
        sourceStoreId: intakeForm.sourceStoreId || undefined,
        notes: intakeForm.notes,
        items: [
          {
            itemId: intakeForm.itemId,
            quantity: Number(intakeForm.quantity),
            unit: intakeForm.unit || undefined,
          },
        ],
      });
      toast.success("Intake recorded");
      setIntakeOpen(false);
      setIntakeForm({ ...emptyIntake, sourceStoreId: intakeForm.sourceStoreId });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not record intake");
    } finally {
      setSaving(false);
    }
  };

  const submitUsage = async (event) => {
    event.preventDefault();
    if (!usageForm.itemId) {
      toast.error("Select the item used");
      return;
    }
    if (!(Number(usageForm.quantity) > 0)) {
      toast.error("Enter a quantity greater than zero");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.recordDepartmentUsage(department, {
        notes: usageForm.notes,
        items: [
          {
            itemId: usageForm.itemId,
            quantity: Number(usageForm.quantity),
            unit: usageForm.unit || undefined,
          },
        ],
      });
      toast.success("Usage recorded");
      setUsageOpen(false);
      setUsageForm(emptyUsage);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not record usage");
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <Spinner label="Loading department inventory" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Department Inventory"
        subtitle="Each department holds its own stock. Record what it takes from the store and what it uses."
        icon="🏨"
        actions={
          <>
            {departments.length > 1 && (
              <Tabs
                tabs={departments.map((row) => ({
                  id: row,
                  label: titleCase(row),
                }))}
                active={department}
                onChange={setDepartment}
              />
            )}
            {canManage && (
              <>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setIntakeForm((current) => ({ ...current, notes: "" }));
                    setIntakeOpen(true);
                  }}
                >
                  + Record intake
                </Button>
                <Button
                  onClick={() => {
                    setUsageForm(emptyUsage);
                    setUsageOpen(true);
                  }}
                >
                  + Record usage
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatCard
          label="Items held"
          value={data?.totals?.items || 0}
          icon="📦"
          tone="blue"
          index={0}
        />
        <StatCard
          label="Quantity on hand"
          value={qty(data?.totals?.quantity || 0)}
          icon="⚖️"
          tone="violet"
          index={1}
        />
        <StatCard
          label="Stock value"
          value={money(data?.totals?.value || 0)}
          icon="💰"
          tone="emerald"
          index={2}
        />
        <StatCard
          label="Pending requests"
          value={data?.pendingRequests || 0}
          icon="📋"
          tone="amber"
          index={3}
        />
      </div>

      <Card className="mb-4">
        <div className="px-4 pt-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">
            {titleCase(department)} stock on hand
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Stock rises when the department records intake and falls when it
            records usage.
          </p>
        </div>
        <DataTable
          columns={[
            {
              key: "item",
              label: "Item",
              render: (row) => (
                <div>
                  <p className="font-semibold text-slate-800">
                    {row.itemId?.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {row.itemId?.itemCode}
                  </p>
                </div>
              ),
            },
            {
              key: "quantity",
              label: "On hand",
              align: "right",
              render: (row) =>
                qty(row.quantity, row.itemId?.issueUnit || row.itemId?.unitOfMeasure),
            },
            {
              key: "value",
              label: "Value",
              align: "right",
              render: (row) => money(row.totalValue),
            },
            {
              key: "status",
              label: "Status",
              align: "center",
              render: (row) => {
                const threshold = Number(
                  row.itemId?.reorderLevel || row.itemId?.minimumStock || 0,
                );
                const status =
                  Number(row.quantity) <= 0
                    ? "OUT_OF_STOCK"
                    : threshold > 0 && Number(row.quantity) <= threshold
                      ? "LOW_STOCK"
                      : "IN_STOCK";
                return <Badge tone={status === "IN_STOCK" ? "emerald" : status === "LOW_STOCK" ? "amber" : "rose"}>{titleCase(status)}</Badge>;
              },
            },
          ]}
          rows={stockRows}
          empty="Nothing has been taken into this department yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Card>
        <div className="px-4 pt-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">
            Intake and usage history
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Every line shows who recorded it and when.
          </p>
        </div>
        <DataTable
          columns={[
            {
              key: "when",
              label: "When",
              render: (row) => dateTime(row.createdAt),
            },
            {
              key: "item",
              label: "Item",
              render: (row) => row.itemId?.name || "—",
            },
            {
              key: "kind",
              label: "Type",
              render: (row) => {
                const intake = INTAKE_TYPES.includes(row.type);
                return (
                  <Badge tone={intake ? "emerald" : "rose"}>
                    {intake ? "Intake" : "Used"}
                  </Badge>
                );
              },
            },
            {
              key: "quantity",
              label: "Quantity",
              align: "right",
              render: (row) =>
                `${row.quantity > 0 ? "+" : ""}${qty(row.quantity, row.unit)}`,
            },
            {
              key: "reference",
              label: "Reference",
              render: (row) => row.referenceNumber || "—",
            },
            {
              key: "by",
              label: "Recorded by",
              render: (row) =>
                row.performedBy
                  ? `${row.performedBy.firstName || ""} ${row.performedBy.lastName || ""}`.trim()
                  : "—",
            },
          ]}
          rows={ledger}
          empty="No intake or usage has been recorded for this department yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal
        open={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        title={`Record intake · ${titleCase(department)}`}
        subtitle="Stock moves out of the store and into this department."
        width="max-w-2xl"
      >
        <form onSubmit={submitIntake} className="space-y-4">
          <Field label="Take from store" required>
            <select
              required
              className={inputClass}
              value={intakeForm.sourceStoreId}
              onChange={(event) =>
                setIntakeForm({ ...intakeForm, sourceStoreId: event.target.value })
              }
            >
              <option value="">Select store</option>
              {stores
                .filter((store) => store.storeType === "STORE")
                .map((store) => (
                  <option key={store._id} value={store._id}>
                    {store.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Item" required>
            <select
              required
              className={inputClass}
              value={intakeForm.itemId}
              onChange={(event) => pickIntakeItem(event.target.value)}
            >
              <option value="">Select item</option>
              {items.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} · {item.itemCode}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Quantity" required>
              <input
                required
                type="number"
                min="0.0001"
                step="0.0001"
                className={inputClass}
                value={intakeForm.quantity}
                onChange={(event) =>
                  setIntakeForm({ ...intakeForm, quantity: event.target.value })
                }
              />
            </Field>
            <Field label="Unit">
              <input
                className={inputClass}
                value={intakeForm.unit}
                onChange={(event) =>
                  setIntakeForm({ ...intakeForm, unit: event.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Notes">
            <textarea
              rows="2"
              className={inputClass}
              value={intakeForm.notes}
              onChange={(event) =>
                setIntakeForm({ ...intakeForm, notes: event.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIntakeOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save intake"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={usageOpen}
        onClose={() => setUsageOpen(false)}
        title={`Record usage · ${titleCase(department)}`}
        subtitle="Usage lowers the stock this department holds."
        width="max-w-2xl"
      >
        <form onSubmit={submitUsage} className="space-y-4">
          <Field label="Item used" required>
            <select
              required
              className={inputClass}
              value={usageForm.itemId}
              onChange={(event) => pickUsageItem(event.target.value)}
            >
              <option value="">Select item</option>
              {usageItems.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} · {qty(item.available, item.unit)} on hand
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Quantity used" required>
              <input
                required
                type="number"
                min="0.0001"
                step="0.0001"
                className={inputClass}
                value={usageForm.quantity}
                onChange={(event) =>
                  setUsageForm({ ...usageForm, quantity: event.target.value })
                }
              />
            </Field>
            <Field label="Unit">
              <input
                className={inputClass}
                value={usageForm.unit}
                onChange={(event) =>
                  setUsageForm({ ...usageForm, unit: event.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Notes">
            <textarea
              rows="2"
              className={inputClass}
              value={usageForm.notes}
              onChange={(event) =>
                setUsageForm({ ...usageForm, notes: event.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setUsageOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={saving}>
              {saving ? "Saving…" : "Save usage"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
