import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineArrowRight, HiOutlineAdjustments } from "react-icons/hi";
import { reportService } from "../../services/reports/reportService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  buttonSecondary,
} from "../security/components/UI";
import { useAuth } from "../../context/AuthContext";

const MODULE_LABELS = {
  FINANCE: "Finance",
  RECEPTION: "Reception",
  RESTAURANT: "Restaurant",
  BAR: "Bar",
  KITCHEN: "Kitchen",
  INVENTORY: "Inventory",
  HR: "Human Resources",
};

const MODULE_ORDER = ["FINANCE", "RECEPTION", "RESTAURANT", "BAR", "KITCHEN", "INVENTORY", "HR"];

export default function ReportCatalog() {
  const { hasPermission } = useAuth();
  const [data, setData] = useState({ catalog: [], datasets: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    reportService
      .getCatalog()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(errorMessage(err, "Failed to load reports")))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return <div className="text-center py-12 text-slate-500">Loading report library…</div>;
  if (error)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  const grouped = MODULE_ORDER.map((module) => ({
    module,
    label: MODULE_LABELS[module] || module,
    reports: (data.catalog || []).filter((entry) => entry.module === module),
  })).filter((group) => group.reports.length);

  return (
    <div>
      <PageHeader
        title="Report library"
        subtitle="Every report is generated from live module data and posted finance records"
        actions={
          hasPermission("reports.custom.create") && data.datasets?.length ? (
            <Link to="/reports/custom" className={buttonSecondary}>
              <HiOutlineAdjustments className="w-4 h-4" /> Custom report builder
            </Link>
          ) : null
        }
      />

      {!grouped.length && (
        <Panel>
          <p className="p-6 text-sm text-slate-500">
            No reports are available for your role yet. Ask an administrator to grant a
            reporting permission.
          </p>
        </Panel>
      )}

      <div className="space-y-8">
        {grouped.map((group) => (
          <section key={group.module}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-3">
              {group.label}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {group.reports.map((entry) => (
                <Link
                  key={entry.key}
                  to={`/reports/view/${entry.key}`}
                  className="block bg-white rounded-xl border border-slate-200 p-5 hover:border-primary-300 hover:shadow-sm transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-slate-800">{entry.name}</h3>
                    <HiOutlineArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                  </div>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    {entry.description}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-3">{entry.permission}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
