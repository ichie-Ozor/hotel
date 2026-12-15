import React, { useState, useEffect } from "react";
import {
  orderService,
  menuService,
  tableService,
} from "../../services/restaurantService";
import { Send, Plus, Minus, Trash2, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import MenuCategoryList from "./utilities/MenuCategoryList";
import MenuItemCard from "./utilities/MenuItemCard";
import OrderCart from "./utilities/OrderCart";
import ModifierSelector from "./utilities/ModifierSelector";

export default function POS() {
  const { hasPermission } = useAuth();
  const canCreateOrder = hasPermission("restaurant.orders.create");
  const canSendToKitchen = hasPermission("restaurant.orders.sendToKitchen");
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState("DINE_IN");
  const [tableId, setTableId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [modifierModal, setModifierModal] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadMenu = async () => {
      try {
        const cats = await menuService.getCategories();
        setCategories(cats);
        const items = await menuService.getMenuItems();
        setMenuItems(items);
      } catch (err) {
        console.error("Menu load failed:", err);
      }
    };

    const loadTables = async () => {
      try {
        const data = await tableService.getTables();
        setTables(
          (data || []).filter((table) =>
            ["AVAILABLE", "CLEANING"].includes(table.status),
          ),
        );
      } catch (err) {
        console.error("Table load failed:", err);
      }
    };

    loadMenu();
    loadTables();
  }, []);

  const filteredItems = menuItems.filter((item) => {
    const matchesCategory =
      activeCategory === "all" || item.categoryId === activeCategory;
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch && item.isAvailable;
  });

  const addToCart = (item) => {
    if (item.modifierIds && item.modifierIds.length > 0) {
      setModifierModal({ item });
      return;
    }
    addItemToCart(item, []);
  };

  const addItemToCart = (item, selectedModifiers) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) =>
          i._id === item._id &&
          JSON.stringify(i.modifierSnapshots) ===
            JSON.stringify(selectedModifiers),
      );
      if (existing) {
        return prev.map((i) =>
          i === existing ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [
        ...prev,
        {
          ...item,
          quantity: 1,
          modifierSnapshots: selectedModifiers,
          specialInstructions: "",
        },
      ];
    });
  };

  const updateQuantity = (index, delta) => {
    setCart((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item,
      ),
    );
  };

  const removeFromCart = (index) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const updateInstruction = (index, instruction) => {
    setCart((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, specialInstructions: instruction } : item,
      ),
    );
  };

  const handleSendToKitchen = async () => {
    if (cart.length === 0) return alert("Cart is empty");
    if (orderType === "DINE_IN" && !tableId)
      return alert("Please select a table");

    setLoading(true);
    try {
      const payload = {
        orderType,
        tableId: orderType === "DINE_IN" ? tableId : null,
        customerName,
        items: cart.map((item) => ({
          menuItemId: item._id,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.sellingPrice,
          modifierSnapshots: item.modifierSnapshots,
          specialInstructions: item.specialInstructions,
          taxRate: item.taxRate || 7.5,
        })),
      };
      const newOrder = await orderService.createOrder(payload);
      await orderService.sendToKitchen(newOrder._id);
      alert("Order sent to kitchen!");
      setCart([]);
      setCustomerName("");
      setTableId("");
      const refreshed = await tableService.getTables();
      setTables(
        (refreshed || []).filter((table) =>
          ["AVAILABLE", "CLEANING"].includes(table.status),
        ),
      );
    } catch (err) {
      alert("Failed: " + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-140px)] gap-4">
      <div className="flex-1 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex gap-3">
            <select
              value={orderType}
              onChange={(e) => setOrderType(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="DINE_IN">Dine In</option>
              <option value="TAKEAWAY">Takeaway</option>
              <option value="ROOM_SERVICE">Room Service</option>
            </select>
            {orderType === "DINE_IN" && (
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white min-w-44"
              >
                <option value="">Select table</option>
                {tables.map((table) => (
                  <option key={table._id} value={table._id}>
                    {table.tableNumber} · {table.section} ({table.capacity})
                  </option>
                ))}
              </select>
            )}
            {orderType !== "DINE_IN" && (
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm flex-1"
              />
            )}
          </div>
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search menu..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <MenuCategoryList
            categories={categories}
            activeCategory={activeCategory}
            onSelect={setActiveCategory}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredItems.map((item) => (
              <MenuItemCard
                key={item._id}
                item={item}
                onClick={() => addToCart(item)}
              />
            ))}
            {filteredItems.length === 0 && (
              <div className="col-span-full text-center text-slate-500 py-12">
                No menu items found
              </div>
            )}
          </div>
        </div>
      </div>

      <OrderCart
        cart={cart}
        orderType={orderType}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        onUpdateInstruction={updateInstruction}
        onSendToKitchen={handleSendToKitchen}
        loading={loading}
        canSend={canCreateOrder && canSendToKitchen}
      />

      {modifierModal && (
        <ModifierSelector
          item={modifierModal.item}
          onClose={() => setModifierModal(null)}
          onConfirm={(modifiers) => {
            addItemToCart(modifierModal.item, modifiers);
            setModifierModal(null);
          }}
        />
      )}
    </div>
  );
}
