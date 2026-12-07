import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { PageHeader, Panel, Badge, inputClass } from "../security/components/UI";
import { errorMessage } from "../../services/http";
import { useAuth } from "../../context/AuthContext";
import { hotelAdminService } from "../../services/hotelAdmin/hotelAdminService";
import { departmentSettingsService } from "../../services/hotelAdmin/departmentSettingsService";
import DepartmentSettingsList from "./settings/DepartmentSettingsList";
import DepartmentSettingsForm from "./settings/DepartmentSettingsForm";
import SettingsPermissionManager from "./settings/SettingsPermissionManager";
import ConfigurationAuditLog from "./settings/ConfigurationAuditLog";
import ConfigurationChangeRequest from "./settings/ConfigurationChangeRequest";

const TABS = [
  { key: "settings", label: "Settings" },
  { key: "access", label: "Delegated access" },
  { key: "requests", label: "Change requests" },
  { key: "history", label: "History" },
];

export default function DepartmentSettings() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [departments, setDepartments] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [properties, setProperties] = useState([]);
  const [propertyId, setPropertyId] = useState("");
  const [tab, setTab] = useState("settings");

  const selectedId = params.get("department") || "";

  const loadList = async () => {
    setListLoading(true);
    setListError("");
    try {
      const response = await departmentSettingsService.listDepartments();
      const records = response.data.data?.records || [];
      setDepartments(records);
      if (!params.get("department") && records.length) {
        setParams({ department: String(records[0]._id) }, { replace: true });
      }
    } catch (err) {
      setListError(errorMessage(err, "Failed to load departments"));
    } finally {
      setListLoading(false);
    }
  };

  const loadDetail = async (departmentId, scopeId) => {
    if (!departmentId) return;
    setDetailLoading(true);
    setDetailError("");
    try {
      const response = await departmentSettingsService.getSettings(departmentId, {
        ...(scopeId ? { propertyId: scopeId } : {}),
      });
      setDetail(response.data.data);
    } catch (err) {
      setDetail(null);
      setDetailError(errorMessage(err, "Failed to load this department's settings"));
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadDetail(selectedId, propertyId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, propertyId]);

  const admin = Boolean(detail?.capabilities?.admin);

  useEffect(() => {
    if (!admin) {
      setProperties([]);
      return;
    }
    hotelAdminService
      .getProperties()
      .then((response) => setProperties(response.data.data?.records || []))
      .catch(() => setProperties([]));
  }, [admin]);

  const pendingRequests = useMemo(() => detail?.pendingChanges || [], [detail]);

  const withdraw = async (change) => {
    if (!window.confirm(`Withdraw ${change.reference}?`)) return;
    try {
      await departmentSettingsService.withdrawChange(change._id, {
        reason: "Withdrawn by the requester",
      });
      toast.success("Request withdrawn");
      loadDetail(selectedId, propertyId);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to withdraw the request"));
    }
  };

  const actions = (
    <>
      {admin && properties.length > 0 && (
        <select
          className={`${inputClass} w-auto`}
          value={propertyId}
          onChange={(event) => setPropertyId(event.target.value)}
        >
          <option value="">Hotel-wide configuration</option>
          {properties.map((property) => (
            <option key={property._id} value={property._id}>
              {property.name} ({property.code}) override
            </option>
          ))}
        </select>
      )}
      <button
        type="button"
        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        onClick={() => {
          loadList();
          loadDetail(selectedId, propertyId);
        }}
      >
        Refresh
      </button>
    </>
  );

  return (
    <div>
      <PageHeader
        title="Department settings"
        subtitle={
          admin
            ? "Configure every department from one place; managers only see what you delegate."
            : "The settings delegated to you by the Hotel Administrator."
        }
        actions={actions}
      />

      {listError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {listError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3">
          <DepartmentSettingsList
            departments={departments}
            selectedId={selectedId}
            loading={listLoading}
            onSelect={(id) => setParams({ department: String(id) })}
          />
          <Panel className="p-3 mt-3">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Scope precedence: catalogue default → hotel-wide department value
              → property override. Protected financial and security policies
              never accept a property override.
            </p>
          </Panel>
        </div>

        <div className="lg:col-span-9">
          {detailError && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {detailError}
            </div>
          )}

          {!selectedId && !listLoading && (
            <Panel className="p-6 text-sm text-slate-500">
              Select a department to review its settings.
            </Panel>
          )}

          {selectedId && detailLoading && !detail && (
            <Panel className="p-6 text-sm text-slate-500">
              Loading department configuration…
            </Panel>
          )}

          {detail && (
            <div className="space-y-4">
              <Panel className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-800">
                        {detail.department.name}
                      </h2>
                      <Badge value={detail.department.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {detail.department.typeLabel} · {detail.department.code} ·{" "}
                      {detail.property
                        ? `${detail.property.name} override`
                        : "Hotel-wide configuration"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                      {detail.capabilities.admin
                        ? "Hotel Administrator"
                        : "Delegated manager"}
                    </span>
                    {detail.categories.reduce(
                      (sum, category) => sum + category.fields.length,
                      0,
                    )}{" "}
                    <span className="text-slate-500">visible settings</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1 border-t border-slate-100 pt-3">
                  {TABS.filter(
                    (entry) =>
                      entry.key !== "access" || detail.capabilities.canManagePermissions,
                  ).map((entry) => (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => setTab(entry.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        tab === entry.key
                          ? "bg-primary-600 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {entry.label}
                      {entry.key === "requests" && pendingRequests.length
                        ? ` (${pendingRequests.length})`
                        : ""}
                    </button>
                  ))}
                </div>
              </Panel>

              {detail.ignoredOverrides.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                  {detail.ignoredOverrides.length} property override(s) are
                  ignored because they target protected hotel-wide policies.
                </div>
              )}

              {tab === "settings" && (
                <DepartmentSettingsForm
                  detail={detail}
                  propertyId={propertyId}
                  onSaved={() => loadDetail(selectedId, propertyId)}
                />
              )}

              {tab === "access" && (
                <SettingsPermissionManager
                  departmentId={selectedId}
                  canManage={detail.capabilities.canManagePermissions}
                />
              )}

              {tab === "requests" && (
                <ConfigurationChangeRequest
                  changes={pendingRequests}
                  departmentId={selectedId}
                  canApprove={detail.capabilities.canApprove}
                  currentUserId={user?._id}
                  onWithdraw={withdraw}
                />
              )}

              {tab === "history" && (
                <ConfigurationAuditLog
                  departmentId={selectedId}
                  canView={detail.capabilities.canViewHistory}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
