import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  X,
  CheckCircle2,
  Flame,
  Bell,
  HandPlatter,
  Ban,
  Receipt,
  Gift,
  Percent,
  RefreshCw,
  CreditCard,
} from "lucide-react";
import { barOrderService } from "../../../services/barService";
import {
  money,
  StatusPill,
  primaryButton,
  secondaryButton,
  dangerButton,
  inputClass,
} from "./ui";

const PAYMENT_METHODS = ["CASH", "POS", "TRANSFER", "CARD", "ROOM_CHARGE", "OTHER"];

const ITEM_ACTIONS = {
  NEW: { label: "Accept", next: "ACCEPTED", icon: CheckCircle2 },
  ACCEPTED: { label: "Prepare", next: "PREPARING", icon: Flame },
  PREPARING: { label: "Ready", next: "READY", icon: Bell },
  READY: { label: "Serve", next: "SERVED", icon: HandPlatter },
};

export default function OrderPanel({ orderId, onClose, onChanged }) {
  const [order, setOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [discount, setDiscount] = useState({ type: "PERCENTAGE", value: "", reason: "" });
  const [payment, setPayment] = useState({
    paymentMethod: "CASH",
    amount: "",
    reference: "",
    stayId: "",
    notes: "",
  });

  const load = useCallback(async () => {
    try {
      const [detail, paymentData] = await Promise.all([
        barOrderService.get(orderId),
        barOrderService.payments(orderId),
      ]);
      setOrder(detail);
      setPayments(paymentData?.payments || []);
      setPayment((current) => ({
        ...current,
        amount:
          detail.balanceAmount > 0 ? String(detail.balanceAmount) : "",
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load the order");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action, message) => {
    setBusy(true);
    try {
      await action();
      await load();
      onChanged?.();
      if (message) toast.success(message);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Action failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading)
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center text-white">
        Loading order...
      </div>
    );
  if (!order) return null;

  const isFinal = ["PAID", "CLOSED", "CANCELLED"].includes(order.orderStatus);
  const hasNew = order.items.some((item) => item.preparationStatus === "NEW");
  const hasWaiting = order.items.some((item) =>
    ["NEW", "ACCEPTED"].includes(item.preparationStatus),
  );
  const hasPreparing = order.items.some((item) =>
    ["ACCEPTED", "PREPARING"].includes(item.preparationStatus),
  );
  const hasReady = order.items.some((item) => item.preparationStatus === "READY");

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
      <motion.div
        initial={{ x: 80, opacity: 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className="bg-slate-50 w-full max-w-2xl h-full overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {order.barOrderNumber}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <StatusPill status={order.orderStatus} />
              <StatusPill status={order.paymentStatus} />
              <span className="text-xs text-slate-500">
                {order.orderType.replaceAll("_", " ")} ·{" "}
                {order.counterId?.name || "Counter"}
              </span>
              {order.sourceType === "RESTAURANT" && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                  From restaurant {order.sourceOrderNumber || ""}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Customer", order.customerName || "Walk-in"],
              ["Bartender", `${order.bartenderId?.firstName || ""} ${order.bartenderId?.lastName || ""}`.trim() || "—"],
              ["Opened", new Date(order.createdAt).toLocaleString()],
              ["Balance", money(order.balanceAmount)],
            ].map(([label, value]) => (
              <div key={label} className="bg-white rounded-xl border border-slate-200 p-3">
                <p className="text-[11px] uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="font-medium text-slate-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {!isFinal && (
            <div className="flex flex-wrap gap-2">
              <button
                disabled={busy || !hasNew}
                onClick={() => run(() => barOrderService.accept(order._id), "Order accepted")}
                className={secondaryButton}
              >
                <CheckCircle2 size={15} /> Accept all
              </button>
              <button
                disabled={busy || !hasWaiting}
                onClick={() => run(() => barOrderService.prepare(order._id), "Preparation started")}
                className={secondaryButton}
              >
                <Flame size={15} /> Prepare all
              </button>
              <button
                disabled={busy || !hasPreparing}
                onClick={() => run(() => barOrderService.ready(order._id), "Order ready")}
                className={secondaryButton}
              >
                <Bell size={15} /> Mark ready
              </button>
              <button
                disabled={busy || !hasReady}
                onClick={() => run(() => barOrderService.serve(order._id), "Order served")}
                className={primaryButton}
              >
                <HandPlatter size={15} /> Serve all
              </button>
              <button
                disabled={busy}
                onClick={() => run(() => barOrderService.requestBill(order._id), "Bill requested")}
                className={secondaryButton}
              >
                <Receipt size={15} /> Request bill
              </button>
            </div>
          )}

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-semibold text-slate-800">Drinks</h4>
              <span className="text-xs text-slate-500">{order.items.length} lines</span>
            </div>
            <div className="divide-y divide-slate-100">
              {order.items.map((item) => {
                const action = ITEM_ACTIONS[item.preparationStatus];
                const ActionIcon = action?.icon;
                return (
                  <motion.div
                    key={item._id}
                    layout
                    className="px-4 py-3 flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800">
                        {item.quantity} × {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.servingSize ? `${item.servingSize}ml · ` : ""}
                        {item.servingUnit} · {money(item.unitPrice)}
                        {item.promotionName ? ` · ${item.promotionName}` : ""}
                        {item.isComplimentary ? " · complimentary" : ""}
                      </p>
                      {item.modifiers?.length > 0 && (
                        <p className="text-[11px] text-slate-500">
                          {item.modifiers.map((modifier) => modifier.name).join(", ")}
                        </p>
                      )}
                      {item.specialInstructions && (
                        <p className="text-[11px] text-amber-600">
                          {item.specialInstructions}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StatusPill status={item.preparationStatus} />
                      <span className="font-semibold">{money(item.lineTotal)}</span>
                      {!isFinal && (
                        <div className="flex gap-1">
                          {action && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                run(
                                  () =>
                                    barOrderService.updateItemStatus(
                                      order._id,
                                      item._id,
                                      action.next,
                                    ),
                                  `${item.name} ${action.label.toLowerCase()}`,
                                )
                              }
                              className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center gap-1"
                            >
                              <ActionIcon size={11} /> {action.label}
                            </button>
                          )}
                          {["NEW", "ACCEPTED", "PREPARING", "READY"].includes(
                            item.preparationStatus,
                          ) && (
                            <button
                              disabled={busy}
                              onClick={() => {
                                const reason = window.prompt(
                                  `Cancel ${item.name}? Reason:`,
                                  "Guest changed mind",
                                );
                                if (reason === null) return;
                                run(
                                  () =>
                                    barOrderService.updateItemStatus(
                                      order._id,
                                      item._id,
                                      "CANCELLED",
                                      reason,
                                    ),
                                  "Drink cancelled",
                                );
                              }}
                              className="text-[11px] px-2 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                            >
                              <Ban size={11} />
                            </button>
                          )}
                          {!item.isComplimentary && (
                            <button
                              disabled={busy}
                              onClick={() => {
                                const reason = window.prompt(
                                  `Mark ${item.name} complimentary? Reason:`,
                                  "Manager's compliment",
                                );
                                if (reason === null) return;
                                run(
                                  () =>
                                    barOrderService.complimentary(order._id, {
                                      itemId: item._id,
                                      reason,
                                    }),
                                  "Complimentary drink recorded",
                                );
                              }}
                              className="text-[11px] px-2 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Mark complimentary"
                            >
                              <Gift size={11} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-4 text-sm space-y-1">
            {[
              ["Subtotal", money(order.subtotal)],
              ["Service charge", money(order.serviceChargeAmount)],
              ["Tax", money(order.taxAmount)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <span className="text-slate-600">{label}</span>
                <span>{value}</span>
              </div>
            ))}
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount {order.discountReason ? `(${order.discountReason})` : ""}</span>
                <span>-{money(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold pt-2 border-t border-slate-200">
              <span>Total</span>
              <span>{money(order.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Paid</span>
              <span>{money(order.amountPaid)}</span>
            </div>
            <div className="flex justify-between font-semibold text-rose-600">
              <span>Balance</span>
              <span>{money(order.balanceAmount)}</span>
            </div>
          </section>

          {!isFinal && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                run(
                  () =>
                    barOrderService.discount(order._id, {
                      type: discount.type,
                      value: Number(discount.value),
                      reason: discount.reason,
                    }),
                  "Discount applied",
                );
              }}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
            >
              <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                <Percent size={15} className="text-amber-500" /> Authorised discount
              </h4>
              <div className="grid grid-cols-3 gap-2">
                <select
                  className={inputClass}
                  value={discount.type}
                  onChange={(event) =>
                    setDiscount({ ...discount, type: event.target.value })
                  }
                >
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="FIXED">Fixed amount</option>
                </select>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  className={inputClass}
                  placeholder="Value"
                  value={discount.value}
                  onChange={(event) =>
                    setDiscount({ ...discount, value: event.target.value })
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Reason"
                  value={discount.reason}
                  onChange={(event) =>
                    setDiscount({ ...discount, reason: event.target.value })
                  }
                />
              </div>
              <button disabled={busy} type="submit" className={secondaryButton}>
                Apply discount
              </button>
            </form>
          )}

          {order.balanceAmount > 0 && order.orderStatus !== "CANCELLED" && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const payload = {
                  paymentMethod: payment.paymentMethod,
                  amount: Number(payment.amount),
                  reference: payment.reference,
                  notes: payment.notes,
                };
                if (payment.paymentMethod === "ROOM_CHARGE") {
                  payload.stayId = payment.stayId;
                }
                run(
                  () => barOrderService.pay(order._id, payload),
                  "Payment recorded",
                );
              }}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
            >
              <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                <CreditCard size={15} className="text-amber-500" /> Take payment
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <select
                  className={inputClass}
                  value={payment.paymentMethod}
                  onChange={(event) =>
                    setPayment({ ...payment, paymentMethod: event.target.value })
                  }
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
                  required
                  className={inputClass}
                  placeholder="Amount"
                  value={payment.amount}
                  onChange={(event) =>
                    setPayment({ ...payment, amount: event.target.value })
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Reference (optional)"
                  value={payment.reference}
                  onChange={(event) =>
                    setPayment({ ...payment, reference: event.target.value })
                  }
                />
                {payment.paymentMethod === "ROOM_CHARGE" && (
                  <input
                    className={inputClass}
                    placeholder="Guest stay ID"
                    required
                    value={payment.stayId}
                    onChange={(event) =>
                      setPayment({ ...payment, stayId: event.target.value })
                    }
                  />
                )}
              </div>
              <div className="flex gap-2">
                <button disabled={busy} type="submit" className={primaryButton}>
                  Record payment
                </button>
                {order.balanceAmount <= 0 && (
                  <button
                    disabled={busy}
                    type="button"
                    onClick={() => run(() => barOrderService.close(order._id), "Order closed")}
                    className={secondaryButton}
                  >
                    Close order
                  </button>
                )}
              </div>
            </form>
          )}

          {payments.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100">
                <h4 className="font-semibold text-slate-800">Payments</h4>
              </div>
              <div className="divide-y divide-slate-100">
                {payments.map((row) => (
                  <div
                    key={row._id}
                    className="px-4 py-3 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800">
                        {money(row.amount)} · {row.paymentMethod.replaceAll("_", " ")}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {row.receiptNumber} · {new Date(row.createdAt).toLocaleString()} ·{" "}
                        {row.status}
                      </p>
                    </div>
                    {row.status === "SUCCESS" && (
                      <button
                        disabled={busy}
                        onClick={() => {
                          const reason = window.prompt(
                            "Reason for reversing this payment?",
                            "Refund",
                          );
                          if (reason === null) return;
                          run(
                            () =>
                              barOrderService.reversePayment
                                ? barOrderService.reversePayment(row._id, { reason })
                                : Promise.reject(new Error("Not available")),
                            "Payment reversed",
                          );
                        }}
                        className="text-[11px] px-2 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                      >
                        Reverse
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {!isFinal && (
            <div className="flex flex-wrap gap-2">
              <button
                disabled={busy}
                onClick={() => {
                  const reason = window.prompt("Cancel this order? Reason:", "Guest left");
                  if (reason === null) return;
                  run(() => barOrderService.cancel(order._id, reason), "Order cancelled");
                }}
                className={dangerButton}
              >
                <Ban size={15} /> Cancel order
              </button>
              <button
                disabled={busy}
                onClick={() => run(load, "Order refreshed")}
                className={secondaryButton}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
