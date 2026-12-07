import React, { useState, useEffect } from "react";
import { orderService } from "../../services/restaurantService";
import StatusBadge from "./utilities/statusBadge";
import Pagination from "./utilities/Pagination";
import OrderDetailPanel from "./utilities/OrderDetailPanel";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await orderService.getOrders({
        page,
        limit: 20,
        status: statusFilter,
        search,
      });
      setOrders(data.orders || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error("Failed to load orders", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  if (loading)
    return <div className="p-8 text-slate-500">Loading orders...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-slate-800">Restaurant Orders</h2>
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setPage(1);
                fetchOrders();
              }
            }}
            placeholder="Search order # or customer"
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="SENT_TO_KITCHEN">Sent to kitchen</option>
            <option value="READY">Ready</option>
            <option value="SERVED">Served</option>
            <option value="BILL_REQUESTED">Bill requested</option>
            <option value="PAID">Paid</option>
            <option value="CLOSED">Closed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-6 py-3">Order #</th>
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Items</th>
              <th className="px-6 py-3">Total</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Payment</th>
              <th className="px-6 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  className="px-6 py-8 text-center text-slate-500"
                >
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr
                  key={order._id}
                  onClick={() => setSelectedOrderId(order._id)}
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="px-6 py-4 font-medium text-sky-700">
                    {order.restaurantOrderNumber}
                  </td>
                  <td className="px-6 py-4">{order.orderType}</td>
                  <td className="px-6 py-4">{order.items.length} items</td>
                  <td className="px-6 py-4 font-semibold">
                    ₦{order.totalAmount.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={order.orderStatus} type="order" />
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={order.paymentStatus} type="payment" />
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {new Date(order.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>

      {selectedOrderId && (
        <OrderDetailPanel
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onChanged={fetchOrders}
        />
      )}
    </div>
  );
}
