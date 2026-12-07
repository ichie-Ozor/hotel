import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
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

const OUTLET_TYPES = [
  "RESTAURANT",
  "BAR",
  "CAFE",
  "ROOM_SERVICE",
  "BANQUET",
  "POOL_BAR",
  "SPA",
  "SHOP",
  "OTHER",
];

const EMPTY_FORM = {
  name: "",
  code: "",
  type: "RESTAURANT",
  description: "",
  propertyId: "",
  departmentId: "",
  contact: { phone: "", email: "" },
  operatingHours: { open: "", close: "" },
  seatingCapacity: 0,
};

const toForm = (outlet) => ({
  ...EMPTY_FORM,
  ...outlet,
  propertyId: outlet?.propertyId?._id || outlet?.propertyId || "",
  departmentId: outlet?.departmentId?._id || outlet?.departmentId || "",
  contact: { ...EMPTY_FORM.contact, ...(outlet?.contact || {}) },
  operatingHours: {
    ...EMPTY_FORM.operatingHours,
    ...(outlet?.operatingHours || {}),
  },
  seatingCapacity: outlet?.seatingCapacity || 0,
});

const departmentPropertyId = (department) =>
  department?.propertyId?._id || department?.propertyId || "";

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export default function HotelOutlets() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("hotel.outlets.manage");

  const [records, setRecords] = useState([]);
  const [properties, setProperties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([
      hotelAdminService.getOutlets(),
      hotelAdminService.getProperties(),
      hotelAdminService.getDepartments({ status: "ACTIVE" }),
    ])
      .then(([outletRes, propertyRes, departmentRes]) => {
        setRecords(outletRes.data.data.records || []);
        setProperties(propertyRes.data.data.records || []);
        setDepartments(departmentRes.data.data.records || []);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load outlets")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      contact: { ...EMPTY_FORM.contact },
      operatingHours: { ...EMPTY_FORM.operatingHours },
    });
    setModalOpen(true);
  };

  const openEdit = (outlet) => {
    setEditing(outlet);
    setForm(toForm(outlet));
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
        departmentId: form.departmentId || null,
      };
      if (editing) {
        const res = await hotelAdminService.updateOutlet(editing._id, payload);
        toast.success(res.data.message);
      } else {
        const res = await hotelAdminService.createOutlet(payload);
        toast.success(res.data.message);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save the outlet"));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (outlet, status) => {
    if (!confirmAction(`Change ${outlet.name} to ${status.toLowerCase()}?`)) return;
    const reason = window.prompt("Reason for this change (optional)", "");
    if (reason === null) return;
    try {
      const res = await hotelAdminService.setOutletStatus(
        outlet._id,
        status,
        reason,
      );
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to change the outlet status"));
    }
  };

  // A department belongs to at most one property, so only departments of the
  // chosen property (or hotel-level ones) can hold the outlet.
  const departmentOptions = departments.filter((department) => {
    const propertyId = departmentPropertyId(department);
    return !form.propertyId || !propertyId || propertyId === form.propertyId;
  });

  if (loading && !records.length)
    return <div className="text-center py-12 text-slate-500">Loading outlets…</div>;
  if (error) return <div className="text-center py-12 text-rose-600">{error}</div>;

  return (
    <div>
      <PageHeader
        title="Outlets"
        subtitle="Revenue points inside each property"
        actions={
          <>
            <button type="button" className={buttonSecondary} onClick={load}>
              Refresh
            </button>
            {canManage && (
              <button type="button" className={buttonPrimary} onClick={openCreate}>
                Add outlet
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
                <th className={thClass}>Outlet</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Property</th>
                <th className={thClass}>Department</th>
                <th className={thClass}>Hours</th>
                <th className={thClass}>Seats</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!records.length ? (
                <EmptyRow colSpan={8} message="No outlets have been created yet." />
              ) : (
                records.map((outlet) => (
                  <tr key={outlet._id}>
                    <td className={tdClass}>
                      <span className="font-medium text-slate-800">{outlet.name}</span>
                      <span className="block text-xs text-slate-500">
                        {outlet.code}
                      </span>
                    </td>
                    <td className={tdClass}>
                      {String(outlet.type).replace(/_/g, " ")}
                    </td>
                    <td className={tdClass}>
                      {outlet.propertyId?.name || "Hotel-wide"}
                    </td>
                    <td className={tdClass}>
                      {outlet.departmentId?.name || "—"}
                    </td>
                    <td className={tdClass}>
                      {outlet.operatingHours?.open && outlet.operatingHours?.close
                        ? `${outlet.operatingHours.open} – ${outlet.operatingHours.close}`
                        : "—"}
                    </td>
                    <td className={tdClass}>{outlet.seatingCapacity || "—"}</td>
                    <td className={tdClass}>
                      <Badge value={outlet.status} />
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {canManage ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={buttonSecondary}
                            onClick={() => openEdit(outlet)}
                          >
                            Edit
                          </button>
                          {outlet.status === "ACTIVE" ? (
                            <button
                              type="button"
                              className={buttonDanger}
                              onClick={() => changeStatus(outlet, "INACTIVE")}
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={buttonSecondary}
                              onClick={() => changeStatus(outlet, "ACTIVE")}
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
        title={editing ? `Edit ${editing.name}` : "Add outlet"}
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
              form="outlet-form"
              className={buttonPrimary}
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Create outlet"}
            </button>
          </>
        }
      >
        <form id="outlet-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Outlet name">
              <input
                className={inputClass}
                required
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
              />
            </Field>
            <Field label="Outlet code">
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
                {OUTLET_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Property"
              hint="Choosing a department fills this in automatically"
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
            <Field label="Department">
              <select
                className={inputClass}
                value={form.departmentId}
                onChange={(event) => setField("departmentId", event.target.value)}
              >
                <option value="">None</option>
                {departmentOptions.map((department) => (
                  <option key={department._id} value={department._id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Seating capacity">
              <input
                type="number"
                min="0"
                max="10000"
                className={inputClass}
                value={form.seatingCapacity}
                onChange={(event) =>
                  setField("seatingCapacity", Number(event.target.value))
                }
              />
            </Field>
            <Field label="Opens at">
              <input
                type="time"
                className={inputClass}
                value={form.operatingHours.open}
                onChange={(event) =>
                  setField("operatingHours.open", event.target.value)
                }
              />
            </Field>
            <Field label="Closes at">
              <input
                type="time"
                className={inputClass}
                value={form.operatingHours.close}
                onChange={(event) =>
                  setField("operatingHours.close", event.target.value)
                }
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
