import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { errorMessage } from "../../services/http";
import {
  PageHeader,
  Panel,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "../security/components/UI";
import { useAuth } from "../../context/AuthContext";

const HOTEL_TYPES = ["HOTEL", "RESORT", "APARTMENT", "VILLA", "GUEST_HOUSE"];

const EMPTY_FORM = {
  name: "",
  legalName: "",
  code: "",
  type: "HOTEL",
  starRating: 0,
  description: "",
  contact: { phone: "", email: "", website: "" },
  address: {
    line1: "",
    line2: "",
    city: "",
    state: "",
    country: "",
    postalCode: "",
  },
  timezone: "Africa/Lagos",
  currency: "NGN",
  logoUrl: "",
  taxId: "",
  registrationNumber: "",
  status: "ACTIVE",
};

const toForm = (hotel) => ({
  ...EMPTY_FORM,
  ...hotel,
  starRating: hotel?.starRating || 0,
  contact: { ...EMPTY_FORM.contact, ...(hotel?.contact || {}) },
  address: { ...EMPTY_FORM.address, ...(hotel?.address || {}) },
});

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export default function HotelProfile() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission("hotel.profile.update");

  const [form, setForm] = useState(EMPTY_FORM);
  const [completion, setCompletion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    hotelAdminService
      .getProfile()
      .then((res) => {
        setForm(toForm(res.data.data.hotel));
        setCompletion(res.data.data.completeness);
      })
      .catch((err) => setError(errorMessage(err, "Failed to load the hotel profile")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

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
      const res = await hotelAdminService.updateProfile(form);
      setForm(toForm(res.data.data.hotel));
      setCompletion(res.data.data.completeness);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save the hotel profile"));
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return <div className="text-center py-12 text-slate-500">Loading profile…</div>;
  if (error)
    return <div className="text-center py-12 text-rose-600">{error}</div>;

  return (
    <div>
      <PageHeader
        title="Hotel profile"
        subtitle="Legal identity, contact details and the address shown on documents"
        actions={
          <button type="button" className={buttonSecondary} onClick={load}>
            Reload
          </button>
        }
      />

      {completion && (
        <Panel className="mb-6">
          <div className="p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">Profile completeness</span>
              <span className="font-semibold text-slate-800">{completion.score}%</span>
            </div>
            <div className="mt-2 h-2 rounded bg-slate-100">
              <div
                className={`h-2 rounded ${
                  completion.complete ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{ width: `${completion.score}%` }}
              />
            </div>
            {!completion.complete && (
              <p className="mt-2 text-xs text-slate-500">
                Missing: {completion.missing.map((field) => field.label).join(", ")}
              </p>
            )}
          </div>
        </Panel>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Identity</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Hotel name">
              <input
                className={inputClass}
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Legal name">
              <input
                className={inputClass}
                value={form.legalName}
                onChange={(event) => setField("legalName", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Hotel code" hint="Short code used on documents">
              <input
                className={inputClass}
                value={form.code}
                onChange={(event) => setField("code", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Type">
              <select
                className={inputClass}
                value={form.type}
                onChange={(event) => setField("type", event.target.value)}
                disabled={!canEdit}
              >
                {HOTEL_TYPES.map((type) => (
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
                disabled={!canEdit}
              />
            </Field>
            <Field label="Status">
              <select
                className={inputClass}
                value={form.status}
                onChange={(event) => setField("status", event.target.value)}
                disabled={!canEdit}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Description">
                <textarea
                  rows={3}
                  className={inputClass}
                  value={form.description}
                  onChange={(event) => setField("description", event.target.value)}
                  disabled={!canEdit}
                />
              </Field>
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Contact</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Phone">
              <input
                className={inputClass}
                value={form.contact.phone}
                onChange={(event) => setField("contact.phone", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                className={inputClass}
                value={form.contact.email}
                onChange={(event) => setField("contact.email", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Website">
              <input
                className={inputClass}
                value={form.contact.website}
                onChange={(event) => setField("contact.website", event.target.value)}
                disabled={!canEdit}
                placeholder="https://"
              />
            </Field>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">Address</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <Field label="Street address">
                <input
                  className={inputClass}
                  value={form.address.line1}
                  onChange={(event) => setField("address.line1", event.target.value)}
                  disabled={!canEdit}
                />
              </Field>
            </div>
            <Field label="Address line 2">
              <input
                className={inputClass}
                value={form.address.line2}
                onChange={(event) => setField("address.line2", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="City">
              <input
                className={inputClass}
                value={form.address.city}
                onChange={(event) => setField("address.city", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="State / region">
              <input
                className={inputClass}
                value={form.address.state}
                onChange={(event) => setField("address.state", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Postal code">
              <input
                className={inputClass}
                value={form.address.postalCode}
                onChange={(event) =>
                  setField("address.postalCode", event.target.value)
                }
                disabled={!canEdit}
              />
            </Field>
            <Field label="Country">
              <input
                className={inputClass}
                value={form.address.country}
                onChange={(event) => setField("address.country", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Timezone">
              <input
                className={inputClass}
                value={form.timezone}
                onChange={(event) => setField("timezone", event.target.value)}
                disabled={!canEdit}
                placeholder="Africa/Lagos"
              />
            </Field>
            <Field label="Currency">
              <input
                className={inputClass}
                value={form.currency}
                onChange={(event) => setField("currency", event.target.value)}
                disabled={!canEdit}
                placeholder="NGN"
              />
            </Field>
          </div>
        </Panel>

        <Panel>
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800 text-sm">
              Registration &amp; branding
            </h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Tax identification number">
              <input
                className={inputClass}
                value={form.taxId}
                onChange={(event) => setField("taxId", event.target.value)}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Registration number">
              <input
                className={inputClass}
                value={form.registrationNumber}
                onChange={(event) =>
                  setField("registrationNumber", event.target.value)
                }
                disabled={!canEdit}
              />
            </Field>
            <Field label="Logo URL">
              <input
                className={inputClass}
                value={form.logoUrl}
                onChange={(event) => setField("logoUrl", event.target.value)}
                disabled={!canEdit}
                placeholder="https://"
              />
            </Field>
          </div>
        </Panel>

        {canEdit && (
          <div className="flex justify-end">
            <button type="submit" className={buttonPrimary} disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
