import { HiOutlineLockClosed } from "react-icons/hi";
import { inputClass } from "../../security/components/UI";

const SOURCE_STYLE = {
  DEFAULT: "bg-slate-100 text-slate-600",
  HOTEL: "bg-primary-50 text-primary-700",
  PROPERTY: "bg-indigo-50 text-indigo-700",
};

const LEVEL_LABEL = {
  EDIT: "Editable",
  REQUEST: "Needs approval",
  VIEW: "View only",
  NONE: "Hidden",
};

const formatValue = (field, value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ") || "—";
  if (typeof value === "boolean") return value ? "On" : "Off";
  return String(value);
};

export default function ReadOnlySettingField({ field, value, onChange }) {
  const locked = !field.editable && !field.requestable;
  const controlDisabled = locked;

  const renderControl = () => {
    if (field.type === "boolean") {
      return (
        <button
          type="button"
          disabled={controlDisabled}
          onClick={() => onChange(!value)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            value ? "bg-primary-600" : "bg-slate-300"
          } ${controlDisabled ? "opacity-60 cursor-not-allowed" : ""}`}
          aria-pressed={Boolean(value)}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              value ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      );
    }

    if (field.type === "enum") {
      return (
        <select
          className={inputClass}
          disabled={controlDisabled}
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value)}
        >
          {(field.values || []).map((option) => (
            <option key={option} value={option}>
              {String(option).replace(/_/g, " ")}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "number") {
      return (
        <input
          type="number"
          className={inputClass}
          disabled={controlDisabled}
          min={field.min}
          max={field.max}
          value={value ?? ""}
          onChange={(event) =>
            onChange(event.target.value === "" ? "" : Number(event.target.value))
          }
        />
      );
    }

    if (field.type === "time") {
      return (
        <input
          type="time"
          className={inputClass}
          disabled={controlDisabled}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    }

    if (field.type === "stringList") {
      return (
        <input
          className={inputClass}
          disabled={controlDisabled}
          value={Array.isArray(value) ? value.join(", ") : value || ""}
          onChange={(event) =>
            onChange(
              event.target.value
                .split(",")
                .map((entry) => entry.trim())
                .filter(Boolean),
            )
          }
          placeholder="Comma separated"
        />
      );
    }

    return (
      <input
        className={inputClass}
        disabled={controlDisabled}
        maxLength={field.type === "currency" ? 3 : undefined}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  };

  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <p className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
            {field.label}
            {(field.protectedPolicy || field.sensitive) && (
              <HiOutlineLockClosed
                className="w-3.5 h-3.5 text-amber-600"
                title={
                  field.protectedPolicy
                    ? "Protected hotel-wide policy"
                    : "Sensitive setting"
                }
              />
            )}
          </p>
          <p className="text-[11px] text-slate-400">{field.path}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
              field.editable
                ? "bg-emerald-100 text-emerald-700"
                : field.requestable
                  ? "bg-amber-100 text-amber-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {LEVEL_LABEL[field.level] || field.level}
          </span>
          {field.source && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                SOURCE_STYLE[field.source] || SOURCE_STYLE.DEFAULT
              }`}
            >
              {field.source === "DEFAULT"
                ? "Default"
                : field.source === "HOTEL"
                  ? "Hotel value"
                  : "Property override"}
            </span>
          )}
        </div>
      </div>
      {renderControl()}
      <p className="mt-1.5 text-[11px] text-slate-500">
        Current: {formatValue(field, field.value)}
        {field.requestable && field.editable === false
          ? " · Changes are sent for approval"
          : ""}
      </p>
    </div>
  );
}
