import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { workforceService } from "../../services/hotelAdmin/workforceService";
import { departmentSettingsService } from "../../services/hotelAdmin/departmentSettingsService";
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

/**
 * Central people administration.
 *
 * One screen for the four things that used to be scattered: the login account,
 * the employee record, the department postings and the managerial positions.
 * Creating an employee record alone grants no access; access is the account's
 * role plus its postings.
 */

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

const EMPTY_FORM = {
  createAccount: true,
  createEmployee: true,
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  role: "RECEPTIONIST",
  departmentId: "",
  jobTitle: "",
  password: "",
};

const formatDate = (value) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString();
  } catch (error) {
    return "—";
  }
};

export default function HotelPeople() {
  const { hasPermission } = useAuth();
  const canManage =
    hasPermission("security.users.manage") ||
    hasPermission("department.staff.manage");
  const canReadRoles = hasPermission("security.users.view");

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({});
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ q: "", departmentId: "", status: "" });

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);

  const [selected, setSelected] = useState(null);
  const [accessForm, setAccessForm] = useState({ role: "", permissions: "" });
  const [postingForm, setPostingForm] = useState({
    departmentId: "",
    jobTitle: "",
    effectiveFrom: "",
  });
  const [transferForm, setTransferForm] = useState({
    fromDepartmentId: "",
    toDepartmentId: "",
    jobTitle: "",
    reason: "",
  });

  const load = () => {
    setLoading(true);
    setError("");
    workforceService
      .listPeople({ ...filters, limit: 100 })
      .then((res) => {
        setRecords(res.data.data?.records || []);
        setSummary(res.data.data?.summary || {});
      })
      .catch((err) => setError(errorMessage(err, "Failed to load people")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    departmentSettingsService
      .listDepartments()
      .then((res) => setDepartments(res.data.data?.records || []))
      .catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    if (!canReadRoles) return;
    securityService
      .getRoles({ limit: 100 })
      .then((res) => setRoles(res.data.data?.records || []))
      .catch(() => setRoles([]));
  }, [canReadRoles]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.departmentId, filters.status]);

  const roleOptions = useMemo(() => {
    if (roles.length) return roles.map((role) => ({ key: role.key, name: role.name }));
    return [
      { key: "RECEPTIONIST", name: "Receptionist" },
      { key: "MANAGER", name: "General Manager" },
      { key: "RESTAURANT_MANAGER", name: "Restaurant Manager" },
      { key: "FINANCE_MANAGER", name: "Finance Manager" },
      { key: "HOUSEKEEPING_MANAGER", name: "Housekeeping Manager" },
      { key: "STORE_MANAGER", name: "Store Manager" },
      { key: "CHEF", name: "Chef" },
      { key: "WAITER", name: "Waiter" },
    ];
  }, [roles]);

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      departmentId: departments[0]?._id || "",
    });
    setCreatedCredentials(null);
    setCreateOpen(true);
  };

  const submitCreate = async (event) => {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error("First and last name are required");
      return;
    }
    if (form.createAccount && !form.email.trim()) {
      toast.error("An email is required to create a login account");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.createAccount ? form.email : form.email || undefined,
        phone: form.phone,
        createAccount: form.createAccount,
        createEmployee: form.createEmployee,
        jobTitle: form.jobTitle,
        departmentId: form.departmentId || undefined,
        departmentIds: form.departmentId ? [form.departmentId] : [],
      };
      if (form.createAccount) {
        payload.role = form.role;
        if (form.password.trim()) payload.password = form.password.trim();
      }

      const res = await workforceService.createPerson(payload);
      const data = res.data.data;
      toast.success(data.message || "Person saved");
      setCreatedCredentials(
        data.temporaryPassword
          ? { email: data.user?.email, password: data.temporaryPassword }
          : null,
      );
      if (!data.temporaryPassword) setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to create the person"));
    } finally {
      setSaving(false);
    }
  };

  const openPerson = (person) => {
    setSelected(person);
    setAccessForm({
      role: person.role || "",
      permissions: (person.permissions || []).join(", "),
    });
    setPostingForm({
      departmentId: departments[0]?._id || "",
      jobTitle: "",
      effectiveFrom: "",
    });
    const activePosting = (person.assignments || [])[0];
    setTransferForm({
      fromDepartmentId: activePosting?.department?._id || "",
      toDepartmentId: "",
      jobTitle: "",
      reason: "",
    });
  };

  const refreshSelected = async (userId) => {
    const res = await workforceService.listPeople({ q: "", limit: 100 });
    const fresh = (res.data.data?.records || []).find(
      (row) => String(row._id) === String(userId),
    );
    if (fresh) setSelected(fresh);
    setRecords(res.data.data?.records || []);
  };

  const saveAccess = async () => {
    if (!selected) return;
    try {
      const permissions = accessForm.permissions
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      await workforceService.updateAccess(selected._id, {
        role: accessForm.role,
        permissions,
      });
      toast.success("Access updated");
      await refreshSelected(selected._id);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to update access"));
    }
  };

  const changeStatus = async (status) => {
    if (!selected) return;
    if (
      status !== "ACTIVE" &&
      !confirmAction(`Set ${selected.firstName}'s account to ${status.toLowerCase()}?`)
    )
      return;
    try {
      await workforceService.setStatus(selected._id, status);
      toast.success(`Account ${status.toLowerCase()}`);
      await refreshSelected(selected._id);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to change the account status"));
    }
  };

  const addPosting = async (event) => {
    event.preventDefault();
    if (!selected || !postingForm.departmentId) {
      toast.error("Choose a department");
      return;
    }
    try {
      await workforceService.assignDepartment(selected._id, {
        departmentId: postingForm.departmentId,
        jobTitle: postingForm.jobTitle,
        effectiveFrom: postingForm.effectiveFrom || undefined,
      });
      toast.success("Department assignment saved");
      setPostingForm({ departmentId: "", jobTitle: "", effectiveFrom: "" });
      await refreshSelected(selected._id);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to assign the department"));
    }
  };

  const endPosting = async (assignment) => {
    if (!confirmAction(`End this posting in ${assignment.department?.name}?`)) return;
    try {
      await workforceService.endAssignment(
        selected._id,
        assignment._id,
        "Ended from the people screen",
      );
      toast.success("Posting ended");
      await refreshSelected(selected._id);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to end the posting"));
    }
  };

  const submitTransfer = async (event) => {
    event.preventDefault();
    if (!selected || !transferForm.fromDepartmentId || !transferForm.toDepartmentId) {
      toast.error("Choose the source and destination departments");
      return;
    }
    try {
      await workforceService.transfer(selected._id, transferForm);
      toast.success("Person transferred");
      setTransferForm({
        fromDepartmentId: "",
        toDepartmentId: "",
        jobTitle: "",
        reason: "",
      });
      await refreshSelected(selected._id);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to transfer"));
    }
  };

  const activePostings = selected?.assignments || [];
  const appointmentRows = selected?.appointments || [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="People"
        subtitle="Accounts, employee records, department postings and managerial positions in one place"
        actions={
          canManage && (
            <button type="button" className={buttonPrimary} onClick={openCreate}>
              Add person
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "People with accounts", value: summary.total ?? "—" },
          { label: "Active postings", value: summary.activeAssignments ?? "—" },
          { label: "Managerial positions", value: summary.activeAppointments ?? "—" },
          { label: "Unassigned accounts", value: summary.unassigned ?? "—" },
        ].map((stat) => (
          <Panel key={stat.label} className="p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              {stat.label}
            </p>
            <p className="text-2xl font-semibold text-slate-800 mt-1">{stat.value}</p>
          </Panel>
        ))}
      </div>

      <Panel className="p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[180px]">
            <Field label="Search">
              <input
                className={inputClass}
                value={filters.q}
                placeholder="Name, email or phone"
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, q: event.target.value }))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") load();
                }}
              />
            </Field>
          </div>
          <div className="min-w-[180px]">
            <Field label="Department">
              <select
                className={inputClass}
                value={filters.departmentId}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, departmentId: event.target.value }))
                }
              >
                <option value="">All departments</option>
                {departments.map((department) => (
                  <option key={department._id} value={department._id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="min-w-[140px]">
            <Field label="Status">
              <select
                className={inputClass}
                value={filters.status}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, status: event.target.value }))
                }
              >
                <option value="">All</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="DISABLED">Disabled</option>
              </select>
            </Field>
          </div>
          <button type="button" className={buttonSecondary} onClick={load}>
            Apply
          </button>
        </div>
      </Panel>

      {error && (
        <Panel className="p-4 text-sm text-red-600">{error}</Panel>
      )}

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className={thClass}>Person</th>
                <th className={thClass}>Account</th>
                <th className={thClass}>Employee record</th>
                <th className={thClass}>Departments</th>
                <th className={thClass}>Manager of</th>
                <th className={thClass}>Status</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <EmptyRow colSpan={7} message="Loading people…" />
              )}
              {!loading && !records.length && (
                <EmptyRow colSpan={7} message="No people match these filters" />
              )}
              {!loading &&
                records.map((person) => (
                  <tr key={person._id}>
                    <td className={tdClass}>
                      <p className="font-medium text-slate-800">
                        {person.firstName} {person.lastName}
                      </p>
                      <p className="text-[11px] text-slate-500">{person.email}</p>
                    </td>
                    <td className={tdClass}>
                      <Badge value={person.role} />
                    </td>
                    <td className={tdClass}>
                      {person.employee ? (
                        <>
                          <p className="text-slate-700">{person.employee.jobTitle || "—"}</p>
                          <p className="text-[11px] text-slate-500">
                            {person.employee.employeeNumber}
                          </p>
                        </>
                      ) : (
                        <span className="text-slate-400">No HR record</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      {(person.assignments || []).length ? (
                        <div className="flex flex-wrap gap-1">
                          {person.assignments.map((assignment) => (
                            <span
                              key={assignment._id}
                              className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                            >
                              {assignment.department?.name || "Department"}
                              {assignment.jobTitle ? ` · ${assignment.jobTitle}` : ""}
                            </span>
                          ))}
                        </div>
                      ) : (person.departments || []).length ? (
                        <div className="flex flex-wrap gap-1">
                          {person.departments.map((department) => (
                            <span
                              key={department._id}
                              className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700"
                              title="Scope from before posting records existed"
                            >
                              {department.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      {(person.managerOf || []).length ? (
                        <span className="text-slate-700">
                          {person.managerOf.join(", ")}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <Badge value={person.status} />
                    </td>
                    <td className={tdClass}>
                      <button
                        type="button"
                        className="text-primary-600 hover:underline"
                        onClick={() => openPerson(person)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={createOpen}
        title="Add a person"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setCreateOpen(false)}
            >
              {createdCredentials ? "Close" : "Cancel"}
            </button>
            {!createdCredentials && (
              <button
                type="submit"
                form="create-person-form"
                className={buttonPrimary}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save person"}
              </button>
            )}
          </>
        }
      >
        {createdCredentials ? (
          <div className="space-y-3 text-sm text-slate-700">
            <p className="font-medium">The account was created.</p>
            <p className="text-slate-600">
              Share these credentials with {createdCredentials.email} in person.
              The password is shown once.
            </p>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 font-mono text-xs">
              <p>Email: {createdCredentials.email}</p>
              <p>Password: {createdCredentials.password}</p>
            </div>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setCreatedCredentials(null)}
            >
              Add another person
            </button>
          </div>
        ) : (
          <form id="create-person-form" className="space-y-3" onSubmit={submitCreate}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name">
                <input
                  className={inputClass}
                  value={form.firstName}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, firstName: event.target.value }))
                  }
                />
              </Field>
              <Field label="Last name">
                <input
                  className={inputClass}
                  value={form.lastName}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, lastName: event.target.value }))
                  }
                />
              </Field>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 space-y-2">
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.createAccount}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      createAccount: event.target.checked,
                      createEmployee: event.target.checked ? prev.createEmployee : true,
                    }))
                  }
                />
                <span>
                  Create a login account
                  <span className="block text-[11px] text-slate-500">
                    Without an account the person is an employee record only and
                    receives no access.
                  </span>
                </span>
              </label>
              {form.createAccount && (
                <label className="flex items-start gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.createEmployee}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        createEmployee: event.target.checked,
                      }))
                    }
                  />
                  <span>
                    Also create the HR employee record
                    <span className="block text-[11px] text-slate-500">
                      Recommended: the posting history hangs off the employee file.
                    </span>
                  </span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label={form.createAccount ? "Email" : "Email (optional)"}
                hint={form.createAccount ? "Used as the login name" : undefined}
              >
                <input
                  type="email"
                  className={inputClass}
                  value={form.email}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, email: event.target.value }))
                  }
                />
              </Field>
              <Field label="Phone">
                <input
                  className={inputClass}
                  value={form.phone}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, phone: event.target.value }))
                  }
                />
              </Field>
            </div>

            {form.createAccount && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="System role">
                  <select
                    className={inputClass}
                    value={form.role}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, role: event.target.value }))
                    }
                  >
                    {roleOptions.map((role) => (
                      <option key={role.key} value={role.key}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Initial password" hint="Leave blank to generate one">
                  <input
                    className={inputClass}
                    value={form.password}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, password: event.target.value }))
                    }
                  />
                </Field>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field label="First department" hint="Optional; more can be added later">
                <select
                  className={inputClass}
                  value={form.departmentId}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, departmentId: event.target.value }))
                  }
                >
                  <option value="">No department</option>
                  {departments.map((department) => (
                    <option key={department._id} value={department._id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Job title">
                <input
                  className={inputClass}
                  value={form.jobTitle}
                  placeholder="Front Desk Agent"
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, jobTitle: event.target.value }))
                  }
                />
              </Field>
            </div>

            <p className="text-[11px] text-slate-500">
              A role decides what the system allows; a department posting decides
              where it applies. Managerial positions are appointed separately.
            </p>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(selected)}
        title={
          selected
            ? `${selected.firstName} ${selected.lastName} · ${selected.email}`
            : "Person"
        }
        onClose={() => setSelected(null)}
        wide
        footer={
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setSelected(null)}
          >
            Close
          </button>
        }
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge value={selected.status} />
              <span>Role: {selected.role}</span>
              {selected.employee && (
                <span>
                  Employee {selected.employee.employeeNumber} ·{" "}
                  {selected.employee.jobTitle || "no job title"}
                </span>
              )}
            </div>

            {canManage && (
              <section className="rounded-lg border border-slate-200 p-3">
                <h3 className="text-sm font-semibold text-slate-800 mb-2">
                  Account access
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="System role">
                    <select
                      className={inputClass}
                      value={accessForm.role}
                      onChange={(event) =>
                        setAccessForm((prev) => ({ ...prev, role: event.target.value }))
                      }
                    >
                      {roleOptions.map((role) => (
                        <option key={role.key} value={role.key}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label="Extra permissions"
                    hint="Comma separated; role presets still apply"
                  >
                    <input
                      className={inputClass}
                      value={accessForm.permissions}
                      onChange={(event) =>
                        setAccessForm((prev) => ({
                          ...prev,
                          permissions: event.target.value,
                        }))
                      }
                    />
                  </Field>
                </div>
                <div className="flex flex-wrap justify-between gap-2 mt-3">
                  <div className="flex gap-2">
                    {selected.status === "ACTIVE" ? (
                      <>
                        <button
                          type="button"
                          className={buttonDanger}
                          onClick={() => changeStatus("SUSPENDED")}
                        >
                          Suspend access
                        </button>
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => changeStatus("DISABLED")}
                        >
                          Disable
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className={buttonSecondary}
                        onClick={() => changeStatus("ACTIVE")}
                      >
                        Reactivate
                      </button>
                    )}
                  </div>
                  <button type="button" className={buttonPrimary} onClick={saveAccess}>
                    Save access
                  </button>
                </div>
              </section>
            )}

            <section>
              <h3 className="text-sm font-semibold text-slate-800 mb-2">
                Department postings
              </h3>
              {activePostings.length ? (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {activePostings.map((assignment) => (
                    <div
                      key={assignment._id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                    >
                      <div>
                        <p className="text-slate-800">
                          {assignment.department?.name}
                          {assignment.jobTitle ? ` · ${assignment.jobTitle}` : ""}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {assignment.property?.name || "Hotel level"} · since{" "}
                          {formatDate(assignment.effectiveFrom)}
                        </p>
                      </div>
                      {canManage && (
                        <button
                          type="button"
                          className="text-xs text-red-600 hover:underline"
                          onClick={() => endPosting(assignment)}
                        >
                          End posting
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500 text-xs space-y-1">
                  <p>
                    No active postings. The account can sign in but has no department
                    scope.
                  </p>
                  {(selected.departments || []).length > 0 && (
                    <p className="text-amber-700">
                      Scope from before posting records existed:{" "}
                      {selected.departments.map((row) => row.name).join(", ")}. Assign
                      the department below to start a posting record.
                    </p>
                  )}
                </div>
              )}

              {canManage && (
                <form
                  className="grid grid-cols-4 gap-2 items-end mt-3"
                  onSubmit={addPosting}
                >
                  <Field label="Assign department">
                    <select
                      className={inputClass}
                      value={postingForm.departmentId}
                      onChange={(event) =>
                        setPostingForm((prev) => ({
                          ...prev,
                          departmentId: event.target.value,
                        }))
                      }
                    >
                      <option value="">Choose…</option>
                      {departments.map((department) => (
                        <option key={department._id} value={department._id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Job title">
                    <input
                      className={inputClass}
                      value={postingForm.jobTitle}
                      onChange={(event) =>
                        setPostingForm((prev) => ({
                          ...prev,
                          jobTitle: event.target.value,
                        }))
                      }
                    />
                  </Field>
                  <Field label="Effective from">
                    <input
                      type="date"
                      className={inputClass}
                      value={postingForm.effectiveFrom}
                      onChange={(event) =>
                        setPostingForm((prev) => ({
                          ...prev,
                          effectiveFrom: event.target.value,
                        }))
                      }
                    />
                  </Field>
                  <button type="submit" className={buttonPrimary}>
                    Assign
                  </button>
                </form>
              )}
            </section>

            {canManage && activePostings.length > 0 && (
              <section className="rounded-lg border border-slate-200 p-3">
                <h3 className="text-sm font-semibold text-slate-800 mb-2">
                  Transfer between departments
                </h3>
                <form className="grid grid-cols-4 gap-2 items-end" onSubmit={submitTransfer}>
                  <Field label="From">
                    <select
                      className={inputClass}
                      value={transferForm.fromDepartmentId}
                      onChange={(event) =>
                        setTransferForm((prev) => ({
                          ...prev,
                          fromDepartmentId: event.target.value,
                        }))
                      }
                    >
                      <option value="">Choose…</option>
                      {activePostings.map((assignment) => (
                        <option
                          key={assignment._id}
                          value={assignment.department?._id}
                        >
                          {assignment.department?.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="To">
                    <select
                      className={inputClass}
                      value={transferForm.toDepartmentId}
                      onChange={(event) =>
                        setTransferForm((prev) => ({
                          ...prev,
                          toDepartmentId: event.target.value,
                        }))
                      }
                    >
                      <option value="">Choose…</option>
                      {departments.map((department) => (
                        <option key={department._id} value={department._id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Job title">
                    <input
                      className={inputClass}
                      value={transferForm.jobTitle}
                      onChange={(event) =>
                        setTransferForm((prev) => ({
                          ...prev,
                          jobTitle: event.target.value,
                        }))
                      }
                    />
                  </Field>
                  <button type="submit" className={buttonSecondary}>
                    Transfer
                  </button>
                </form>
                <p className="text-[11px] text-slate-500 mt-2">
                  A transfer closes the old posting, keeps its history and ends any
                  managerial position held there. The account is not recreated.
                </p>
              </section>
            )}

            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">
                  Managerial positions
                </h3>
                <Link
                  to="/hotel-admin/department-managers"
                  className="text-xs text-primary-600 hover:underline"
                >
                  Department managers
                </Link>
              </div>
              {appointmentRows.length ? (
                <ul className="mt-2 space-y-1 text-slate-700">
                  {appointmentRows.map((appointment) => (
                    <li key={appointment._id} className="text-xs">
                      {appointment.position.replace("_", " ").toLowerCase()} ·{" "}
                      {appointment.department?.name} · since{" "}
                      {formatDate(appointment.effectiveFrom)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 mt-1">
                  No managerial position. Appointments grant the department's
                  settings and end without touching the account.
                </p>
              )}
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
}
