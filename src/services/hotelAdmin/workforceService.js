import {
  httpGet,
  httpPost,
  httpPut,
  httpDelete,
  buildQuery,
} from "../http";

/**
 * Phase 8 - people, accounts, department postings and manager appointments.
 * The backend enforces hotel, property and department scope on every call.
 */
export const workforceService = {
  listPeople: (params = {}) =>
    httpGet(`/hotel-admin/people${buildQuery(params)}`),
  createPerson: (data) => httpPost("/hotel-admin/people", data),
  listEmployees: (params = {}) =>
    httpGet(`/hotel-admin/people/employees${buildQuery(params)}`),
  createEmployee: (data) => httpPost("/hotel-admin/people/employees", data),

  listAssignments: (userId) =>
    httpGet(`/hotel-admin/people/${userId}/assignments`),
  assignDepartment: (userId, data) =>
    httpPost(`/hotel-admin/people/${userId}/assignments`, data),
  updateAssignment: (userId, assignmentId, data) =>
    httpPut(`/hotel-admin/people/${userId}/assignments/${assignmentId}`, data),
  endAssignment: (userId, assignmentId, reason) =>
    httpDelete(`/hotel-admin/people/${userId}/assignments/${assignmentId}`, {
      reason,
    }),
  transfer: (userId, data) =>
    httpPost(`/hotel-admin/people/${userId}/transfer`, data),

  updateAccess: (userId, data) =>
    httpPut(`/hotel-admin/people/${userId}/access`, data),
  setStatus: (userId, status, reason) =>
    httpPut(`/hotel-admin/people/${userId}/status`, { status, reason }),

  getDepartmentManagers: (departmentId) =>
    httpGet(`/hotel-admin/departments/${departmentId}/managers`),
  appointManager: (departmentId, data) =>
    httpPost(`/hotel-admin/departments/${departmentId}/managers`, data),
  endAppointment: (appointmentId, reason) =>
    httpDelete(`/hotel-admin/department-appointments/${appointmentId}`, {
      reason,
    }),
  setManagerPolicy: (departmentId, data) =>
    httpPut(`/hotel-admin/departments/${departmentId}/manager-policy`, data),
  setManagerPermissions: (departmentId, permissions) =>
    httpPut(`/hotel-admin/departments/${departmentId}/manager-permissions`, {
      permissions,
    }),

  setOwner: (userId) => httpPut("/hotel-admin/owner", { userId }),
};
