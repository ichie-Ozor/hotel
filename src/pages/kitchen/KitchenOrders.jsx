import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useParams } from "react-router-dom";
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineTrash,
} from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import { useKitchenSocket } from "../../utils/useKitchenSocket";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  PriorityBadge,
  StatusBadge,
  formatMinutes,
  inputClass,
} from "./ui";

const SOURCES = ["RESTAURANT", "ROOM_SERVICE", "BANQUET", "TAKEAWAY", "STAFF_MEAL", "OTHER"];
const STATUSES = ["NEW", "ACCEPTED", "PREPARING", "PAUSED", "READY", "COMPLETED", "CANCELLED", "REJECTED"];
const PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];

const emptyItem = (stationId = "") => ({
  name: "",
  quantity: 1,
  stationId,
  estimatedPreparationMinutes: 15,
  notes: "",
});

export default function KitchenOrders() {
  const { id: routeOrderId } = useParams();
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [stations, setStations] = useState([]);
  const [filters, setFilters] = useState({ status: "", sourceType: "", priority: "", search: "", page: 1 });
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({
    sourceType: "TAKEAWAY",
    priority: "NORMAL",
    tableNumber: "",
    roomNumber: "",
    eventName: "",
    expectedGuests: "",
    notes: "",
    items: [emptyItem()],
  });
  const refreshTimer = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });
      const result = await kitchenService.getOrders(params);
      setOrders(result.orders || []);
      setMeta({
        page: result.page,
        totalPages: result.totalPages,
        total: result.total,
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    kitchenService.getStations().then((data) => setStations(data || [])).catch(() => {});
  }, []);

  const { connected } = useKitchenSocket(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(load, 400);
  });

  useEffect(() => {
    const poll = setInterval(load, 30000);
    return () => clearInterval(poll);
  }, [load]);

  const openDetail = async (orderId) => {
    setDetailLoading(true);
    try {
      const data = await kitchenService.getOrder(orderId);
      setDetail(data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load order");
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    if (routeOrderId) openDetail(routeOrderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeOrderId]);

  const runAction = async (order, verb, reason) => {
    try {
      const call = {
        accept: () => kitchenService.acceptOrder(order._id),
        start: () => kitchenService.startOrder(order._id),
        pause: () => kitchenService.pauseOrder(order._id, reason),
        resume: () => kitchenService.resumeOrder(order._id),
        ready: () => kitchenService.readyOrder(order._id),
        complete: () => kitchenService.completeOrder(order._id),
        cancel: () => kitchenService.cancelOrder(order._id, reason),
        reject: () => kitchenService.rejectOrder(order._id, reason),
      }[verb];
      if (!call) return;
      const updated = await call();
      toast.success(`Order ${verb}ed`);
      setDetail((current) => (current ? { ...current, order: updated || current.order } : current));
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || `Could not ${verb} order`);
    }
  };

  const updateItem = async (orderId, itemId, status) => {
    try {
      const updated = await kitchenService.updateItemStatus(orderId, itemId, status);
      setDetail((current) => (current ? { ...current, order: updated || current.order } : current));
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update item");
    }
  };

  const reassign = async (orderId, itemId, stationId) => {
    try {
      await kitchenService.reassignItemStation(orderId, itemId, stationId);
      toast.success("Item routed to new station");
      openDetail(orderId);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not reassign station");
    }
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    const items = draft.items.filter((item) => item.name.trim());
    if (items.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    setCreating(true);
    try {
      await kitchenService.createOrder({
        sourceType: draft.sourceType,
        priority: draft.priority,
        tableNumber: draft.tableNumber || undefined,
        roomNumber: draft.roomNumber || undefined,
        eventName: draft.sourceType === "BANQUET" ? draft.eventName || undefined : undefined,
        expectedGuests:
          draft.sourceType === "BANQUET" && draft.expectedGuests
            ? Number(draft.expectedGuests)
            : undefined,
        notes: draft.notes || undefined,
        items: items.map((item) => ({
          name: item.name,
          quantity: Number(item.quantity) || 1,
          stationId: item.stationId || undefined,
          estimatedPreparationMinutes: Number(item.estimatedPreparationMinutes) || 15,
          notes: item.notes || undefined,
        })),
      });
      toast.success("Kitchen order created");
      setCreateOpen(false);
      setDraft({
        sourceType: "TAKEAWAY",
        priority: "NORMAL",
        tableNumber: "",
        roomNumber: "",
        eventName: "",
        expectedGuests: "",
        notes: "",
        items: [emptyItem()],
      });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create order");
    } finally {
      setCreating(false);
    }
  };

  const order = detail?.order;
  const events = detail?.events || [];

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Kitchen Orders"
        subtitle={`${meta.total || 0} tickets · live status across stations`}
        icon="📋"
        actions={
          <>
            <Badge tone={connected ? "emerald" : "amber"}>{connected ? "Live" : "Polling"}</Badge>
            <Button variant="secondary" onClick={load}>
              <HiOutlineRefresh className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <HiOutlinePlus className="w-4 h-4" /> New order
            </Button>
          </>
        }
      />

      <Card className="p-3 mb-4 flex flex-col lg:flex-row gap-2">
        <input
          className={inputClass}
          placeholder="Search order number, table, room, event…"
          value={filters.search}
          onChange={(event) => setFilters({ ...filters, search: event.target.value, page: 1 })}
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <select
            className={inputClass}
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value, page: 1 })}
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <select
            className={inputClass}
            value={filters.sourceType}
            onChange={(event) => setFilters({ ...filters, sourceType: event.target.value, page: 1 })}
          >
            <option value="">All sources</option>
            {SOURCES.map((source) => (
              <option key={source} value={source}>{source.replace(/_/g, " ")}</option>
            ))}
          </select>
          <select
            className={inputClass}
            value={filters.priority}
            onChange={(event) => setFilters({ ...filters, priority: event.target.value, page: 1 })}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
      </Card>

      {loading && orders.length === 0 ? (
        <EmptyState icon="⏳" title="Loading orders…" />
      ) : orders.length === 0 ? (
        <Card>
          <EmptyState icon="📋" title="No kitchen orders found" message="Orders sent from Restaurant, Room Service or Banquet will appear here." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-center">Items</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Prep</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((row, index) => (
                  <motion.tr
                    key={row._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.02 }}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{row.kitchenOrderNumber}</p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(row.orderTime).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {(row.sourceType || "").replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.tableNumber || row.tableId
                        ? `Table ${row.tableNumber || row.tableId}`
                        : row.roomNumber || row.roomId
                          ? `Room ${row.roomNumber || row.roomId}`
                          : row.eventName || "—"}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">{row.items?.length || 0}</td>
                    <td className="px-4 py-3"><PriorityBadge priority={row.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                    <td className="px-4 py-3 text-slate-500">
                      {formatMinutes(row.actualPreparationMinutes || row.estimatedPreparationMinutes)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="secondary" onClick={() => openDetail(row._id)}>View</Button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            <span>Page {meta.page} of {meta.totalPages}</span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={meta.page <= 1}
                onClick={() => setFilters({ ...filters, page: meta.page - 1 })}
              >
                <HiOutlineChevronLeft className="w-4 h-4" /> Prev
              </Button>
              <Button
                variant="secondary"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setFilters({ ...filters, page: meta.page + 1 })}
              >
                Next <HiOutlineChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(detail) || detailLoading}
        onClose={() => setDetail(null)}
        title={order?.kitchenOrderNumber || "Order"}
        subtitle={order ? `${order.sourceType.replace(/_/g, " ")} · ${new Date(order.orderTime).toLocaleString()}` : "Loading…"}
        width="max-w-3xl"
      >
        {detailLoading && !order ? (
          <p className="text-sm text-slate-500">Loading order…</p>
        ) : order ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={order.status} />
              <PriorityBadge priority={order.priority} />
              <Badge tone="slate">{order.items?.length || 0} items</Badge>
              {order.estimatedPreparationMinutes && (
                <Badge tone="blue">est {formatMinutes(order.estimatedPreparationMinutes)}</Badge>
              )}
              {order.actualPreparationMinutes != null && (
                <Badge tone="emerald">actual {formatMinutes(order.actualPreparationMinutes)}</Badge>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Button variant="success" onClick={() => runAction(order, "accept")} disabled={order.status !== "NEW"}>Accept</Button>
              <Button onClick={() => runAction(order, "start")} disabled={!["ACCEPTED"].includes(order.status)}>Start</Button>
              <Button
                variant="secondary"
                onClick={() => runAction(order, "pause")}
                disabled={order.status !== "PREPARING"}
              >
                Pause
              </Button>
              <Button variant="success" onClick={() => runAction(order, "ready")} disabled={!["PREPARING", "PAUSED"].includes(order.status)}>Ready</Button>
              <Button variant="secondary" onClick={() => runAction(order, "complete")} disabled={order.status !== "READY"}>Complete</Button>
              <Button
                variant="danger"
                onClick={() =>
                  window.confirm("Cancel this order?") &&
                  runAction(order, "cancel", window.prompt("Reason?") || "Cancelled")
                }
                disabled={["COMPLETED", "CANCELLED", "REJECTED"].includes(order.status)}
              >
                Cancel
              </Button>
            </div>

            <div className="space-y-2">
              {order.items?.map((item) => (
                <div key={item._id} className="border border-slate-200 rounded-lg p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {item.quantity}× {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.stationId?.name || "Unassigned station"} · {item.status}
                        {item.modifiers?.length ? ` · ${item.modifiers.join(", ")}` : ""}
                      </p>
                      {item.notes && <p className="text-[11px] italic text-amber-700">“{item.notes}”</p>}
                      {item.recipeSnapshot?.length > 0 && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          Recipe: {item.recipeSnapshot.map((line) => `${line.quantity}${line.unit} ${line.name}`).join(", ")}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge tone={item.stockDeducted ? "emerald" : "slate"}>
                        {item.stockDeducted ? "stock deducted" : item.recipeSnapshot?.length ? "stock pending" : "no recipe"}
                      </Badge>
                      <Badge tone={item.qualityCheck?.status === "FAILED" ? "rose" : item.qualityCheck?.status === "PASSED" ? "emerald" : "slate"}>
                        QC {item.qualityCheck?.status || "—"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {["ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"].map((status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={item.status === status}
                        onClick={() => updateItem(order._id, item._id, status)}
                        className="px-2 py-1 text-[11px] rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                      >
                        {status}
                      </button>
                    ))}
                    <select
                      className="px-2 py-1 text-[11px] rounded-md border border-slate-200 bg-white"
                      value={item.stationId?._id || item.stationId || ""}
                      onChange={(event) => reassign(order._id, item._id, event.target.value)}
                    >
                      <option value="">Reassign station…</option>
                      {stations.map((station) => (
                        <option key={station._id} value={station._id}>{station.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {order.specialInstructions && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-800">
                📝 {order.specialInstructions}
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Timeline</h4>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {events.map((event) => (
                  <div key={event._id} className="flex gap-2 text-xs">
                    <span className="mt-1 w-1.5 h-1.5 rounded-full bg-primary-500 shrink-0" />
                    <div>
                      <p className="font-medium text-slate-700">{event.eventType.replace(/_/g, " ")}</p>
                      <p className="text-slate-400">
                        {new Date(event.timestamp).toLocaleString()} · {event.userId?.firstName || "System"}
                      </p>
                    </div>
                  </div>
                ))}
                {events.length === 0 && <p className="text-xs text-slate-400">No events recorded.</p>}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create kitchen order"
        subtitle="For takeaway, staff meals, banquet prep or other departments"
        width="max-w-3xl"
      >
        <form onSubmit={submitOrder} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Source" required>
              <select
                className={inputClass}
                value={draft.sourceType}
                onChange={(event) => setDraft({ ...draft, sourceType: event.target.value })}
              >
                {SOURCES.filter((source) => source !== "RESTAURANT").map((source) => (
                  <option key={source} value={source}>{source.replace(/_/g, " ")}</option>
                ))}
              </select>
            </Field>
            <Field label="Priority">
              <select
                className={inputClass}
                value={draft.priority}
                onChange={(event) => setDraft({ ...draft, priority: event.target.value })}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </Field>
            <Field label="Table">
              <input
                className={inputClass}
                value={draft.tableNumber}
                onChange={(event) => setDraft({ ...draft, tableNumber: event.target.value })}
                placeholder="Optional"
              />
            </Field>
            <Field label="Room">
              <input
                className={inputClass}
                value={draft.roomNumber}
                onChange={(event) => setDraft({ ...draft, roomNumber: event.target.value })}
                placeholder="Optional"
              />
            </Field>
          </div>

          {draft.sourceType === "BANQUET" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Event name">
                <input
                  className={inputClass}
                  value={draft.eventName}
                  onChange={(event) => setDraft({ ...draft, eventName: event.target.value })}
                  placeholder="e.g. Ayo wedding reception"
                />
              </Field>
              <Field label="Expected guests">
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={draft.expectedGuests}
                  onChange={(event) => setDraft({ ...draft, expectedGuests: event.target.value })}
                />
              </Field>
            </div>
          )}

          <Field label="Special instructions">
            <textarea
              rows={2}
              className={inputClass}
              value={draft.notes}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            />
          </Field>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600">Items</span>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDraft({ ...draft, items: [...draft.items, emptyItem()] })}
              >
                <HiOutlinePlus className="w-4 h-4" /> Add item
              </Button>
            </div>
            <div className="space-y-2">
              {draft.items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end border border-slate-200 rounded-lg p-2">
                  <input
                    className={`${inputClass} col-span-12 sm:col-span-4`}
                    placeholder="Item name"
                    value={item.name}
                    onChange={(event) => {
                      const items = [...draft.items];
                      items[index] = { ...item, name: event.target.value };
                      setDraft({ ...draft, items });
                    }}
                  />
                  <input
                    type="number"
                    min="1"
                    className={`${inputClass} col-span-3 sm:col-span-1`}
                    value={item.quantity}
                    onChange={(event) => {
                      const items = [...draft.items];
                      items[index] = { ...item, quantity: event.target.value };
                      setDraft({ ...draft, items });
                    }}
                  />
                  <select
                    className={`${inputClass} col-span-6 sm:col-span-3`}
                    value={item.stationId}
                    onChange={(event) => {
                      const items = [...draft.items];
                      items[index] = { ...item, stationId: event.target.value };
                      setDraft({ ...draft, items });
                    }}
                  >
                    <option value="">Auto station</option>
                    {stations.map((station) => (
                      <option key={station._id} value={station._id}>{station.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    className={`${inputClass} col-span-3 sm:col-span-1`}
                    title="Prep minutes"
                    value={item.estimatedPreparationMinutes}
                    onChange={(event) => {
                      const items = [...draft.items];
                      items[index] = { ...item, estimatedPreparationMinutes: event.target.value };
                      setDraft({ ...draft, items });
                    }}
                  />
                  <input
                    className={`${inputClass} col-span-9 sm:col-span-2`}
                    placeholder="Notes"
                    value={item.notes}
                    onChange={(event) => {
                      const items = [...draft.items];
                      items[index] = { ...item, notes: event.target.value };
                      setDraft({ ...draft, items });
                    }}
                  />
                  <button
                    type="button"
                    className="col-span-3 sm:col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        items: draft.items.filter((_, i) => i !== index),
                      })
                    }
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={creating}>{creating ? "Creating…" : "Create order"}</Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
