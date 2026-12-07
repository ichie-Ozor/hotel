import { httpGet, httpPost, httpPut, httpPatch, httpDelete, buildQuery } from "../http";

export const securityService = {
  getDashboard: () => httpGet("/security/dashboard"),

  // Users
  getUsers: (params = {}) => httpGet(`/security/users${buildQuery(params)}`),
  getUser: (id) => httpGet(`/security/users/${id}`),
  createUser: (data) => httpPost("/security/users", data),
  updateUser: (id, data) => httpPut(`/security/users/${id}`, data),
  setUserStatus: (id, status) =>
    httpPatch(`/security/users/${id}/status`, { status }),
  resetPassword: (id, data = {}) =>
    httpPost(`/security/users/${id}/reset-password`, data),
  unlockUser: (id) => httpPost(`/security/users/${id}/unlock`, {}),
  revokeUserSessions: (id, reason) =>
    httpPost(`/security/users/${id}/sessions/revoke`, { reason }),

  // Roles & permissions
  getRoles: (params = {}) => httpGet(`/security/roles${buildQuery(params)}`),
  getRole: (id) => httpGet(`/security/roles/${id}`),
  createRole: (data) => httpPost("/security/roles", data),
  updateRole: (id, data) => httpPut(`/security/roles/${id}`, data),
  setRolePermissions: (id, permissions) =>
    httpPost(`/security/roles/${id}/permissions`, { permissions }),
  deleteRole: (id) => httpDelete(`/security/roles/${id}`),
  getPermissions: () => httpGet("/security/permissions"),

  // Sessions
  getSessions: (params = {}) => httpGet(`/security/sessions${buildQuery(params)}`),
  revokeSession: (id, reason) =>
    httpDelete(`/security/sessions/${id}`, { reason }),
  revokeAllForUser: (userId, reason) =>
    httpDelete(`/security/sessions/user/${userId}`, { reason }),

  // Audit
  getAuditLogs: (params = {}) => httpGet(`/security/audit-logs${buildQuery(params)}`),
  getAuditSummary: () => httpGet("/security/audit-logs/summary"),
  auditExportUrl: (params = {}) =>
    `/security/audit-logs/export${buildQuery(params)}`,

  // Events
  getEvents: (params = {}) => httpGet(`/security/events${buildQuery(params)}`),
  getEventSummary: () => httpGet("/security/events/summary"),
  resolveEvent: (id) => httpPatch(`/security/events/${id}/resolve`, {}),

  // Settings
  getSettings: () => httpGet("/security/settings"),
  updateSettings: (data) => httpPut("/security/settings", data),

  // Self service
  getMyAccess: () => httpGet("/auth/me/access"),
  getMySessions: () => httpGet("/auth/me/sessions"),
  revokeMySession: (id) => httpDelete(`/auth/me/sessions/${id}`),
  changePassword: (data) => httpPost("/auth/me/change-password", data),
};
