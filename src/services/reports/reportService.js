import { httpGet, httpPost, httpPut, httpPatch, httpDelete, buildQuery } from "../http";

export const reportService = {
  getCatalog: () => httpGet("/reports/catalog"),
  getDashboard: (params = {}) =>
    httpGet(`/reports/dashboard${buildQuery(params)}`),

  runReport: (key, params = {}) =>
    httpGet(`/reports/run/${encodeURIComponent(key)}${buildQuery(params)}`),
  exportUrl: (key, params = {}) =>
    `/reports/export/${encodeURIComponent(key)}${buildQuery(params)}`,

  // Phase 5 - scope filter options, property comparison and multi-format exports
  getFilters: () => httpGet("/reports/filters"),
  compare: (params = {}) => httpGet(`/reports/comparison${buildQuery(params)}`),
  comparisonExportUrl: (params = {}) =>
    `/reports/comparison/export${buildQuery(params)}`,

  getDatasets: () => httpGet("/reports/custom/datasets"),
  runCustom: (data) => httpPost("/reports/custom/run", data),
  customExportUrl: (params = {}) => `/reports/custom/export${buildQuery(params)}`,

  getSaved: (params = {}) => httpGet(`/reports/saved${buildQuery(params)}`),
  getSavedReport: (id) => httpGet(`/reports/saved/${id}`),
  createSaved: (data) => httpPost("/reports/saved", data),
  updateSaved: (id, data) => httpPut(`/reports/saved/${id}`, data),
  deleteSaved: (id) => httpDelete(`/reports/saved/${id}`),
  runSaved: (id) => httpPost(`/reports/saved/${id}/run`, {}),

  getRuns: (params = {}) => httpGet(`/reports/runs${buildQuery(params)}`),
  runDownloadUrl: (id) => `/reports/runs/${id}/download`,

  getSchedules: (params = {}) =>
    httpGet(`/reports/schedules${buildQuery(params)}`),
  createSchedule: (data) => httpPost("/reports/schedules", data),
  updateSchedule: (id, data) => httpPut(`/reports/schedules/${id}`, data),
  setScheduleStatus: (id, isActive) =>
    httpPatch(`/reports/schedules/${id}/status`, { isActive }),
  deleteSchedule: (id) => httpDelete(`/reports/schedules/${id}`),
  runSchedule: (id) => httpPost(`/reports/schedules/${id}/run`, {}),
  runDueSchedules: () => httpPost("/reports/schedules/run-due", {}),
};
