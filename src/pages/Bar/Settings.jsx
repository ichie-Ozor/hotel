import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Save, Sparkles, Trash2 } from "lucide-react";
import {
  barCategoryService,
  barCounterService,
  barMenuService,
  barPromotionService,
  barSettingsService,
} from "../../services/barService";
import {
  PageHeader,
  Field,
  inputClass,
  primaryButton,
  secondaryButton,
  Modal,
  StatusPill,
  money,
} from "./utilities/ui";

const emptyPromotion = {
  name: "",
  description: "",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  startTime: "17:00",
  endTime: "20:00",
  discountType: "PERCENTAGE",
  discountValue: 20,
  applicableCategories: [],
  isActive: true,
};

export default function Settings() {
  const [form, setForm] = useState(null);
  const [counters, setCounters] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoForm, setPromoForm] = useState(emptyPromotion);
  const [savingPromo, setSavingPromo] = useState(false);

  const load = async () => {
    try {
      const [settingData, counterData, promoData, categoryData] = await Promise.all([
        barSettingsService.get(),
        barCounterService.list(),
        barPromotionService.list(),
        barCategoryService.list(),
      ]);
      setForm(settingData);
      setCounters(counterData || []);
      setPromotions(promoData || []);
      setCategories(categoryData || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await barSettingsService.update({
        currency: form.currency,
        taxRate: Number(form.taxRate),
        serviceChargeEnabled: form.serviceChargeEnabled,
        serviceChargeRate: Number(form.serviceChargeRate),
        allowRoomCharge: form.allowRoomCharge,
        requireCounter: form.requireCounter,
        deductStockOnPreparation: form.deductStockOnPreparation,
        allowNegativeStock: form.allowNegativeStock,
        wastageApprovalThreshold: Number(form.wastageApprovalThreshold),
        defaultCounterId: form.defaultCounterId || undefined,
        receiptFooter: form.receiptFooter,
      });
      setForm(updated);
      toast.success("Bar settings saved");
    } catch (error) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const createPromotion = async (event) => {
    event.preventDefault();
    if (!promoForm.name.trim()) return toast.error("Promotion name is required");
    setSavingPromo(true);
    try {
      await barPromotionService.create({
        ...promoForm,
        discountValue: Number(promoForm.discountValue),
      });
      toast.success("Promotion created");
      setPromoOpen(false);
      setPromoForm(emptyPromotion);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create promotion");
    } finally {
      setSavingPromo(false);
    }
  };

  const deactivatePromotion = async (promotion) => {
    if (!window.confirm(`Deactivate ${promotion.name}?`)) return;
    try {
      await barPromotionService.remove(promotion._id);
      toast.success("Promotion deactivated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not deactivate promotion");
    }
  };

  if (loading)
    return <div className="p-8 text-slate-500">Loading bar settings...</div>;
  if (!form)
    return <div className="p-8 text-rose-600">Settings could not be loaded.</div>;

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Bar Settings"
        subtitle="Pricing rules, stock behaviour, room charge and promotions"
      />

      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h3 className="font-semibold text-slate-800">Pricing & operations</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Currency">
            <input
              className={inputClass}
              value={form.currency}
              onChange={(event) => setForm({ ...form, currency: event.target.value })}
            />
          </Field>
          <Field label="Tax rate (%)">
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              className={inputClass}
              value={form.taxRate}
              onChange={(event) => setForm({ ...form, taxRate: event.target.value })}
            />
          </Field>
          <Field label="Service charge (%)">
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              className={inputClass}
              value={form.serviceChargeRate}
              onChange={(event) =>
                setForm({ ...form, serviceChargeRate: event.target.value })
              }
            />
          </Field>
          <Field label="Default counter">
            <select
              className={inputClass}
              value={form.defaultCounterId || ""}
              onChange={(event) =>
                setForm({ ...form, defaultCounterId: event.target.value })
              }
            >
              <option value="">Auto (first active counter)</option>
              {counters.map((counter) => (
                <option key={counter._id} value={counter._id}>
                  {counter.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Wastage approval threshold">
            <input
              type="number"
              min="0"
              className={inputClass}
              value={form.wastageApprovalThreshold}
              onChange={(event) =>
                setForm({ ...form, wastageApprovalThreshold: event.target.value })
              }
            />
          </Field>
          <Field label="Receipt footer">
            <input
              className={inputClass}
              value={form.receiptFooter}
              onChange={(event) =>
                setForm({ ...form, receiptFooter: event.target.value })
              }
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            ["serviceChargeEnabled", "Apply a service charge to bar orders"],
            ["allowRoomCharge", "Allow charging drinks to a guest folio"],
            ["requireCounter", "Require an active counter for new orders"],
            [
              "deductStockOnPreparation",
              "Deduct stock when preparation starts (recommended)",
            ],
            ["allowNegativeStock", "Allow negative stock (not recommended)"],
          ].map(([field, label]) => (
            <label key={field} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form[field])}
                onChange={(event) =>
                  setForm({ ...form, [field]: event.target.checked })
                }
              />
              {label}
            </label>
          ))}
        </div>

        <button type="submit" disabled={saving} className={primaryButton}>
          <Save size={16} /> {saving ? "Saving..." : "Save settings"}
        </button>
      </form>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-800 inline-flex items-center gap-2">
              <Sparkles size={16} className="text-amber-500" /> Happy hour & promotions
            </h3>
            <p className="text-xs text-slate-500">
              Applied automatically at order time within the configured window.
            </p>
          </div>
          <button className={secondaryButton} onClick={() => setPromoOpen(true)}>
            <Plus size={15} /> New promotion
          </button>
        </div>

        {promotions.length === 0 ? (
          <p className="text-sm text-slate-500">
            No promotions yet. Create a happy hour for selected categories.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {promotions.map((promotion) => (
              <div
                key={promotion._id}
                className="py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-medium text-slate-800">{promotion.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {promotion.discountType === "BOGO"
                      ? "Buy 1 get 1"
                      : promotion.discountType === "PERCENTAGE"
                        ? `${promotion.discountValue}% off`
                        : `${money(promotion.discountValue)} off`}{" "}
                    · {promotion.startTime}–{promotion.endTime} ·{" "}
                    {new Date(promotion.startDate).toLocaleDateString()} –{" "}
                    {new Date(promotion.endDate).toLocaleDateString()}
                  </p>
                  {promotion.applicableCategories?.length > 0 && (
                    <p className="text-[11px] text-slate-400">
                      {promotion.applicableCategories
                        .map((category) => category.name)
                        .join(", ")}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill status={promotion.isActive ? "APPROVED" : "CLOSED"} />
                  {promotion.isActive && (
                    <button
                      onClick={() => deactivatePromotion(promotion)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={promoOpen}
        title="New promotion"
        onClose={() => setPromoOpen(false)}
        footer={
          <>
            <button className={secondaryButton} onClick={() => setPromoOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="promotion-form"
              disabled={savingPromo}
              className={primaryButton}
            >
              {savingPromo ? "Saving..." : "Create promotion"}
            </button>
          </>
        }
      >
        <form id="promotion-form" onSubmit={createPromotion} className="space-y-3">
          <Field label="Name">
            <input
              className={inputClass}
              value={promoForm.name}
              onChange={(event) =>
                setPromoForm({ ...promoForm, name: event.target.value })
              }
              placeholder="Weekday Happy Hour"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start date">
              <input
                type="date"
                className={inputClass}
                value={promoForm.startDate}
                onChange={(event) =>
                  setPromoForm({ ...promoForm, startDate: event.target.value })
                }
              />
            </Field>
            <Field label="End date">
              <input
                type="date"
                className={inputClass}
                value={promoForm.endDate}
                onChange={(event) =>
                  setPromoForm({ ...promoForm, endDate: event.target.value })
                }
              />
            </Field>
            <Field label="Start time">
              <input
                type="time"
                className={inputClass}
                value={promoForm.startTime}
                onChange={(event) =>
                  setPromoForm({ ...promoForm, startTime: event.target.value })
                }
              />
            </Field>
            <Field label="End time">
              <input
                type="time"
                className={inputClass}
                value={promoForm.endTime}
                onChange={(event) =>
                  setPromoForm({ ...promoForm, endTime: event.target.value })
                }
              />
            </Field>
            <Field label="Discount type">
              <select
                className={inputClass}
                value={promoForm.discountType}
                onChange={(event) =>
                  setPromoForm({ ...promoForm, discountType: event.target.value })
                }
              >
                <option value="PERCENTAGE">Percentage off</option>
                <option value="FIXED">Fixed amount off</option>
                <option value="BOGO">Buy 1 get 1 free</option>
              </select>
            </Field>
            <Field label="Discount value">
              <input
                type="number"
                min="0"
                className={inputClass}
                disabled={promoForm.discountType === "BOGO"}
                value={promoForm.discountValue}
                onChange={(event) =>
                  setPromoForm({ ...promoForm, discountValue: event.target.value })
                }
              />
            </Field>
          </div>

          <Field label="Applies to categories (empty = everything)">
            <div className="flex flex-wrap gap-2 mt-1">
              {categories.map((category) => {
                const checked = promoForm.applicableCategories.includes(category._id);
                return (
                  <label
                    key={category._id}
                    className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                      checked
                        ? "bg-amber-50 border-amber-300 text-amber-800"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={checked}
                      onChange={() =>
                        setPromoForm({
                          ...promoForm,
                          applicableCategories: checked
                            ? promoForm.applicableCategories.filter(
                                (id) => id !== category._id,
                              )
                            : [...promoForm.applicableCategories, category._id],
                        })
                      }
                    />
                    {category.name}
                  </label>
                );
              })}
            </div>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
