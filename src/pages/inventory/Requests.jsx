import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryService } from "../../services/inventory/inventory";
import { useAuth } from "../../context/AuthContext";
import {
  Button,
  Card,
  DataTable,
  Field,
  LineItemsEditor,
  Modal,
  PageHeader,
  Spinner,
  StatusBadge,
  inputClass,
  money,
  qty,
  titleCase,
} from "./ui";

const DEPARTMENTS = ["KITCHEN", "RESTAURANT", "BAR", "HOUSEKEEPING", "LAUNDRY", "MAINTENANCE", "RECEPTION", "ADMINISTRATION", "SECURITY", "OTHER"];

export default function InventoryRequests() {
  const { hasPermission } = useAuth();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [stores, setStores] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ department: "KITCHEN", sourceStoreId: "", purpose: "", requiredDate: "", notes: "", requestingEmployee: "", lines: [] });
  const [issue, setIssue] = useState(null);
  const [issueLines, setIssueLines] = useState([]);
  const [issueMeta, setIssueMeta] = useState({ receivedByEmployee: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await inventoryService.getRequests({ status: status || undefined });
      setRows(data?.requests || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load stock requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  useEffect(() => {
    Promise.all([
      inventoryService.getItems({ withStock: "false" }).catch(() => []),
      inventoryService.getStores().catch(() => []),
    ]).then(([itemRows, storeRows]) => {
      setItems(Array.isArray(itemRows) ? itemRows : []);
      const storeList = Array.isArray(storeRows) ? storeRows : [];
      setStores(storeList);
      setForm((current) => ({
        ...current,
        sourceStoreId: current.sourceStoreId || storeList.find((store) => store.storeType === "STORE")?._id || "",
      }));
    });
  }, []);

  const create = async (event) => {
    event.preventDefault();
    if (form.lines.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.createRequest({
        department: form.department,
        sourceStoreId: form.sourceStoreId,
        purpose: form.purpose,
        requiredDate: form.requiredDate || undefined,
        notes: form.notes,
        requestingEmployee: form.requestingEmployee,
        status: "SUBMITTED",
        items: form.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          unit: line.unit,
        })),
      });
      toast.success("Stock request submitted");
      setOpen(false);
      setForm({ ...form, lines: [], purpose: "", notes: "" });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not submit request");
    } finally {
      setSaving(false);
    }
  };

  const approve = async (row) => {
    try {
      await inventoryService.approveRequest(
        row._id,
        row.items.map((line) => ({
          itemId: line.itemId?._id || line.itemId,
          approvedQuantity: line.requestedQuantity,
        })),
      );
      toast.success("Request approved");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not approve request");
    }
  };

  const reject = async (row) => {
    const reason = window.prompt("Rejection reason");
    if (!reason) return;
    try {
      await inventoryService.rejectRequest(row._id, reason);
      toast.success("Request rejected");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not reject request");
    }
  };

  const openIssue = async (row) => {
    try {
      const data = await inventoryService.getRequest(row._id);
      const availability = new Map(
        (data.availability || []).map((entry) => [String(entry.itemId), entry.available]),
      );
      setIssue(data.request);
      setIssueMeta({ receivedByEmployee: data.request.requestingEmployee || "" });
      setIssueLines(
        data.request.items
          .map((line) => {
            const remaining = Math.max(0, Number(line.approvedQuantity) - Number(line.issuedQuantity));
            const available = availability.get(String(line.itemId?._id || line.itemId)) || 0;
            return {
              lineId: line._id,
              itemId: line.itemId?._id || line.itemId,
              name: line.name,
              unit: line.unit,
              approved: Number(line.approvedQuantity),
              issued: Number(line.issuedQuantity),
              remaining,
              available,
              issuedQuantity: Math.min(remaining, available),
            };
          })
          .filter((line) => line.remaining > 0),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not open request");
    }
  };

  const submitIssue = async (event) => {
    event.preventDefault();
    const lines = issueLines.filter((line) => Number(line.issuedQuantity) > 0);
    if (lines.length === 0) {
      toast.error("Enter at least one quantity to issue");
      return;
    }
    try {
      setSaving(true);
      await inventoryService.issueRequest(issue._id, {
        receivedByEmployee: issueMeta.receivedByEmployee,
        items: lines.map((line) => ({
          lineId: line.lineId,
          itemId: line.itemId,
          issuedQuantity: Number(line.issuedQuantity),
        })),
      });
      toast.success("Stock issued");
      setIssue(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not issue stock");
    } finally {
      setSaving(false);
    }
  };

  if (loading && rows.length === 0) return <Spinner label="Loading stock requests" />;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Stock Requests & Issuance"
        subtitle="Requested, approved and issued quantities are kept separate. Issuing can never exceed available stock."
        icon="📋"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {["SUBMITTED", "APPROVED", "PARTIALLY_ISSUED", "ISSUED", "REJECTED", "CANCELLED"].map((row) => (
                <option key={row} value={row}>{titleCase(row)}</option>
              ))}
            </select>
            {hasPermission("inventory.requests.create") && <Button onClick={() => setOpen(true)}>+ New request</Button>}
          </>
        }
      />

      <Card>
        <DataTable
          columns={[
            { key: "number", label: "Request", render: (row) => <div><p className="font-semibold">{row.requestNumber}</p><p className="text-[11px] text-slate-400">{titleCase(row.department)} · {row.sourceStoreId?.name}</p></div> },
            { key: "items", label: "Items", align: "right", render: (row) => row.items.length },
            { key: "requested", label: "Requested by", render: (row) => (row.requestedBy ? `${row.requestedBy.firstName} ${row.requestedBy.lastName}` : "—") },
            { key: "issued", label: "Issued", align: "right", render: (row) => qty(row.items.reduce((sum, line) => sum + Number(line.issuedQuantity || 0), 0)) },
            { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="flex justify-end gap-3">
                  {row.status === "SUBMITTED" && hasPermission("inventory.requests.approve") && (
                    <>
                      <button type="button" onClick={() => approve(row)} className="text-xs text-emerald-600 hover:underline">Approve</button>
                      <button type="button" onClick={() => reject(row)} className="text-xs text-rose-600 hover:underline">Reject</button>
                    </>
                  )}
                  {["APPROVED", "PARTIALLY_ISSUED"].includes(row.status) && hasPermission("inventory.stock.issue") && (
                    <button type="button" onClick={() => openIssue(row)} className="text-xs text-emerald-600 hover:underline">Issue</button>
                  )}
                </div>
              ),
            },
          ]}
          rows={rows}
          empty="No stock requests yet."
          rowKey={(row) => row._id}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New departmental stock request" width="max-w-3xl">
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Department" required>
              <select className={inputClass} value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}>
                {DEPARTMENTS.map((row) => <option key={row} value={row}>{titleCase(row)}</option>)}
              </select>
            </Field>
            <Field label="Source store" required>
              <select required className={inputClass} value={form.sourceStoreId} onChange={(event) => setForm({ ...form, sourceStoreId: event.target.value })}>
                <option value="">Select store</option>
                {stores.filter((store) => store.storeType === "STORE").map((store) => <option key={store._id} value={store._id}>{store.name}</option>)}
              </select>
            </Field>
            <Field label="Requesting employee"><input className={inputClass} value={form.requestingEmployee} onChange={(event) => setForm({ ...form, requestingEmployee: event.target.value })} /></Field>
            <Field label="Required date"><input type="date" className={inputClass} value={form.requiredDate} onChange={(event) => setForm({ ...form, requiredDate: event.target.value })} /></Field>
          </div>
          <Field label="Purpose"><input className={inputClass} value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })} /></Field>
          <LineItemsEditor items={form.lines} availableItems={items} onChange={(lines) => setForm({ ...form, lines })} />
          <Field label="Notes"><textarea rows="2" className={inputClass} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Submitting…" : "Submit request"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(issue)} onClose={() => setIssue(null)} title="Issue stock" subtitle={issue ? `${issue.requestNumber} · ${titleCase(issue.department)}` : ""} width="max-w-4xl">
        {issue && (
          <form onSubmit={submitIssue} className="space-y-4">
            <p className="text-xs text-slate-500">
              Issue up to the approved quantity. If stock is short, issue what is available and the remainder stays backordered.
            </p>
            <DataTable
              columns={[
                { key: "item", label: "Item", render: (row) => row.name },
                { key: "approved", label: "Approved", align: "right", render: (row) => qty(row.approved, row.unit) },
                { key: "issued", label: "Already issued", align: "right", render: (row) => qty(row.issued, row.unit) },
                { key: "available", label: "Available", align: "right", render: (row) => <span className={row.available <= 0 ? "text-rose-600 font-semibold" : ""}>{qty(row.available, row.unit)}</span> },
                {
                  key: "now",
                  label: "Issue now",
                  align: "right",
                  render: (row, index) => (
                    <input
                      type="number"
                      min="0"
                      max={Math.min(row.remaining, Math.max(row.available, 0))}
                      step="0.0001"
                      className={`${inputClass} w-28 text-right`}
                      value={row.issuedQuantity}
                      onChange={(event) =>
                        setIssueLines(
                          issueLines.map((line, rowIndex) =>
                            rowIndex === index
                              ? { ...line, issuedQuantity: event.target.value }
                              : line,
                          ),
                        )
                      }
                    />
                  ),
                },
              ]}
              rows={issueLines}
              empty="Every approved line has already been issued."
              rowKey={(row) => row.lineId}
            />
            <Field label="Received by (employee)">
              <input className={inputClass} value={issueMeta.receivedByEmployee} onChange={(event) => setIssueMeta({ receivedByEmployee: event.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="secondary" onClick={() => setIssue(null)}>Cancel</Button>
              <Button type="submit" variant="success" disabled={saving}>{saving ? "Issuing…" : "Confirm issue"}</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
