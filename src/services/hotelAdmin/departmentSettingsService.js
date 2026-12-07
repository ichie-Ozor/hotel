import {
  httpGet,
  httpPost,
  httpPut,
  httpDelete,
  buildQuery,
} from "../http";

export const departmentSettingsService = {
  listDepartments: (params = {}) =>
    httpGet(`/hotel-admin/department-settings${buildQuery(params)}`),
  getSettings: (departmentId, params = {}) =>
    httpGet(
      `/hotel-admin/department-settings/${departmentId}${buildQuery(params)}`,
    ),
  updateSettings: (departmentId, data) =>
    httpPut(`/hotel-admin/department-settings/${departmentId}`, data),
  resetSettings: (departmentId, data) =>
    httpPost(`/hotel-admin/department-settings/${departmentId}/reset`, data),
  getHistory: (departmentId, params = {}) =>
    httpGet(
      `/hotel-admin/department-settings/${departmentId}/history${buildQuery(params)}`,
    ),
  getDelegations: (departmentId) =>
    httpGet(`/hotel-admin/department-settings/${departmentId}/permissions`),
  setDelegation: (departmentId, userId, data) =>
    httpPut(
      `/hotel-admin/department-settings/${departmentId}/permissions/${userId}`,
      data,
    ),
  revokeDelegation: (departmentId, userId, reason) =>
    httpDelete(
      `/hotel-admin/department-settings/${departmentId}/permissions/${userId}`,
      { reason },
    ),

  listChanges: (params = {}) =>
    httpGet(`/hotel-admin/config-changes${buildQuery(params)}`),
  decideChange: (id, data) =>
    httpPost(`/hotel-admin/config-changes/${id}/decide`, data),
  withdrawChange: (id, data) =>
    httpPost(`/hotel-admin/config-changes/${id}/withdraw`, data),
};
