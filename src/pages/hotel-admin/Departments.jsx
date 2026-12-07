import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { securityService } from "../../services/security/securityService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  Badge,
  Modal,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
  buttonDanger,
  confirmAction,
} from "../security/components/UI";
import { useAuth } from "../../context/AuthContext";

const DEPARTMENT_TYPES = [
  "FRONT_OFFICE",
  "HOUSEKEEPING",
  "FOOD_BEVERAGE",
  "KITCHEN",
  "BAR",
  "FINANCE",
  "HUMAN_RESOURCES",
  "MAINTENANCE",
  "SECURITY",
  "SALES_MARKETING",
  "PROCUREMENT",
  "ADMINISTRATION",
  "OTHER",
];

const EMPTY_FORM = {
  name: "",
  code: "",
  type: "OTHER",
  description: "",
  propertyId: "",
  parentDepartmentId: "",
  managerId: "",
  contact: { phone: "", email: "" },
  costCenter: "",
};

const toForm = (department) => ({
  ...EMPTY_FORM,
  ...department,
  propertyId: department?.propertyId?._id || department?.propertyId || "",
  parentDepartmentId: department?.parentDepartmentId || "",
  managerId: department?.managerId?._id || department?.managerId || "",
  contact: { ...EMPTY_FORM.contact, ...(department?.contact || {}) },
});

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export default function HotelDepartments() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("hotel.departments.manage");
  const canListUsers = hasPermission("security.users.view");

  const [records, setRecords] = useState([]);
  const [properties, setProperties] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([
      hotelAdminService.getDepartments(statusFilter ? { status: statusFilter } : {}),
      hotelAdminService.getProperties(),
    ])
      .then(([departmentRes, propertyRes]) => {
        setRecords(departmentRes.data.data.records || []);
        setProperties(propertyRes.data.data.records || []);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load departments")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useEffect(() => {
    if (!canListUsers) return;
    securityService
      .getUsers({ limit: 200, status: "ACTIVE" })
      .then((res) => setStaff(res.data.data.records || []))
      .catch(() => setStaff([]));
  }, [canListUsers]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, contact: { ...EMPTY_FORM.contact } });
    setModalOpen(true);
  };

  const openEdit = (department) => {
    setEditing(department);
    setForm(toForm(department));
    setModalOpen(true);
  };

  const setField = (path, value) => {
    setForm((current) => {
      const next = { ...current };
      const keys = path.split(".");
      if (keys.length === 1) next[keys[0]] = value;
      else next[keys[0]] = { ...current[keys[0]], [keys[1]]: value };
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        propertyId: form.propertyId || null,
        parentDepartmentId: form.parentDepartmentId || null,
        managerId: form.managerId || null,
      };
      if (editing) {
        const res = await hotelAdminService.updateDepartment(editing._id, payload);
        toast.success(res.data.message);
      } else {
        const res = await hotelAdminService.createDepartment(payload);
        toast.success(res.data.message);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save the department"));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (department, status) => {
    if (!confirmAction(`Change ${department.name} to ${status.toLowerCase()}?`)) return;
    const reason = window.prompt("Reason for this change (optional)", "");
    if (reason === null) return;
    try {
      const res = await hotelAdminService.setDepartmentStatus(
        department._id,
        status,
        reason,
      );
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to change the department status"));
    }
  };

  const parentOptions = records.filter(
    (department) =>
      department.status === "ACTIVE" && department._id !== editing?._id,
  );

  if (loading && !records.length)
    return <div className="text-center py-12 text-slate-500">Loading departments…</div>;
  if (error) return <div className="text-center py-12 text-rose-600">{error}</div>;

  return (
    <div>
      <PageHeader
        title="Departments"
        subtitle="Operating departments, their managers and headcount"
        actions={
          <>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={`${inputClass} w-auto`}
            >
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <button type="button" className={buttonSecondary} onClick={load}>
              Refresh
            </button>
            {canManage && (
              <button type="button" className={buttonPrimary} onClick={openCreate}>
                Add department
              </button>
            )}
          </>
        }
      />

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Department</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Property</th>
                <th className={thClass}>Manager</th>
                <th className={thClass}>Staff</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!records.length ? (
                <EmptyRow colSpan={7} message="No departments have been created yet." />
              ) : (
                records.map((department) => (
                  <tr key={department._id}>
                    <td className={tdClass}>
                      <span className="font-medium text-slate-800">
                        {department.name}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {department.code}
                        {department.parentDepartmentId ? " • sub-department" : ""}
                      </span>
                    </td>
                    <td className={tdClass}>
                      {String(department.type).replace(/_/g, " ")}
                    </td>
                    <td className={tdClass}>
                      {department.propertyId?.name || "Hotel-wide"}
                    </td>
                    <td className={tdClass}>
                      {department.managerId
                        ? `${department.managerId.firstName || ""} ${
                            department.managerId.lastName || ""
                          }`.trim()
                        : "—"}
                    </td>
                    <td className={tdClass}>{department.staffCount || 0}</td>
                    <td className={tdClass}>
                      <Badge value={department.status} />
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {canManage ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={buttonSecondary}
                            onClick={() => openEdit(department)}
                          >
                            Edit
                          </button>
                          {department.status === "ACTIVE" ? (
                            <button
                              type="button"
                              className={buttonDanger}
                              onClick={() => changeStatus(department, "INACTIVE")}
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={buttonSecondary}
                              onClick={() => changeStatus(department, "ACTIVE")}
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Read only</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={modalOpen}
        wide
        title={editing ? `Edit ${editing.name}` : "Add department"}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="department-form"
              className={buttonPrimary}
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Create department"}
            </button>
          </>
        }
      >
        <form id="department-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Department name">
              <input
                className={inputClass}
                required
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
              />
            </Field>
            <Field label="Department code">
              <input
                className={inputClass}
                required
                value={form.code}
                onChange={(event) => setField("code", event.target.value)}
              />
            </Field>
            <Field label="Type">
              <select
                className={inputClass}
                value={form.type}
                onChange={(event) => setField("type", event.target.value)}
              >
                {DEPARTMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Property"
              hint="Leave empty for a hotel-level department"
            >
              <select
                className={inputClass}
                value={form.propertyId}
                onChange={(event) => setField("propertyId", event.target.value)}
              >
                <option value="">Hotel-wide</option>
                {properties.map((property) => (
                  <option key={property._id} value={property._id}>
                    {property.name} ({property.code})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Parent department" hint="Optional reporting line">
              <select
                className={inputClass}
                value={form.parentDepartmentId}
                onChange={(event) =>
                  setField("parentDepartmentId", event.target.value)
                }
              >
                <option value="">None</option>
                {parentOptions.map((department) => (
                  <option key={department._id} value={department._id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </Field>
            {canListUsers ? (
              <Field label="Manager">
                <select
                  className={inputClass}
                  value={form.managerId}
                  onChange={(event) => setField("managerId", event.target.value)}
                >
                  <option value="">Unassigned</option>
                  {staff.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.firstName} {user.lastName} ({user.role})
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field
                label="Manager"
                hint="Changing the manager needs user administration access"
              >
                <input
                  className={inputClass}
                  disabled
                  value={
                    editing?.managerId
                      ? `${editing.managerId.firstName || ""} ${
                          editing.managerId.lastName || ""
                        }`.trim()
                      : "Unassigned"
                  }
                />
              </Field>
            )}
            <Field label="Cost centre">
              <input
                className={inputClass}
                value={form.costCenter}
                onChange={(event) => setField("costCenter", event.target.value)}
              />
            </Field>
            <Field label="Contact phone">
              <input
                className={inputClass}
                value={form.contact.phone}
                onChange={(event) => setField("contact.phone", event.target.value)}
              />
            </Field>
            <Field label="Contact email">
              <input
                type="email"
                className={inputClass}
                value={form.contact.email}
                onChange={(event) => setField("contact.email", event.target.value)}
              />
            </Field>
            <div className="md:col-span-2">
              <Field label="Description">
                <textarea
                  className={`${inputClass} h-20`}
                  value={form.description}
                  onChange={(event) => setField("description", event.target.value)}
                />
              </Field>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
