import React from "react";
import { Badge } from "../kitchen/ui";

export * from "../kitchen/ui";

export const CURRENCY = "₦";

export const money = (value) =>
  `${CURRENCY}${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const qty = (value, unit) =>
  `${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 4 })}${
    unit ? ` ${unit}` : ""
  }`;

export const shortDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString();
};

export const dateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
};

export const titleCase = (value) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const TONES = {
  DRAFT: "slate",
  SUBMITTED: "amber",
  PENDING: "amber",
  PENDING_APPROVAL: "amber",
  APPROVED: "blue",
  APPLIED: "emerald",
  REJECTED: "rose",
  CANCELLED: "rose",
  PARTIALLY_RECEIVED: "orange",
  PARTIALLY_ISSUED: "orange",
  PARTIALLY_ISSUED_: "orange",
  RECEIVED: "emerald",
  ISSUED: "emerald",
  IN_TRANSIT: "violet",
  IN_PROGRESS: "violet",
  CONFIRMED: "emerald",
  COMPLETED: "emerald",
  RECEIVED_: "emerald",
  CANCELLED_: "rose",
  CONVERTED_TO_PURCHASE_ORDER: "emerald",
  LOW_STOCK: "amber",
  OUT_OF_STOCK: "rose",
  IN_STOCK: "emerald",
  ACTIVE: "emerald",
  QUARANTINED: "amber",
  EXPIRED: "rose",
  DEPLETED: "slate",
  GOOD: "emerald",
  DAMAGED: "rose",
  UNUSABLE: "rose",
};

export const StatusBadge = ({ status }) => (
  <Badge tone={TONES[status] || "slate"}>{titleCase(status)}</Badge>
);

export const Th = ({ children, align = "left", className = "" }) => (
  <th
    className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-wide text-slate-500 whitespace-nowrap ${
      align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left"
    } ${className}`}
  >
    {children}
  </th>
);

export const Td = ({ children, align = "left", className = "" }) => (
  <td
    className={`px-3 py-2.5 text-sm text-slate-700 ${
      align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left"
    } ${className}`}
  >
    {children}
  </td>
);

export const DataTable = ({ columns, rows, empty, rowKey }) => {
  if (!rows || rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-400">
        {empty || "No records found."}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-slate-50 border-y border-slate-100">
          <tr>
            {columns.map((column) => (
              <Th key={column.key} align={column.align}>
                {column.label}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={rowKey ? rowKey(row) : row._id || index} className="hover:bg-slate-50">
              {columns.map((column) => (
                <Td key={column.key} align={column.align}>
                  {column.render ? column.render(row, index) : row[column.key]}
                </Td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const LineItemsEditor = ({
  items,
  availableItems,
  onChange,
  quantityKey = "quantity",
  unitLabel = "Unit",
  priceKey,
  showPrice = false,
}) => {
  const update = (index, key, value) => {
    const next = items.map((row, rowIndex) =>
      rowIndex === index ? { ...row, [key]: value } : row,
    );
    onChange(next);
  };

  const add = (itemId) => {
    const item = availableItems.find((row) => String(row._id) === String(itemId));
    if (!item) return;
    if (items.some((row) => String(row.itemId) === String(item._id))) return;
    onChange([
      ...items,
      {
        itemId: item._id,
        name: item.name,
        [quantityKey]: 1,
        unit: item.purchaseUnit || item.issueUnit || item.unitOfMeasure,
        ...(showPrice ? { [priceKey || "unitPrice"]: Number(item.costPrice) || 0 } : {}),
      },
    ]);
  };

  return (
    <div className="space-y-2">
      <select
        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
        value=""
        onChange={(event) => add(event.target.value)}
      >
        <option value="">Add an item…</option>
        {availableItems.map((item) => (
          <option key={item._id} value={item._id}>
            {item.name} · {item.itemCode}
          </option>
        ))}
      </select>

      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">No items added yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((line, index) => (
            <div
              key={`${line.itemId}-${index}`}
              className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2"
            >
              <div className="col-span-5">
                <p className="text-sm font-medium text-slate-700 truncate">{line.name}</p>
              </div>
              <div className="col-span-3">
                <input
                  type="number"
                  min="0"
                  step="0.0001"
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-md text-sm"
                  value={line[quantityKey]}
                  onChange={(event) => update(index, quantityKey, event.target.value)}
                />
              </div>
              <div className="col-span-2 text-xs text-slate-500">{line.unit || unitLabel}</div>
              {showPrice && (
                <div className="col-span-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full px-2 py-1.5 border border-slate-200 rounded-md text-sm"
                    value={line[priceKey || "unitPrice"] || 0}
                    onChange={(event) =>
                      update(index, priceKey || "unitPrice", event.target.value)
                    }
                  />
                </div>
              )}
              <div className={showPrice ? "col-span-12" : "col-span-2 flex justify-end"}>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, rowIndex) => rowIndex !== index))}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
