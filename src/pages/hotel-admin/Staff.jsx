import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import { useAuth } from "../../context/AuthContext";
import {
  PageHeader,
  Panel,
  Badge,
  Modal,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonSecondary,
} from "../security/components/UI";

const money = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

const nameList = (rows) =>
  (rows || []).map((row) => row.name).join(", ") || "—";

export default function HotelStaff() {
  const { hasPermission } = useAuth();
  const canViewSalary =
    hasPermission("finance.payroll.view") ||
    hasPermission("hr.employees.salary.view");

  const [filters, setFilters] = useState({ q: "", status: "", propertyId: "" });
  const [properties, setProperties] = useState([]);
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detail, setDetail] = useState(null);
  const [salary, setSalary] = useState(null);
  const [salaryState, setSalaryState] = useState({ loading: false, error: "" });

  const load = (nextPage = page) => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getStaff({ ...filters, page: nextPage, limit: 25 })
      .then((res) => {
        setData(res.data.data);
        setPage(nextPage);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load staff")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    hotelAdminService
      .getProperties()
      .then((res) => setProperties(res.data.data.records || []))
      .catch(() => setProperties([]));
  }, []);

  const openDetail = async (staff) => {
    setDetail({ staff, loading: true });
    setSalary(null);
    setSalaryState({ loading: canViewSalary, error: "" });
    try {
      const res = await hotelAdminService.getStaffMember(staff._id);
      setDetail({ staff: res.data.data.staff, loading: false });
    } catch (err) {
      setDetail({
        staff,
        loading: false,
        error: errorMessage(err, "Failed to load this staff member"),
      });
    }

    if (!canViewSalary) return;
    hotelAdminService
      .getStaffSalary(staff._id)
      .then((res) => {
        setSalary(res.data.data);
        setSalaryState({ loading: false, error: "" });
      })
      .catch((err) =>
        setSalaryState({
          loading: false,
          error: errorMessage(err, "Salary information is not available"),
        }),
      );
  };

  const summary = data?.summary || {};
  const records = data?.records || [];

  const submit = (event) => {
    event.preventDefault();
    load(1);
  };

  return (
    <div>
      <PageHeader
        title="Staff administration"
        subtitle="Assignments, reporting lines and account status over the existing staff accounts"
        actions={
          <>
            <Link
              to="/hotel-admin/users"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700"
            >
              Staff accounts
            </Link>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => load()}
            >
              Refresh
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          ["Staff accounts", summary.total || 0, ""],
          ["Active", summary.active || 0, ""],
          ["No department", summary.withoutDepartment || 0, "amber"],
          ["Department managers", summary.departmentManagers || 0, ""],
        ].map(([label, value, tone]) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200 p-4"
          >
            <p className="text-xs text-slate-500 uppercase tracking-wide">
              {label}
            </p>
            <p
              className={`text-2xl font-bold mt-1 ${
                tone === "amber" && value ? "text-amber-600" : "text-slate-800"
              }`}
            >
              {value}
            </p>
          </div>
        ))}
      </div>

      <Panel className="mb-6">
        <form
          onSubmit={submit}
          className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Search
            </span>
            <input
              className={inputClass}
              value={filters.q}
              onChange={(event) =>
                setFilters((current) => ({ ...current, q: event.target.value }))
              }
              placeholder="Name, email or phone"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Status
            </span>
            <select
              className={inputClass}
              value={filters.status}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  status: event.target.value,
                }))
              }
            >
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="DISABLED">Disabled</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Property
            </span>
            <select
              className={inputClass}
              value={filters.propertyId}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  propertyId: event.target.value,
                }))
              }
            >
              <option value="">All properties</option>
              {properties.map((property) => (
                <option key={property._id} value={property._id}>
                  {property.name} ({property.code})
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={buttonSecondary} disabled={loading}>
            {loading ? "Loading…" : "Apply filters"}
          </button>
        </form>
      </Panel>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Staff</th>
                <th className={thClass}>Role</th>
                <th className={thClass}>Departments</th>
                <th className={thClass}>Properties</th>
                <th className={thClass}>Manages</th>
                <th className={thClass}>Status</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!records.length ? (
                <EmptyRow
                  colSpan={7}
                  message="No staff accounts match these filters."
                />
              ) : (
                records.map((staff) => (
                  <tr key={staff._id}>
                    <td className={tdClass}>
                      <span className="font-medium text-slate-800">
                        {staff.name}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {staff.email}
                      </span>
                    </td>
                    <td className={tdClass}>
                      {String(staff.role).replace(/_/g, " ")}
                    </td>
                    <td className={tdClass}>{nameList(staff.departments)}</td>
                    <td className={tdClass}>{nameList(staff.properties)}</td>
                    <td className={tdClass}>
                      {staff.managesDepartments.length
                        ? nameList(staff.managesDepartments)
                        : "—"}
                    </td>
                    <td className={tdClass}>
                      <Badge value={staff.status} />
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <button
                        type="button"
                        className={buttonSecondary}
                        onClick={() => openDetail(staff)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data?.pagination} onChange={load} />
      </Panel>

      <p className="mt-4 text-xs text-slate-500">
        Creating, editing and disabling accounts happens in Staff accounts,
        where the Security permission checks apply.
      </p>

      <Modal
        open={Boolean(detail)}
        wide
        title={detail?.staff?.name || "Staff member"}
        onClose={() => setDetail(null)}
        footer={
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setDetail(null)}
          >
            Close
          </button>
        }
      >
        {detail?.loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : detail?.error ? (
          <p className="text-sm text-rose-600">{detail.error}</p>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] uppercase text-slate-400">Email</p>
                <p className="text-slate-700">{detail?.staff?.email}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-slate-400">Phone</p>
                <p className="text-slate-700">{detail?.staff.phone || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-slate-400">Role</p>
                <p className="text-slate-700">
                  {String(detail?.staff.role).replace(/_/g, " ")}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-slate-400">Status</p>
                <Badge value={detail?.staff.status} />
              </div>
              <div>
                <p className="text-[11px] uppercase text-slate-400">
                  Departments
                </p>
                <p className="text-slate-700">
                  {nameList(detail?.staff.departments)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-slate-400">Outlets</p>
                <p className="text-slate-700">
                  {nameList(detail?.staff.outlets)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-slate-400">
                  Properties
                </p>
                <p className="text-slate-700">
                  {nameList(detail?.staff.properties)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-slate-400">Manages</p>
                <p className="text-slate-700">
                  {nameList(detail?.staff.managesDepartments)}
                  {console.log(detail, "details")}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-2">
                Salary and payroll
              </h3>
              {!canViewSalary ? (
                <p className="text-xs text-slate-500">
                  Salary and payroll need finance.payroll.view or
                  hr.employees.salary.view.
                </p>
              ) : salaryState.loading ? (
                <p className="text-xs text-slate-500">Loading salary…</p>
              ) : salaryState.error ? (
                <p className="text-xs text-rose-600">{salaryState.error}</p>
              ) : (
                <div className="space-y-3">
                  {salary?.compensation ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      {[
                        ["Basic", money(salary.compensation.basicSalary)],
                        ["Allowances", money(salary.compensation.allowances)],
                        [
                          "Gross / month",
                          money(salary.compensation.grossMonthly),
                        ],
                        ["Tax rate", `${salary.compensation.taxRate}%`],
                        ["Pension rate", `${salary.compensation.pensionRate}%`],
                        ["Payment", salary.compensation.paymentMethod || "—"],
                        ["Bank", salary.compensation.bankName || "—"],
                        ["Account", salary.compensation.accountNumber || "—"],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-lg bg-slate-50 px-3 py-2"
                        >
                          <p className="text-[10px] uppercase text-slate-400">
                            {label}
                          </p>
                          <p className="text-slate-800 font-medium">{value}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No compensation record is configured for this staff
                      member.
                    </p>
                  )}

                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-1">
                      Recent payroll
                    </p>
                    {!(salary?.payrollHistory || []).length ? (
                      <p className="text-xs text-slate-500">
                        No payroll runs yet.
                      </p>
                    ) : (
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-slate-500 uppercase">
                          <tr>
                            <th className={thClass}>Period</th>
                            <th className={thClass}>Status</th>
                            <th className={thClass}>Gross</th>
                            <th className={thClass}>Deductions</th>
                            <th className={thClass}>Net</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {salary.payrollHistory.map((row) => (
                            <tr key={row.payrollId}>
                              <td className={tdClass}>{row.periodKey}</td>
                              <td className={tdClass}>
                                <Badge value={row.status} />
                              </td>
                              <td className={tdClass}>{money(row.grossPay)}</td>
                              <td className={tdClass}>
                                {money(row.deductions)}
                              </td>
                              <td className={tdClass}>{money(row.netPay)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                  {(salary?.notes || []).map((note) => (
                    <p key={note} className="text-[11px] text-slate-400">
                      {note}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
