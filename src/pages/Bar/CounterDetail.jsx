import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Banknote, ClipboardList, Users } from "lucide-react";
import { barCounterService } from "../../services/barService";
import {
  PageHeader,
  StatCard,
  StatusPill,
  EmptyState,
  money,
  secondaryButton,
} from "./utilities/ui";

export default function CounterDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    barCounterService
      .get(id)
      .then(setData)
      .catch((error) =>
        toast.error(error.response?.data?.message || "Counter not found"),
      )
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return <div className="p-8 text-slate-500">Loading counter...</div>;
  if (!data)
    return <div className="p-8 text-rose-600">Counter could not be loaded.</div>;

  const { counter, today } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={counter.name}
        subtitle={counter.location || "Bar counter"}
        actions={
          <Link to="/bar/counters" className={secondaryButton}>
            <ArrowLeft size={15} /> All counters
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          label="Today's sales"
          value={money(today.sales)}
          icon={<Banknote size={18} />}
          tone="amber"
        />
        <StatCard
          label="Orders today"
          value={today.orders}
          icon={<ClipboardList size={18} />}
          tone="sky"
        />
        <StatCard
          label="Open orders"
          value={today.open}
          icon={<ClipboardList size={18} />}
          tone="violet"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Counter profile</h3>
          <dl className="text-sm space-y-2">
            {[
              ["Status", counter.isActive ? "Active" : "Inactive"],
              ["Code", counter.code || "—"],
              ["Stock location", counter.stockLocation || "Bar Store"],
              ["Description", counter.description || "—"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-slate-800 text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
            <Users size={16} className="text-amber-500" /> Assigned staff
          </h3>
          {counter.assignedStaff?.length ? (
            <div className="space-y-2">
              {counter.assignedStaff.map((member) => (
                <div
                  key={member._id}
                  className="flex items-center justify-between text-sm border-b border-slate-50 last:border-0 py-2"
                >
                  <div>
                    <p className="font-medium text-slate-800">
                      {member.firstName} {member.lastName}
                    </p>
                    <p className="text-[11px] text-slate-500">{member.email}</p>
                  </div>
                  <StatusPill status={member.role} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No staff assigned"
              description="Assign bar staff to this counter from the staff screen."
              icon={<Users size={24} />}
            />
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to={`/bar/orders?counterId=${counter._id}`} className={secondaryButton}>
          View counter orders
        </Link>
        <Link to={`/bar/pos?counterId=${counter._id}`} className={secondaryButton}>
          Open POS for this counter
        </Link>
      </div>
    </div>
  );
}
