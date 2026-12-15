import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { dashboardService } from "../../services/restaurantService";
import { useAuth } from "../../context/AuthContext";
import {
  DollarSign,
  ShoppingBag,
  Users,
  CheckCircle,
  PlusCircle,
} from "lucide-react";
import StatCard from "./utilities/statCard";
import TopItemsList from "./utilities/TopItemList";
import KitchenStatusPanel from "./utilities/KitchenStatusPanel";

export default function Dashboard() {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canUsePOS = hasPermission("restaurant.pos.view");
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("today");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const result = await dashboardService.getDashboard(filter);
        setData(result);
      } catch (err) {
        console.error("Dashboard fetch failed:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [filter]);

  if (loading && !data)
    return <div className="p-8 text-slate-500">Loading dashboard...</div>;

  if (!data)
    return (
      <div className="p-8 text-rose-600">Failed to load dashboard data.</div>
    );

  const { salesSummary, tableStats, kitchenStatus, topItems } = data;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">
          Restaurant Dashboard
        </h2>
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <button
            onClick={() => navigate("/restaurant/pos")}
            disabled={!canUsePOS}
            title={
              canUsePOS ? undefined : "Your role cannot open the point of sale"
            }
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-semibold"
          >
            <PlusCircle size={18} /> New Order
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales"
          value={`₦${(salesSummary.totalSales || 0).toLocaleString()}`}
          icon={<DollarSign className="text-teal-600" />}
          bg="bg-teal-50"
          border="border-teal-200"
        />
        <StatCard
          title="Total Orders"
          value={salesSummary.totalOrders || 0}
          icon={<ShoppingBag className="text-sky-600" />}
          bg="bg-sky-50"
          border="border-sky-200"
        />
        <StatCard
          title="Occupied Tables"
          value={tableStats.OCCUPIED || 0}
          icon={<Users className="text-indigo-600" />}
          bg="bg-indigo-50"
          border="border-indigo-200"
        />
        <StatCard
          title="Available Tables"
          value={tableStats.AVAILABLE || 0}
          icon={<CheckCircle className="text-emerald-600" />}
          bg="bg-emerald-50"
          border="border-emerald-200"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">
            Top Selling Items
          </h3>
          <TopItemsList items={topItems || []} />
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">Kitchen Status</h3>
          <KitchenStatusPanel status={kitchenStatus || {}} />
        </div>
      </div>
    </div>
  );
}
