import React, { useState, useEffect } from "react";
import { X } from "lucide-react";

export default function ModifierSelector({ item, onClose, onConfirm }) {
  const [selectedModifiers, setSelectedModifiers] = useState([]);

  useEffect(() => {
    // Pre-select required modifiers if any
  }, [item]);

  const toggleModifier = (option) => {
    setSelectedModifiers((prev) => {
      const exists = prev.find((m) => m.name === option.name);
      if (exists) return prev.filter((m) => m.name !== option.name);
      return [
        ...prev,
        { name: option.name, priceAdjustment: option.priceAdjustment || 0 },
      ];
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-slate-800">{item.name}</h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded">
            <X size={20} />
          </button>
        </div>
        <p className="text-sm text-slate-500 mb-4">Select modifiers</p>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {(item.modifiers || []).map((mod, idx) => (
            <div key={idx}>
              <div className="font-medium text-sm text-slate-700 mb-1">
                {mod.name}
              </div>
              <div className="space-y-1">
                {mod.options.map((opt, i) => {
                  const isSelected = selectedModifiers.some(
                    (m) => m.name === opt.name,
                  );
                  return (
                    <button
                      key={i}
                      onClick={() => toggleModifier(opt)}
                      className={`w-full text-left px-3 py-2 rounded-lg border text-sm flex justify-between ${
                        isSelected
                          ? "bg-sky-50 border-sky-400 text-sky-700"
                          : "bg-white border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <span>{opt.name}</span>
                      {opt.priceAdjustment > 0 && (
                        <span className="text-slate-500">
                          +₦{opt.priceAdjustment}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg font-medium hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(selectedModifiers)}
            className="flex-1 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-medium"
          >
            Add to Order
          </button>
        </div>
      </div>
    </div>
  );
}
