const currencyFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 2,
});

export const formatValue = (value, format) => {
  if (value === null || value === undefined || value === "") return "—";
  switch (format) {
    case "currency":
      return currencyFormatter.format(Number(value) || 0);
    case "percent":
      return `${numberFormatter.format(Number(value) || 0)}%`;
    case "minutes":
      return `${numberFormatter.format(Number(value) || 0)} min`;
    case "number":
      return numberFormatter.format(Number(value) || 0);
    case "date":
      return new Date(value).toLocaleDateString("en-NG");
    default:
      return String(value).replace(/_/g, " ");
  }
};

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

export const formatPeriod = (period) => {
  if (!period?.start || !period?.end) return "";
  return `${new Date(period.start).toLocaleDateString("en-NG")} – ${new Date(
    period.end,
  ).toLocaleDateString("en-NG")}`;
};

export const RANGE_OPTIONS = [
  { value: "TODAY", label: "Today" },
  { value: "LAST_7", label: "Last 7 days" },
  { value: "LAST_30", label: "Last 30 days" },
  { value: "MONTH", label: "This month" },
  { value: "QUARTER", label: "This quarter" },
  { value: "YEAR", label: "This year" },
  { value: "LAST_90", label: "Last 90 days" },
  { value: "CUSTOM", label: "Custom dates" },
];
