import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Send,
  Save,
  Receipt,
  CreditCard,
  Wine,
  Martini,
  Flame,
  Bell,
  HandPlatter,
  CheckCircle2,
  Sparkles,
  ShoppingCart,
  X,
} from "lucide-react";
import {
  barCategoryService,
  barMenuService,
  barCounterService,
  barOrderService,
  barSettingsService,
} from "../../services/barService";
import { useBarSocket } from "../../utils/useBarSocket";
import {
  money,
  StatusPill,
  Modal,
  Field,
  inputClass,
  primaryButton,
  secondaryButton,
  EmptyState,
} from "./utilities/ui";

const ORDER_TYPES = [
  "BAR_COUNTER",
  "DINE_IN",
  "TAKEAWAY",
  "ROOM_SERVICE",
  "POOL_SERVICE",
  "EVENT",
  "STAFF",
  "OTHER",
];

const PAYMENT_METHODS = ["CASH", "POS", "TRANSFER", "CARD", "ROOM_CHARGE"];

const modifierTotal = (line) =>
  line.modifiers.reduce(
    (sum, modifier) => sum + (Number(modifier.priceAdjustment) || 0),
    0,
  );

export default function POS() {
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [modifiers, setModifiers] = useState([]);
  const [counters, setCounters] = useState([]);
  const [settings, setSettings] = useState(null);
  const [cart, setCart] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [orderType, setOrderType] = useState("BAR_COUNTER");
  const [counterId, setCounterId] = useState(searchParams.get("counterId") || "");
  const [customerName, setCustomerName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [configure, setConfigure] = useState(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payment, setPayment] = useState({
    paymentMethod: "CASH",
    amount: "",
    reference: "",
    stayId: "",
  });

  const loadMenu = async () => {
    try {
      const [categoryData, itemData, modifierData] = await Promise.all([
        barCategoryService.list(),
        barMenuService.list(),
        barMenuService.modifiers(),
      ]);
      setCategories(categoryData || []);
      setItems((itemData || []).filter((item) => item.isAvailable && item.isActive));
      setModifiers(modifierData || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load the bar menu");
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const [counterData, settingData] = await Promise.all([
          barCounterService.list(),
          barSettingsService.get(),
        ]);
        setCounters(counterData || []);
        setSettings(settingData);
        setCounterId(
          (current) =>
            current ||
            settingData?.defaultCounterId ||
            counterData?.[0]?._id ||
            "",
        );
        await loadMenu();
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load POS");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useBarSocket((event) => {
    if (event === "bar:stock-low" || event === "socket:connected") loadMenu();
  });

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const categoryId =
        typeof item.categoryId === "object" ? item.categoryId?._id : item.categoryId;
      const categoryOk = activeCategory === "all" || categoryId === activeCategory;
      const searchOk = !term || item.name.toLowerCase().includes(term);
      return categoryOk && searchOk;
    });
  }, [items, activeCategory, search]);

  const availableModifiers = (item) =>
    modifiers.filter((modifier) => {
      if (modifier.appliesTo === "ALCOHOLIC" && !item.isAlcoholic) return false;
      if (modifier.appliesTo === "NON_ALCOHOLIC" && item.isAlcoholic) return false;
      return true;
    });

  const openConfigure = (item) => {
    if (!item.isAvailable) {
      toast.error(`${item.name} is unavailable`);
      return;
    }
    if (item.servingFormats?.length > 0 || availableModifiers(item).length > 0) {
      setConfigure({
        item,
        formatId: item.servingFormats?.[0]?._id || "",
        modifierIds: [],
      });
      return;
    }
    addToCart(item, null, []);
  };

  const addToCart = (item, format, selectedModifiers) => {
    const line = {
      key: `${item._id}-${format?._id || "default"}-${selectedModifiers
        .map((modifier) => modifier._id)
        .join(".")}`,
      menuItemId: item._id,
      name: item.name,
      format,
      formatLabel: format?.label || item.unit,
      modifiers: selectedModifiers,
      quantity: 1,
      specialInstructions: "",
      unitPrice: Number(format?.price ?? item.sellingPrice),
      taxRate: Number(item.taxRate ?? 7.5),
      taxable: item.taxable !== false,
      isAlcoholic: item.isAlcoholic,
    };

    setCart((current) => {
      const existing = current.find((entry) => entry.key === line.key);
      if (existing) {
        return current.map((entry) =>
          entry.key === line.key
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [...current, line];
    });
  };

  const updateQuantity = (key, delta) =>
    setCart((current) =>
      current.map((line) =>
        line.key === key
          ? { ...line, quantity: Math.max(1, line.quantity + delta) }
          : line,
      ),
    );

  const removeLine = (key) =>
    setCart((current) => current.filter((line) => line.key !== key));

  const totals = useMemo(() => {
    const subtotal = cart.reduce(
      (sum, line) => sum + (line.unitPrice + modifierTotal(line)) * line.quantity,
      0,
    );
    const taxAmount = cart.reduce((sum, line) => {
      if (!line.taxable) return sum;
      return (
        sum +
        (line.unitPrice + modifierTotal(line)) *
          line.quantity *
          ((line.taxRate || 0) / 100)
      );
    }, 0);
    const serviceCharge =
      settings?.serviceChargeEnabled === false
        ? 0
        : subtotal * ((settings?.serviceChargeRate || 0) / 100);
    return {
      subtotal,
      taxAmount,
      serviceCharge,
      total: subtotal + taxAmount + serviceCharge,
    };
  }, [cart, settings]);

  const buildPayload = () => ({
    counterId: counterId || undefined,
    orderType,
    customerName,
    roomId: roomId || undefined,
    items: cart.map((line) => ({
      menuItemId: line.menuItemId,
      quantity: line.quantity,
      servingFormatId: line.format?._id,
      modifierIds: line.modifiers.map((modifier) => modifier._id),
      specialInstructions: line.specialInstructions,
    })),
  });

  const createOrder = async (sendToBar) => {
    if (cart.length === 0) {
      toast.error("Add at least one drink to the order");
      return;
    }
    setBusy(true);
    try {
      const order = await barOrderService.create(buildPayload());
      let latest = order;
      if (sendToBar) {
        latest = await barOrderService.prepare(order._id);
        toast.success(`${order.barOrderNumber} sent for preparation`);
      } else {
        toast.success(`${order.barOrderNumber} saved`);
      }
      setActiveOrder(latest);
      setCart([]);
      setCustomerName("");
      setRoomId("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save the order");
    } finally {
      setBusy(false);
    }
  };

  const actOnOrder = async (action, message) => {
    if (!activeOrder) return;
    setBusy(true);
    try {
      setActiveOrder(await action(activeOrder._id));
      toast.success(message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Action failed");
    } finally {
      setBusy(false);
    }
  };

  const openPayment = () => {
    if (!activeOrder) {
      toast.error("Save the order before taking payment");
      return;
    }
    setPayment({
      paymentMethod: "CASH",
      amount: String(activeOrder.balanceAmount || ""),
      reference: "",
      stayId: "",
    });
    setPayOpen(true);
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    if (!activeOrder) return;
    setBusy(true);
    try {
      const payload = {
        paymentMethod: payment.paymentMethod,
        amount: Number(payment.amount),
        reference: payment.reference,
      };
      if (payment.paymentMethod === "ROOM_CHARGE") payload.stayId = payment.stayId;
      await barOrderService.pay(activeOrder._id, payload);
      setActiveOrder(await barOrderService.get(activeOrder._id));
      setPayOpen(false);
      toast.success("Payment recorded");
    } catch (error) {
      toast.error(error.response?.data?.message || "Payment failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading)
    return <div className="p-8 text-slate-500">Loading bar POS...</div>;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-4 xl:h-[calc(100vh-120px)]">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-wrap gap-2">
            <select
              value={counterId}
              onChange={(event) => setCounterId(event.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white font-medium"
            >
              <option value="">Select counter</option>
              {counters.map((counter) => (
                <option key={counter._id} value={counter._id}>
                  {counter.name}
                </option>
              ))}
            </select>
            <select
              value={orderType}
              onChange={(event) => setOrderType(event.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
            >
              {ORDER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            <input
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Customer name"
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm flex-1 min-w-32"
            />
            {["ROOM_SERVICE", "DINE_IN"].includes(orderType) && (
              <input
                value={roomId}
                onChange={(event) => setRoomId(event.target.value)}
                placeholder={orderType === "DINE_IN" ? "Table / room" : "Room number"}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm w-32"
              />
            )}
          </div>

          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search drinks, cocktails, beer, wine..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveCategory("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                activeCategory === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All drinks
            </button>
            {categories.map((category) => (
              <button
                key={category._id}
                onClick={() => setActiveCategory(category._id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                  activeCategory === category._id
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {category.isAlcoholic ? <Martini size={12} /> : <Wine size={12} />}
                {category.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filteredItems.length === 0 ? (
            <EmptyState
              icon={<Wine size={26} />}
              title="No drinks found"
              description="Add beverages to the bar menu or change the search."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredItems.map((item) => (
                <motion.button
                  key={item._id}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openConfigure(item)}
                  className="text-left bg-slate-50 hover:bg-white border border-slate-200 hover:border-amber-300 rounded-2xl p-3 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-amber-600">
                      {item.isAlcoholic ? <Martini size={15} /> : <Wine size={15} />}
                    </div>
                    {item.isFeatured && <Sparkles size={13} className="text-amber-500" />}
                  </div>
                  <p className="mt-2 font-semibold text-slate-900 text-sm leading-tight line-clamp-2">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {typeof item.categoryId === "object" ? item.categoryId?.name : ""}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">
                      {money(item.sellingPrice)}
                    </span>
                    <span className="text-[10px] uppercase tracking-wide text-slate-400">
                      {item.servingFormats?.length > 1
                        ? `${item.servingFormats.length} sizes`
                        : item.unit}
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </div>

      <aside className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 inline-flex items-center gap-2">
            <ShoppingCart size={17} className="text-amber-500" /> Current order
          </h2>
          <span className="text-xs text-slate-500">{cart.length} lines</span>
        </div>

        {activeOrder && (
          <div className="mx-3 mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-emerald-700 font-medium">
                  {activeOrder.barOrderNumber}
                </p>
                <p className="text-sm font-bold text-emerald-900">
                  {money(activeOrder.totalAmount)}
                </p>
              </div>
              <StatusPill status={activeOrder.orderStatus} />
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {["NEW", "ACCEPTED"].includes(activeOrder.orderStatus) && (
                <button
                  disabled={busy}
                  onClick={() => actOnOrder(barOrderService.prepare, "Preparation started")}
                  className="text-[11px] px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 inline-flex items-center gap-1"
                >
                  <Flame size={11} /> Prepare
                </button>
              )}
              {["ACCEPTED", "PREPARING", "PARTIALLY_READY"].includes(
                activeOrder.orderStatus,
              ) && (
                <button
                  disabled={busy}
                  onClick={() => actOnOrder(barOrderService.ready, "Marked ready")}
                  className="text-[11px] px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 inline-flex items-center gap-1"
                >
                  <Bell size={11} /> Ready
                </button>
              )}
              {activeOrder.orderStatus === "READY" && (
                <button
                  disabled={busy}
                  onClick={() => actOnOrder(barOrderService.serve, "Drinks served")}
                  className="text-[11px] px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 inline-flex items-center gap-1"
                >
                  <HandPlatter size={11} /> Serve
                </button>
              )}
              <button
                disabled={busy}
                onClick={() => actOnOrder(barOrderService.requestBill, "Bill requested")}
                className="text-[11px] px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 inline-flex items-center gap-1"
              >
                <Receipt size={11} /> Bill
              </button>
              <button
                onClick={() => setActiveOrder(null)}
                className="text-[11px] px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 inline-flex items-center gap-1"
              >
                <X size={11} /> New
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
          <AnimatePresence initial={false}>
            {cart.map((line) => (
              <motion.div
                key={line.key}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 40 }}
                className="rounded-xl border border-slate-200 p-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {line.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {line.formatLabel}
                      {line.format?.servingSize
                        ? ` · ${line.format.servingSize}ml`
                        : ""}
                      {line.modifiers.length > 0
                        ? ` · ${line.modifiers
                            .map((modifier) => modifier.name)
                            .join(", ")}`
                        : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => removeLine(line.key)}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateQuantity(line.key, -1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-7 text-center text-sm font-semibold">
                      {line.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(line.key, 1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <span className="text-sm font-bold">
                    {money((line.unitPrice + modifierTotal(line)) * line.quantity)}
                  </span>
                </div>
                <input
                  value={line.specialInstructions}
                  onChange={(event) =>
                    setCart((current) =>
                      current.map((entry) =>
                        entry.key === line.key
                          ? { ...entry, specialInstructions: event.target.value }
                          : entry,
                      ),
                    )
                  }
                  placeholder="Preparation note (optional)"
                  className="mt-2 w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1"
                />
              </motion.div>
            ))}
          </AnimatePresence>
          {cart.length === 0 && !activeOrder && (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-10">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center">
                <Martini size={26} />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-700">
                Ready for the first drink
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Tap a beverage to add it to the order.
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 px-4 py-3 space-y-1 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{money(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Service charge</span>
            <span>{money(totals.serviceCharge)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Tax</span>
            <span>{money(totals.taxAmount)}</span>
          </div>
          <div className="flex justify-between font-bold text-base pt-1 border-t border-slate-100">
            <span>Total</span>
            <span>{money(totals.total)}</span>
          </div>
          <p className="text-[10px] text-slate-400">
            Totals are recalculated on the server when the order is saved.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              disabled={busy || cart.length === 0}
              onClick={() => createOrder(false)}
              className={secondaryButton}
            >
              <Save size={14} /> Save
            </button>
            <button
              disabled={busy || cart.length === 0}
              onClick={() => createOrder(true)}
              className={primaryButton}
            >
              <Send size={14} /> Send
            </button>
            <button
              disabled={busy || !activeOrder}
              onClick={() => actOnOrder(barOrderService.requestBill, "Bill requested")}
              className={secondaryButton}
            >
              <Receipt size={14} /> Bill
            </button>
            <button
              disabled={busy || !activeOrder}
              onClick={openPayment}
              className={primaryButton}
            >
              <CreditCard size={14} /> Pay
            </button>
          </div>
        </div>
      </aside>

      <Modal
        open={Boolean(configure)}
        title={configure?.item?.name || "Configure drink"}
        onClose={() => setConfigure(null)}
        footer={
          <>
            <button className={secondaryButton} onClick={() => setConfigure(null)}>
              Cancel
            </button>
            <button
              className={primaryButton}
              onClick={() => {
                const item = configure.item;
                const format = item.servingFormats?.find(
                  (candidate) => candidate._id === configure.formatId,
                );
                const chosenModifiers = availableModifiers(item).filter((modifier) =>
                  configure.modifierIds.includes(modifier._id),
                );
                addToCart(item, format || null, chosenModifiers);
                setConfigure(null);
              }}
            >
              <Plus size={15} /> Add to order
            </button>
          </>
        }
      >
        {configure && (
          <div className="space-y-4">
            {configure.item.servingFormats?.length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Serving size</p>
                <div className="grid grid-cols-2 gap-2">
                  {configure.item.servingFormats.map((format) => (
                    <button
                      key={format._id}
                      onClick={() => setConfigure({ ...configure, formatId: format._id })}
                      className={`rounded-xl border p-3 text-left ${
                        configure.formatId === format._id
                          ? "border-amber-400 bg-amber-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <p className="text-sm font-medium text-slate-800">
                        {format.label}
                      </p>
                      <p className="text-xs text-slate-500">
                        {format.servingSize ? `${format.servingSize}ml · ` : ""}
                        {money(format.price)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {availableModifiers(configure.item).length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Modifiers</p>
                <div className="space-y-2">
                  {availableModifiers(configure.item).map((modifier) => (
                    <label
                      key={modifier._id}
                      className="flex items-center justify-between text-sm border border-slate-200 rounded-xl px-3 py-2"
                    >
                      <span className="flex items-center gap-2 text-slate-700">
                        <input
                          type="checkbox"
                          checked={configure.modifierIds.includes(modifier._id)}
                          onChange={(event) =>
                            setConfigure({
                              ...configure,
                              modifierIds: event.target.checked
                                ? [...configure.modifierIds, modifier._id]
                                : configure.modifierIds.filter(
                                    (id) => id !== modifier._id,
                                  ),
                            })
                          }
                        />
                        {modifier.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {modifier.priceAdjustment
                          ? `+${money(modifier.priceAdjustment)}`
                          : "Free"}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {configure.item.isAlcoholic && (
              <p className="text-[11px] text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                Alcoholic beverage ({configure.item.alcoholPercentage || 0}% ABV).
                Confirm the guest meets the hotel's age policy before serving.
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={payOpen}
        title={`Take payment · ${activeOrder?.barOrderNumber || ""}`}
        onClose={() => setPayOpen(false)}
        footer={
          <>
            <button className={secondaryButton} onClick={() => setPayOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="bar-pos-payment"
              disabled={busy}
              className={primaryButton}
            >
              <CheckCircle2 size={15} /> Record payment
            </button>
          </>
        }
      >
        <form id="bar-pos-payment" onSubmit={submitPayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Method">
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
            </Field>
            <Field label="Amount">
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                className={inputClass}
                value={payment.amount}
                onChange={(event) => setPayment({ ...payment, amount: event.target.value })}
              />
            </Field>
          </div>
          {payment.paymentMethod === "ROOM_CHARGE" && (
            <Field
              label="Guest stay ID"
              hint="The amount is posted to the guest folio for check-out."
            >
              <input
                required
                className={inputClass}
                value={payment.stayId}
                onChange={(event) =>
                  setPayment({ ...payment, stayId: event.target.value })
                }
              />
            </Field>
          )}
          <Field label="Reference (optional)">
            <input
              className={inputClass}
              value={payment.reference}
              onChange={(event) =>
                setPayment({ ...payment, reference: event.target.value })
              }
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
