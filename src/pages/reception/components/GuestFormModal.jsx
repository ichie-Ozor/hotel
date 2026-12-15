import { useState } from "react";
import toast from "react-hot-toast";
import { guestService } from "../../../services/reception/guestService";
import { errorMessage } from "../../../services/reception/http";
import {
  Modal,
  Field,
  Notice,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "./ReceptionWidgets";

const STEPS = [
  { title: "Basic information", hint: "Name and how to reach the guest." },
  { title: "Personal information", hint: "Optional details about the guest." },
  { title: "Identification", hint: "Optional, but useful at check-in." },
  { title: "Additional information", hint: "Address, emergency contact and notes." },
];

const EMPTY = {
  firstName: "",
  middleName: "",
  lastName: "",
  phone: "",
  email: "",
  dateOfBirth: "",
  gender: "",
  nationality: "",
  occupation: "",
  company: "",
  idType: "",
  idNumber: "",
  idExpiryDate: "",
  address: "",
  city: "",
  state: "",
  country: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  notes: "",
  photo: "",
};

const GENDERS = [
  ["MALE", "Male"],
  ["FEMALE", "Female"],
  ["OTHER", "Other"],
  ["PREFER_NOT_TO_SAY", "Prefer not to say"],
];

const ID_TYPES = [
  ["PASSPORT", "Passport"],
  ["DRIVERS_LICENSE", "Driver's licence"],
  ["NATIONAL_ID", "National ID"],
  ["VOTERS_CARD", "Voter's card"],
  ["OTHER", "Other document"],
];

export default function GuestFormModal({ open, onClose, onCreated, canCheckIn = false }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [duplicate, setDuplicate] = useState(null);
  // "register" saves the guest only. "checkin" saves the guest and starts check-in.
  const [intent, setIntent] = useState("register");

  const set = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const reset = () => {
    setStep(0);
    setForm(EMPTY);
    setErrors({});
    setDuplicate(null);
    setIntent("register");
    setBusy(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const validateStep = () => {
    const next = {};
    if (step === 0) {
      if (!form.firstName.trim()) next.firstName = "Enter the first name.";
      if (!form.lastName.trim()) next.lastName = "Enter the last name.";
      if (!form.phone.trim()) next.phone = "Enter a phone number.";
    }
    if (step === 2 && form.idNumber && !form.idType) {
      next.idType = "Choose the type of document.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async (nextIntent = "register") => {
    if (!validateStep()) return;
    setIntent(nextIntent);
    setBusy(true);
    setDuplicate(null);
    try {
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, value]) => value !== "" && value !== null),
      );
      const res = await guestService.createGuest(payload);
      const checkInNow = nextIntent === "checkin";
      toast.success(
        checkInNow
          ? "Guest saved. Continue with check-in."
          : "Guest saved successfully",
      );
      const guest = res.data.data;
      reset();
      onCreated(guest, { checkIn: checkInNow });
    } catch (error) {
      if (error.response?.status === 409) {
        setDuplicate(error.response.data?.data?.existingGuest || null);
        return;
      }
      toast.error(errorMessage(error, "The guest could not be saved"));
    } finally {
      setBusy(false);
    }
  };

  const useExisting = () => {
    const guest = duplicate;
    const checkInNow = intent === "checkin";
    reset();
    onCreated(guest, { checkIn: checkInNow });
  };

  if (!open) return null;

  return (
    <Modal
      open={open}
      title="Register a new guest"
      onClose={close}
      size="lg"
      footer={
        <>
          {step > 0 && (
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setStep((value) => value - 1)}
              disabled={busy}
            >
              Back
            </button>
          )}
          <button type="button" className={buttonSecondary} onClick={close} disabled={busy}>
            Cancel
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              className={buttonPrimary}
              onClick={() => {
                if (validateStep()) setStep((value) => value + 1);
              }}
            >
              Continue
            </button>
          ) : (
            <>
              <button
                type="button"
                className={buttonSecondary}
                onClick={() => save("register")}
                disabled={busy}
              >
                {busy && intent === "register" ? "Saving…" : "Save Guest"}
              </button>
              {canCheckIn && (
                <button
                  type="button"
                  className={buttonPrimary}
                  onClick={() => save("checkin")}
                  disabled={busy}
                >
                  {busy && intent === "checkin"
                    ? "Saving…"
                    : "Save & Check In"}
                </button>
              )}
            </>
          )}
        </>
      }
    >
      {/* Steps */}
      <ol className="flex flex-wrap gap-2 mb-5 text-xs font-semibold">
        {STEPS.map((item, index) => (
          <li
            key={item.title}
            className={`px-3 py-1.5 rounded-full ${
              index === step
                ? "bg-primary-600 text-white"
                : index < step
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-500"
            }`}
          >
            {index + 1}. {item.title}
          </li>
        ))}
      </ol>

      <p className="text-sm text-slate-600 mb-4">{STEPS[step].hint}</p>

      {duplicate && (
        <div className="mb-4 space-y-3">
          <Notice tone="warning">
            A guest with this phone number, email or ID number already exists:{" "}
            <strong>
              {duplicate.firstName} {duplicate.lastName}
            </strong>
            {duplicate.guestId ? ` (${duplicate.guestId})` : ""}. Use the
            existing profile instead?
          </Notice>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonPrimary} onClick={useExisting}>
              Use existing guest
            </button>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setDuplicate(null)}
            >
              Change the details
            </button>
          </div>
        </div>
      )}

      {step === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First name" required error={errors.firstName}>
            <input
              className={inputClass}
              value={form.firstName}
              onChange={(event) => set("firstName", event.target.value)}
            />
          </Field>
          <Field label="Last name" required error={errors.lastName}>
            <input
              className={inputClass}
              value={form.lastName}
              onChange={(event) => set("lastName", event.target.value)}
            />
          </Field>
          <Field label="Middle name">
            <input
              className={inputClass}
              value={form.middleName}
              onChange={(event) => set("middleName", event.target.value)}
            />
          </Field>
          <Field label="Phone number" required error={errors.phone}>
            <input
              className={inputClass}
              type="tel"
              placeholder="0803 000 0000"
              value={form.phone}
              onChange={(event) => set("phone", event.target.value)}
            />
          </Field>
          <Field label="Email" hint="Optional.">
            <input
              className={inputClass}
              type="email"
              value={form.email}
              onChange={(event) => set("email", event.target.value)}
            />
          </Field>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Date of birth">
            <input
              className={inputClass}
              type="date"
              value={form.dateOfBirth}
              onChange={(event) => set("dateOfBirth", event.target.value)}
            />
          </Field>
          <Field label="Gender">
            <select
              className={inputClass}
              value={form.gender}
              onChange={(event) => set("gender", event.target.value)}
            >
              <option value="">Not stated</option>
              {GENDERS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nationality">
            <input
              className={inputClass}
              value={form.nationality}
              onChange={(event) => set("nationality", event.target.value)}
              placeholder="e.g. Nigerian"
            />
          </Field>
          <Field label="Occupation">
            <input
              className={inputClass}
              value={form.occupation}
              onChange={(event) => set("occupation", event.target.value)}
            />
          </Field>
          <Field label="Company">
            <input
              className={inputClass}
              value={form.company}
              onChange={(event) => set("company", event.target.value)}
            />
          </Field>
        </div>
      )}

      {step === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Type of document" error={errors.idType}>
            <select
              className={inputClass}
              value={form.idType}
              onChange={(event) => set("idType", event.target.value)}
            >
              <option value="">No document</option>
              {ID_TYPES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Document number">
            <input
              className={inputClass}
              value={form.idNumber}
              onChange={(event) => set("idNumber", event.target.value)}
            />
          </Field>
          <Field label="Document expiry date">
            <input
              className={inputClass}
              type="date"
              value={form.idExpiryDate}
              onChange={(event) => set("idExpiryDate", event.target.value)}
            />
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Address">
            <input
              className={inputClass}
              value={form.address}
              onChange={(event) => set("address", event.target.value)}
            />
          </Field>
          <Field label="City">
            <input
              className={inputClass}
              value={form.city}
              onChange={(event) => set("city", event.target.value)}
            />
          </Field>
          <Field label="State">
            <input
              className={inputClass}
              value={form.state}
              onChange={(event) => set("state", event.target.value)}
            />
          </Field>
          <Field label="Country">
            <input
              className={inputClass}
              value={form.country}
              onChange={(event) => set("country", event.target.value)}
            />
          </Field>
          <Field label="Emergency contact name">
            <input
              className={inputClass}
              value={form.emergencyContactName}
              onChange={(event) => set("emergencyContactName", event.target.value)}
            />
          </Field>
          <Field label="Emergency contact phone">
            <input
              className={inputClass}
              type="tel"
              value={form.emergencyContactPhone}
              onChange={(event) =>
                set("emergencyContactPhone", event.target.value)
              }
            />
          </Field>
          <Field label="Guest photo URL" hint="Optional.">
            <input
              className={inputClass}
              value={form.photo}
              onChange={(event) => set("photo", event.target.value)}
            />
          </Field>
          <Field label="Notes">
            <textarea
              className={`${inputClass} min-h-24`}
              value={form.notes}
              onChange={(event) => set("notes", event.target.value)}
            />
          </Field>
        </div>
      )}
    </Modal>
  );
}
