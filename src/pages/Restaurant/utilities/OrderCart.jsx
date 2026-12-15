import React, { useState } from "react";
import { Send, Plus, Minus, Trash2, MessageSquare } from "lucide-react";

export default function OrderCart({
  cart,
  orderType,
  onUpdateQuantity,
  onRemove,
  onUpdateInstruction,
  onSendToKitchen,
  loading,
  canSend = true,
}) {
  const [expandedItem, setExpandedItem] = useState(null);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.sellingPrice * item.quantity,
    0,
  );
  const modifierTotal = cart.reduce((sum, item) => {
    return (
      sum +
      (item.modifierSnapshots || []).reduce(
        (mSum, mod) => mSum + mod.priceAdjustment * item.quantity,
        0,
      )
    );
  }, 0);
  const adjustedSubtotal = subtotal + modifierTotal;
  const tax = adjustedSubtotal * 0.075;
  const serviceCharge = adjustedSubtotal * 0.05;
  const total = adjustedSubtotal + tax + serviceCharge;

  return (
    <div className="w-96 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col">
      <div className="p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl">
        <h2 className="text-lg font-bold text-slate-800">Current Order</h2>
        <p className="text-xs text-slate-500">
          {orderType} • {cart.length} items
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {cart.length === 0 ? (
          <div className="text-center text-slate-400 py-8">Cart is empty</div>
        ) : (
          cart.map((item, idx) => (
            <div key={idx} className="bg-slate-50 rounded-lg overflow-hidden">
              <div className="flex justify-between items-start p-3">
                <div className="flex-1">
                  <div className="font-medium text-sm">{item.name}</div>
                  <div className="text-slate-500 text-xs">
                    ₦{item.sellingPrice.toLocaleString()} each
                  </div>
                  {item.modifierSnapshots &&
                    item.modifierSnapshots.length > 0 && (
                      <div className="text-xs text-sky-700 mt-1">
                        + {item.modifierSnapshots.map((m) => m.name).join(", ")}
                      </div>
                    )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onUpdateQuantity(idx, -1)}
                    className="p-1 hover:bg-slate-200 rounded"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => onUpdateQuantity(idx, 1)}
                    className="p-1 hover:bg-slate-200 rounded"
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    onClick={() => onRemove(idx)}
                    className="p-1 text-rose-500 hover:bg-rose-100 rounded ml-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="px-3 pb-2 flex justify-between items-center">
                <button
                  onClick={() =>
                    setExpandedItem(expandedItem === idx ? null : idx)
                  }
                  className="text-xs text-sky-600 hover:underline flex items-center gap-1"
                >
                  <MessageSquare size={12} />{" "}
                  {item.specialInstructions ? "Edit note" : "Add note"}
                </button>
                <div className="font-semibold text-sm">
                  ₦
                  {(
                    (item.sellingPrice +
                      (item.modifierSnapshots?.reduce(
                        (s, m) => s + m.priceAdjustment,
                        0,
                      ) || 0)) *
                    item.quantity
                  ).toLocaleString()}
                </div>
              </div>
              {expandedItem === idx && (
                <div className="px-3 pb-3">
                  <textarea
                    value={item.specialInstructions || ""}
                    onChange={(e) => onUpdateInstruction(idx, e.target.value)}
                    placeholder="Special instructions..."
                    className="w-full text-xs border border-slate-300 rounded px-2 py-1 resize-none"
                    rows="2"
                  />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50 rounded-b-xl space-y-2">
        <div className="flex justify-between text-sm text-slate-600">
          <span>Subtotal</span>
          <span>₦{adjustedSubtotal.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm text-slate-600">
          <span>Tax (7.5%)</span>
          <span>₦{tax.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm text-slate-600">
          <span>Service (5%)</span>
          <span>₦{serviceCharge.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xl font-bold text-slate-800 pt-2 border-t border-slate-300">
          <span>Total</span>
          <span>₦{total.toLocaleString()}</span>
        </div>
        <button
          onClick={onSendToKitchen}
          disabled={loading || cart.length === 0 || !canSend}
          title={
            canSend ? undefined : "Your role cannot create orders"
          }
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold transition-colors mt-4"
        >
          <Send size={18} /> {loading ? "Sending..." : "Send to Kitchen"}
        </button>
        {!canSend && (
          <p className="text-xs text-slate-500 text-center">
            Your role cannot create orders.
          </p>
        )}
      </div>
    </div>
  );
}
