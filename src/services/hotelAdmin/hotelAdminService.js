import {
  httpGet,
  httpPost,
  httpPut,
  httpPatch,
  httpDelete,
  buildQuery,
} from "../http";

export const hotelAdminService = {
  getDashboard: (params = {}) =>
    httpGet(`/hotel-admin/dashboard${buildQuery(params)}`),

  getProfile: () => httpGet("/hotel-admin/profile"),
  updateProfile: (data) => httpPut("/hotel-admin/profile", data),

  getSettings: () => httpGet("/hotel-admin/settings"),
  updateSettings: (data) => httpPut("/hotel-admin/settings", data),
  getHistory: (params = {}) =>
    httpGet(`/hotel-admin/settings/history${buildQuery(params)}`),

  getProperties: (params = {}) =>
    httpGet(`/hotel-admin/properties${buildQuery(params)}`),
  getProperty: (id) => httpGet(`/hotel-admin/properties/${id}`),
  createProperty: (data) => httpPost("/hotel-admin/properties", data),
  updateProperty: (id, data) => httpPut(`/hotel-admin/properties/${id}`, data),
  setPropertyStatus: (id, status, reason) =>
    httpPatch(`/hotel-admin/properties/${id}/status`, { status, reason }),
  deactivateProperty: (id, reason) =>
    httpDelete(
      `/hotel-admin/properties/${id}${buildQuery(reason ? { reason } : {})}`,
    ),

  getDepartments: (params = {}) =>
    httpGet(`/hotel-admin/departments${buildQuery(params)}`),
  getDepartment: (id) => httpGet(`/hotel-admin/departments/${id}`),
  createDepartment: (data) => httpPost("/hotel-admin/departments", data),
  updateDepartment: (id, data) =>
    httpPut(`/hotel-admin/departments/${id}`, data),
  setDepartmentStatus: (id, status, reason) =>
    httpPatch(`/hotel-admin/departments/${id}/status`, { status, reason }),
  deactivateDepartment: (id, reason) =>
    httpDelete(
      `/hotel-admin/departments/${id}${buildQuery(reason ? { reason } : {})}`,
    ),

  getOutlets: (params = {}) =>
    httpGet(`/hotel-admin/outlets${buildQuery(params)}`),
  getOutlet: (id) => httpGet(`/hotel-admin/outlets/${id}`),
  createOutlet: (data) => httpPost("/hotel-admin/outlets", data),
  updateOutlet: (id, data) => httpPut(`/hotel-admin/outlets/${id}`, data),
  setOutletStatus: (id, status, reason) =>
    httpPatch(`/hotel-admin/outlets/${id}/status`, { status, reason }),
  deactivateOutlet: (id, reason) =>
    httpDelete(`/hotel-admin/outlets/${id}${buildQuery(reason ? { reason } : {})}`),

  // Phase 3 - operational, finance and staff administration
  getDepartmentOverview: (params = {}) =>
    httpGet(`/hotel-admin/department-overview${buildQuery(params)}`),
  getSettingsHub: (params = {}) =>
    httpGet(`/hotel-admin/settings-hub${buildQuery(params)}`),
  getFinanceConfig: () => httpGet("/hotel-admin/finance-config"),
  updateFinanceConfig: (data) => httpPut("/hotel-admin/finance-config", data),
  getStaff: (params = {}) =>
    httpGet(`/hotel-admin/staff${buildQuery(params)}`),
  getStaffMember: (id) => httpGet(`/hotel-admin/staff/${id}`),
  getStaffSalary: (id) => httpGet(`/hotel-admin/staff/${id}/salary`),

  // Phase 4 - approval centre
  getApprovals: (params = {}) =>
    httpGet(`/hotel-admin/approvals${buildQuery(params)}`),
  getApproval: (id) => httpGet(`/hotel-admin/approvals/${id}`),
  decideApproval: (id, data) =>
    httpPost(`/hotel-admin/approvals/${id}/decide`, data),
  commentApproval: (id, body) =>
    httpPost(`/hotel-admin/approvals/${id}/comments`, { body }),
  getApprovalWorkflows: () => httpGet("/hotel-admin/approvals/workflows"),
  updateApprovalWorkflow: (requestType, data) =>
    httpPut(`/hotel-admin/approvals/workflows/${requestType}`, data),

  // Phase 5 - approval history and notification centre
  getApprovalHistory: (params = {}) =>
    httpGet(`/hotel-admin/approvals/history${buildQuery(params)}`),
  getNotifications: (params = {}) =>
    httpGet(`/hotel-admin/notifications${buildQuery(params)}`),
  getNotificationSummary: () =>
    httpGet("/hotel-admin/notifications/summary"),
  markNotificationRead: (id) =>
    httpPost(`/hotel-admin/notifications/${id}/read`, {}),
  markAllNotificationsRead: () =>
    httpPost("/hotel-admin/notifications/read-all", {}),
  dismissNotification: (id) =>
    httpDelete(`/hotel-admin/notifications/${id}`),
  getNotificationPreferences: () =>
    httpGet("/hotel-admin/notifications/preferences"),
  updateNotificationPreferences: (data) =>
    httpPut("/hotel-admin/notifications/preferences", data),
};
