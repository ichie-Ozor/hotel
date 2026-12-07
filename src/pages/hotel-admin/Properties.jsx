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

const PROPERTY_TYPES = ["HOTEL", "RESORT", "APARTMENT", "VILLA", "GUEST_HOUSE"];

const EMPTY_FORM = {
  name: "",
  code: "",
  type: "HOTEL",
  starRating: 0,
  description: "",
  contact: { phone: "", email: "" },
  address: {
    line1: "",
    line2: "",
    city: "",
    state: "",
    country: "",
    postalCode: "",
  },
  timezone: "",
  currency: "",
  isPrimary: false,
};

const toForm = (property) => ({
  ...EMPTY_FORM,
  ...property,
  starRating: property?.starRating || 0,
  contact: { ...EMPTY_FORM.contact, ...(property?.contact || {}) },
  address: { ...EMPTY_FORM.address, ...(property?.address || {}) },
});

const Field = ({ label, children }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
  </label>
);

export default function HotelProperties() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("hotel.properties.manage");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getProperties()
      .then((res) => setRecords(res.data.data.records || []))
      .catch((err) => setError(errorMessage(err, "Failed to load properties")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (property) => {
    setEditing(property);
    setForm(toForm(property));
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
      const payload = { ...form };
      if (editing) {
        delete payload.isPrimary;
        const res = await hotelAdminService.updateProperty(editing._id, payload);
        toast.success(res.data.message);
      } else {
        const res = await hotelAdminService.createProperty(payload);
        toast.success(res.data.message);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save the property"));
    } finally {
      setSaving(false);
    }
  };

  const makePrimary = async (property) => {
    try {
      const res = await hotelAdminService.updateProperty(property._id, {
        isPrimary: true,
      });
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to change the primary property"));
    }
  };

  const changeStatus = async (property, status) => {
    if (!confirmAction(`Change ${property.name} to ${status.toLowerCase()}?`)) return;
    const reason = window.prompt("Reason for this change (optional)", "");
    if (reason === null) return;
    try {
      const res = await hotelAdminService.setPropertyStatus(
        property._id,
        status,
        reason,
      );
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to change the property status"));
    }
  };

  if (loading && !records.length)
    return <div className="text-center py-12 text-slate-500">Loading properties…</div>;
  if (error)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  return (
    <div>
      <PageHeader
        title="Properties"
        subtitle="Every physical property operated under this hotel"
        actions={
          <>
            <button type="button" className={buttonSecondary} onClick={load}>
              Refresh
            </button>
            {canManage && (
              <button type="button" className={buttonPrimary} onClick={openCreate}>
                Add property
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
                <th className={thClass}>Property</th>
                <th className={thClass}>Code</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Location</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!records.length ? (
                <EmptyRow colSpan={6} message="No properties have been added yet." />
              ) : (
                records.map((property) => (
                  <tr key={property._id}>
                    <td className={tdClass}>
                      <span className="font-medium text-slate-800">{property.name}</span>
                      {property.isPrimary && (
                        <span className="ml-2 text-[10px] uppercase tracking-wide text-primary-600 font-semibold">
                          Primary
                        </span>
                      )}
                    </td>
                    <td className={tdClass}>{property.code}</td>
                    <td className={tdClass}>
                      {String(property.type).replace(/_/g, " ")}
                    </td>
                    <td className={tdClass}>
                      {[property.address?.city, property.address?.country]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                    <td className={tdClass}>
                      <Badge value={property.status} />
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {canManage ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={buttonSecondary}
                            onClick={() => openEdit(property)}
                          >
                            Edit
                          </button>
                          {!property.isPrimary && property.status === "ACTIVE" && (
                            <button
                              type="button"
                              className={buttonSecondary}
                              onClick={() => makePrimary(property)}
                            >
                              Set primary
                            </button>
                          )}
                          {property.status === "ACTIVE" ? (
                            <button
                              type="button"
                              className={buttonDanger}
                              onClick={() => changeStatus(property, "INACTIVE")}
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={buttonSecondary}
                              onClick={() => changeStatus(property, "ACTIVE")}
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
        title={editing ? `Edit ${editing.name}` : "Add property"}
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
              form="property-form"
              className={buttonPrimary}
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Create property"}
            </button>
          </>
        }
      >
        <form id="property-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Property name">
              <input
                className={inputClass}
                required
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
              />
            </Field>
            <Field label="Property code">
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
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Star rating">
              <input
                type="number"
                min="0"
                max="7"
                className={inputClass}
                value={form.starRating}
                onChange={(event) =>
                  setField("starRating", Number(event.target.value))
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
              <Field label="Street address">
                <input
                  className={inputClass}
                  value={form.address.line1}
                  onChange={(event) => setField("address.line1", event.target.value)}
                />
              </Field>
            </div>
            <Field label="City">
              <input
                className={inputClass}
                value={form.address.city}
                onChange={(event) => setField("address.city", event.target.value)}
              />
            </Field>
            <Field label="State / region">
              <input
                className={inputClass}
                value={form.address.state}
                onChange={(event) => setField("address.state", event.target.value)}
              />
            </Field>
            <Field label="Country">
              <input
                className={inputClass}
                value={form.address.country}
                onChange={(event) => setField("address.country", event.target.value)}
              />
            </Field>
            <Field label="Postal code">
              <input
                className={inputClass}
                value={form.address.postalCode}
                onChange={(event) =>
                  setField("address.postalCode", event.target.value)
                }
              />
            </Field>
            <Field label="Timezone">
              <input
                className={inputClass}
                value={form.timezone}
                onChange={(event) => setField("timezone", event.target.value)}
                placeholder="Africa/Lagos"
              />
            </Field>
            <Field label="Currency">
              <input
                className={inputClass}
                value={form.currency}
                onChange={(event) => setField("currency", event.target.value)}
                placeholder="NGN"
              />
            </Field>
            {!editing && (
              <label className="flex items-center gap-2 text-sm text-slate-600 md:col-span-2">
                <input
                  type="checkbox"
                  checked={Boolean(form.isPrimary)}
                  onChange={(event) => setField("isPrimary", event.target.checked)}
                />
                Make this the primary property
              </label>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
