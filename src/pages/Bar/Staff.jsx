import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Users, RefreshCw } from "lucide-react";
import { barStaffService } from "../../services/barService";
import {
  PageHeader,
  StatusPill,
  EmptyState,
  money,
  secondaryButton,
  StatCard,
} from "./utilities/ui";

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setStaff(await barStaffService.list());
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load bar staff");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const totalSales = staff.reduce((sum, member) => sum + (member.salesGenerated || 0), 0);
  const totalOrders = staff.reduce((sum, member) => sum + (member.ordersHandled || 0), 0);

  if (loading) return <div className="p-8 text-slate-500">Loading staff...</div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bar Staff"
        subtitle="Bartenders and bar teams from the existing hotel staff system"
        actions={
          <button className={secondaryButton} onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Bar staff" value={staff.length} icon={<Users size={18} />} />
        <StatCard
          label="Orders handled this month"
          value={totalOrders}
          tone="sky"
          icon={<Users size={18} />}
        />
        <StatCard
          label="Sales generated this month"
          value={money(totalSales)}
          tone="emerald"
          icon={<Users size={18} />}
        />
      </div>

      {staff.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200">
          <EmptyState
            icon={<Users size={26} />}
            title="No bar staff found"
            description="Create a BAR user in User Management and grant the bar permissions."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {staff.map((member) => (
            <div
              key={member._id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    {(member.firstName?.[0] || "") + (member.lastName?.[0] || "")}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {member.firstName} {member.lastName}
                    </h3>
                    <p className="text-[11px] text-slate-500">{member.email}</p>
                  </div>
                </div>
                <StatusPill status={member.role} />
              </div>

              <p className="mt-2 text-[11px] text-slate-500">
                {String(member.barRole || member.role).replaceAll("_", " ")}
                {member.counters?.length
                  ? ` · ${member.counters.join(", ")}`
                  : " · No counter assigned"}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  ["Orders", member.ordersHandled || 0],
                  ["Sales", money(member.salesGenerated || 0)],
                  ["Wastage", member.wastageRecords || 0],
                  ["Stock requests", member.stockRequests || 0],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="bg-slate-50 rounded-xl px-3 py-2 text-xs text-slate-600"
                  >
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">
                      {label}
                    </p>
                    <p className="font-semibold text-slate-800">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
