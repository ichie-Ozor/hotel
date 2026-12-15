import React, { useState, useEffect } from "react";
import { orderService, tableService } from "../../../services/restaurantService";
import { useAuth } from "../../../context/AuthContext";
import StatusBadge from "./statusBadge";
import { X } from "lucide-react";
import toast from "react-hot-toast";

const PAYMENT_METHODS = ["CASH", "POS", "TRANSFER", "CARD", "ROOM_CHARGE", "OTHER"];

const money = (value) => `₦${Number(value || 0).toLocaleString()}`;

export default function OrderDetailPanel({ orderId, onClose, onChanged }) {
  const [order, setOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const { hasPermission } = useAuth();
  const can = (permission) => hasPermission(permission);

  const [paymentForm, setPaymentForm] = useState({
    paymentMethod: "CASH",
    amount: "",
    reference: "",
    stayId: "",
  });
  const [discountForm, setDiscountForm] = useState({
    type: "PERCENTAGE",
    value: "",
    reason: "",
  });
  const [targetTableId, setTargetTableId] = useState("");

  const load = async () => {
    try {
      const [detail, paymentData, tableData] = await Promise.all([
        orderService.getOrder(orderId),
        // Payments and tables are hidden from roles that cannot read them.
        can("restaurant.payments.view")
          ? orderService.getPayments(orderId)
          : Promise.resolve(null),
        can("restaurant.tables.view")
          ? tableService.getTables()
          : Promise.resolve([]),
      ]);
      setOrder(detail);
      setPayments(paymentData?.payments || []);
      setTables(tableData || []);
      setPaymentForm((prev) => ({
        ...prev,
        amount: detail.balanceAmount > 0 ? String(detail.balanceAmount) : "",
      }));
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to load the order details",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [orderId]);

  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      await action();
      await load();
      onChanged?.();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Action failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading)
    return (
      <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 text-white">
        Loading order...
      </div>
    );

  if (!order) return null;

  const hasDraftItems = order.items.some((item) => item.itemStatus === "DRAFT");
  const isFinal = ["PAID", "CLOSED", "CANCELLED"].includes(order.orderStatus);
  const availableTables = tables.filter(
    (table) =>
      table._id !== order.tableId?._id &&
      ["AVAILABLE", "CLEANING"].includes(table.status),
  );

  const handlePay = (event) => {
    event.preventDefault();
    const payload = {
      paymentMethod: paymentForm.paymentMethod,
      amount: Number(paymentForm.amount),
    };
    if (paymentForm.reference) payload.reference = paymentForm.reference;
    if (paymentForm.paymentMethod === "ROOM_CHARGE") {
      payload.stayId = paymentForm.stayId;
    }
    run(
      () => orderService.payOrder(order._id, payload),
      "Payment recorded successfully",
    );
  };

  const handleDiscount = (event) => {
    event.preventDefault();
    run(
      () =>
        orderService.applyDiscount(order._id, {
          type: discountForm.type,
          value: Number(discountForm.value),
          reason: discountForm.reason,
        }),
      "Discount applied",
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex justify-end z-50">
      <div className="bg-white w-full max-w-2xl h-full overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between z-10">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              {order.restaurantOrderNumber}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <StatusBadge status={order.orderStatus} type="order" />
              <StatusBadge status={order.paymentStatus} type="payment" />
              <span className="text-xs text-slate-500">{order.orderType}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-slate-500 text-xs">Table</p>
              <p className="font-medium text-slate-800">
                {order.tableId?.tableNumber || "—"}
                {order.tableId?.section && (
                  <span className="text-slate-500">
                    {" "}
                    · {order.tableId.section}
                  </span>
                )}
              </p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-slate-500 text-xs">Customer</p>
              <p className="font-medium text-slate-800">
                {order.customerName || "Walk-in"}
              </p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-slate-500 text-xs">Created</p>
              <p className="font-medium text-slate-800">
                {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-slate-500 text-xs">Balance</p>
              <p className="font-medium text-rose-600">
                {money(order.balanceAmount)}
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-slate-700 mb-2">Items</h4>
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
              {order.items.map((item) => (
                <div
                  key={item._id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">
                      {item.quantity} × {item.name}
                    </p>
                    {item.modifierSnapshots?.length > 0 && (
                      <p className="text-xs text-slate-500">
                        {item.modifierSnapshots
                          .map((modifier) => modifier.name)
                          .join(", ")}
                      </p>
                    )}
                    {item.specialInstructions && (
                      <p className="text-xs text-amber-600">
                        {item.specialInstructions}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-slate-500">
                      {item.itemStatus}
                    </span>
                    <span className="font-semibold">
                      {money(item.lineTotal)}
                    </span>
                    {!isFinal && ["SENT", "READY"].includes(item.itemStatus) && (
                      <button
                        disabled={busy || !can("restaurant.orders.update")}
                        title={
                          can("restaurant.orders.update")
                            ? undefined
                            : "Your role cannot change order items"
                        }
                        onClick={() =>
                          run(
                            () =>
                              orderService.updateItemStatus(
                                order._id,
                                item._id,
                                "SERVED",
                              ),
                            "Item marked served",
                          )
                        }
                        className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        Serve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg p-4 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span>{money(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Service charge</span>
              <span>{money(order.serviceChargeAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Tax</span>
              <span>{money(order.taxAmount)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{money(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold pt-1 border-t border-slate-200">
              <span>Total</span>
              <span>{money(order.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Paid</span>
              <span>{money(order.amountPaid)}</span>
            </div>
            <div className="flex justify-between font-semibold text-rose-600">
              <span>Balance</span>
              <span>{money(order.balanceAmount)}</span>
            </div>
          </div>

          {!isFinal && (
            <div className="flex flex-wrap gap-2">
              {hasDraftItems && (
                <button
                  disabled={busy || !can("restaurant.orders.sendToKitchen")}
                  title={
                    can("restaurant.orders.sendToKitchen")
                      ? undefined
                      : "Your role cannot send orders to the kitchen"
                  }
                  onClick={() =>
                    run(
                      () => orderService.sendToKitchen(order._id),
                      "Order sent to kitchen",
                    )
                  }
                  className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-medium"
                >
                  Send to kitchen
                </button>
              )}
              <button
                disabled={busy || !can("restaurant.orders.update")}
                title={
                  can("restaurant.orders.update")
                    ? undefined
                    : "Your role cannot request the bill"
                }
                onClick={() =>
                  run(
                    () => orderService.requestBill(order._id),
                    "Bill requested",
                  )
                }
                className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-700 text-sm font-medium"
              >
                Request bill
              </button>
              <button
                disabled={busy || !can("restaurant.orders.cancel")}
                title={
                  can("restaurant.orders.cancel")
                    ? undefined
                    : "Your role cannot cancel orders"
                }
                onClick={() => {
                  const reason = window.prompt(
                    "Reason for cancelling this order?",
                    "Guest cancelled",
                  );
                  if (reason === null) return;
                  run(
                    () => orderService.cancelOrder(order._id, { reason }),
                    "Order cancelled",
                  );
                }}
                className="px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed text-rose-700 text-sm font-medium"
              >
                Cancel order
              </button>
              {order.balanceAmount <= 0 && (
                <button
                  disabled={busy || !can("restaurant.orders.close")}
                  title={
                    can("restaurant.orders.close")
                      ? undefined
                      : "Your role cannot close orders"
                  }
                  onClick={() =>
                    run(() => orderService.closeOrder(order._id), "Order closed")
                  }
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-medium"
                >
                  Close order
                </button>
              )}
            </div>
          )}

          {order.orderType === "DINE_IN" && !isFinal && (
            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <h4 className="font-semibold text-slate-700">Transfer table</h4>
              <div className="flex gap-2">
                <select
                  value={targetTableId}
                  onChange={(e) => setTargetTableId(e.target.value)}
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select an available table</option>
                  {availableTables.map((table) => (
                    <option key={table._id} value={table._id}>
                      {table.tableNumber} · {table.section} ({table.status})
                    </option>
                  ))}
                </select>
                <button
                  disabled={busy || !targetTableId || !can("restaurant.orders.transfer")}
                  title={
                    can("restaurant.orders.transfer")
                      ? undefined
                      : "Your role cannot move an order to another table"
                  }
                  onClick={() =>
                    run(
                      () =>
                        orderService.transferTable(order._id, {
                          tableId: targetTableId,
                        }),
                      "Order transferred",
                    )
                  }
                  className="px-3 py-2 rounded-lg bg-slate-800 text-white text-sm disabled:opacity-50"
                >
                  Transfer
                </button>
              </div>
            </div>
          )}

          {!isFinal && (
            <form
              onSubmit={handleDiscount}
              className="border border-slate-200 rounded-lg p-4 space-y-2"
            >
              <h4 className="font-semibold text-slate-700">Apply discount</h4>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={discountForm.type}
                  onChange={(e) =>
                    setDiscountForm({ ...discountForm, type: e.target.value })
                  }
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="FIXED">Fixed amount</option>
                </select>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountForm.value}
                  onChange={(e) =>
                    setDiscountForm({ ...discountForm, value: e.target.value })
                  }
                  placeholder="Value"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  value={discountForm.reason}
                  onChange={(e) =>
                    setDiscountForm({ ...discountForm, reason: e.target.value })
                  }
                  placeholder="Reason"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy || !can("restaurant.orders.discount")}
                title={
                  can("restaurant.orders.discount")
                    ? undefined
                    : "Your role cannot give discounts"
                }
                className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-medium"
              >
                Apply discount
              </button>
            </form>
          )}

          {order.balanceAmount > 0 && order.orderStatus !== "CANCELLED" && (
            <form
              onSubmit={handlePay}
              className="border border-slate-200 rounded-lg p-4 space-y-3"
            >
              <h4 className="font-semibold text-slate-700">Take payment</h4>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      paymentMethod: e.target.value,
                    })
                  }
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, amount: e.target.value })
                  }
                  placeholder="Amount"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  value={paymentForm.reference}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      reference: e.target.value,
                    })
                  }
                  placeholder="Reference (optional)"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                {paymentForm.paymentMethod === "ROOM_CHARGE" && (
                  <input
                    value={paymentForm.stayId}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        stayId: e.target.value,
                      })
                    }
                    placeholder="Stay ID (folio)"
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                )}
              </div>
              <button
                type="submit"
                disabled={busy || !can("restaurant.payments.create")}
                title={
                  can("restaurant.payments.create")
                    ? undefined
                    : "Your role cannot take payments"
                }
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold"
              >
                Record payment
              </button>
            </form>
          )}

          {payments.length > 0 && (
            <div>
              <h4 className="font-semibold text-slate-700 mb-2">Payments</h4>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                {payments.map((payment) => (
                  <div
                    key={payment._id}
                    className="px-4 py-3 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800">
                        {money(payment.amount)} ·{" "}
                        {payment.paymentMethod.replaceAll("_", " ")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {payment.receiptNumber} ·{" "}
                        {new Date(payment.createdAt).toLocaleString()} ·{" "}
                        {payment.status}
                      </p>
                    </div>
                    {payment.status === "SUCCESS" && (
                      <button
                        disabled={busy || !can("restaurant.payments.reverse")}
                        title={
                          can("restaurant.payments.reverse")
                            ? undefined
                            : "Your role cannot reverse payments"
                        }
                        onClick={() => {
                          const reason = window.prompt(
                            "Reason for reversing this payment?",
                            "Refund",
                          );
                          if (reason === null) return;
                          run(
                            () =>
                              orderService.reversePayment(payment._id, {
                                reason,
                              }),
                            "Payment reversed",
                          );
                        }}
                        className="text-xs px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        Reverse
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
