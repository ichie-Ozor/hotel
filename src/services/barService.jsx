import {
  getApi,
  postApi,
  putApi,
  deleteItemAPI,
  updateItemAPI,
} from "../utils/api";

const unwrap = (response) => response?.data?.data ?? response?.data;

const promiseGet = (url) =>
  new Promise((resolve, reject) => {
    getApi(
      url,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });

const promisePost = (url, data = {}) =>
  new Promise((resolve, reject) => {
    postApi(
      url,
      data,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });

const promisePut = (url, data = {}) =>
  new Promise((resolve, reject) => {
    putApi(
      url,
      data,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
      () => reject(new Error("Empty response")),
    );
  });

const promisePatch = (url, data = {}) =>
  new Promise((resolve, reject) => {
    updateItemAPI(
      url,
      data,
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
    );
  });

const promiseDelete = (url) =>
  new Promise((resolve, reject) => {
    deleteItemAPI(
      url,
      {},
      (response) => resolve(unwrap(response)),
      (error) => reject(error),
    );
  });

const queryString = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  ).toString();
  return query ? `?${query}` : "";
};

export const barDashboardService = {
  getDashboard: (params = {}) =>
    promiseGet(`/bar/dashboard${queryString(params)}`),
};

export const barCounterService = {
  list: (params = {}) => promiseGet(`/bar/counters${queryString(params)}`),
  get: (id) => promiseGet(`/bar/counters/${id}`),
  create: (data) => promisePost("/bar/counters", data),
  update: (id, data) => promisePatch(`/bar/counters/${id}`, data),
  remove: (id) => promiseDelete(`/bar/counters/${id}`),
};

export const barCategoryService = {
  list: (params = {}) => promiseGet(`/bar/menu/categories${queryString(params)}`),
  create: (data) => promisePost("/bar/menu/categories", data),
  update: (id, data) => promisePatch(`/bar/menu/categories/${id}`, data),
  remove: (id) => promiseDelete(`/bar/menu/categories/${id}`),
};

export const barMenuService = {
  list: (params = {}) => promiseGet(`/bar/menu/items${queryString(params)}`),
  get: (id) => promiseGet(`/bar/menu/items/${id}`),
  create: (data) => promisePost("/bar/menu/items", data),
  update: (id, data) => promisePatch(`/bar/menu/items/${id}`, data),
  remove: (id) => promiseDelete(`/bar/menu/items/${id}`),
  setAvailability: (id, isAvailable) =>
    promisePatch(`/bar/menu/items/${id}/availability`, { isAvailable }),
  modifiers: () => promiseGet("/bar/menu/modifiers"),
  createModifier: (data) => promisePost("/bar/menu/modifiers", data),
  updateModifier: (id, data) =>
    promisePatch(`/bar/menu/modifiers/${id}`, data),
  removeModifier: (id) => promiseDelete(`/bar/menu/modifiers/${id}`),
};

export const barRecipeService = {
  list: (params = {}) => promiseGet(`/bar/recipes${queryString(params)}`),
  get: (id) => promiseGet(`/bar/recipes/${id}`),
  create: (data) => promisePost("/bar/recipes", data),
  update: (id, data) => promisePatch(`/bar/recipes/${id}`, data),
  approve: (id) => promisePost(`/bar/recipes/${id}/approve`, {}),
};

export const barOrderService = {
  list: (params = {}) => promiseGet(`/bar/orders${queryString(params)}`),
  get: (id) => promiseGet(`/bar/orders/${id}`),
  create: (data) => promisePost("/bar/orders", data),
  addItems: (id, items) => promisePost(`/bar/orders/${id}/items`, { items }),
  updateItemStatus: (id, itemId, status, reason) =>
    promisePatch(`/bar/orders/${id}/items/${itemId}/status`, { status, reason }),
  accept: (id) => promisePost(`/bar/orders/${id}/accept`, {}),
  prepare: (id) => promisePost(`/bar/orders/${id}/prepare`, {}),
  ready: (id) => promisePost(`/bar/orders/${id}/ready`, {}),
  serve: (id) => promisePost(`/bar/orders/${id}/serve`, {}),
  cancel: (id, reason) => promisePost(`/bar/orders/${id}/cancel`, { reason }),
  requestBill: (id) => promisePost(`/bar/orders/${id}/request-bill`, {}),
  close: (id) => promisePost(`/bar/orders/${id}/close`, {}),
  discount: (id, data) => promisePost(`/bar/orders/${id}/discount`, data),
  complimentary: (id, data) =>
    promisePost(`/bar/orders/${id}/complimentary`, data),
  payments: (id) => promiseGet(`/bar/orders/${id}/payments`),
  pay: (id, data) => promisePost(`/bar/orders/${id}/pay`, data),
  reversePayment: (id, data) =>
    promisePost(`/bar/payments/${id}/reverse`, data),
};

export const barPaymentService = {
  list: (params = {}) => promiseGet(`/bar/payments${queryString(params)}`),
  reverse: (id, data) => promisePost(`/bar/payments/${id}/reverse`, data),
};

export const barStockService = {
  list: (params = {}) => promiseGet(`/bar/stock${queryString(params)}`),
  lowStock: () => promiseGet("/bar/stock/low-stock"),
  valuation: () => promiseGet("/bar/stock/valuation"),
  create: (data) => promisePost("/bar/stock", data),
  update: (id, data) => promisePatch(`/bar/stock/${id}`, data),
  adjust: (data) => promisePost("/bar/stock/adjust", data),
};

export const barStockRequestService = {
  list: (params = {}) => promiseGet(`/bar/stock-requests${queryString(params)}`),
  get: (id) => promiseGet(`/bar/stock-requests/${id}`),
  create: (data) => promisePost("/bar/stock-requests", data),
  approve: (id, data = {}) => promisePost(`/bar/stock-requests/${id}/approve`, data),
  reject: (id, data = {}) => promisePost(`/bar/stock-requests/${id}/reject`, data),
  dispatch: (id, data = {}) => promisePost(`/bar/stock-requests/${id}/dispatch`, data),
  receive: (id, data = {}) => promisePost(`/bar/stock-requests/${id}/receive`, data),
  cancel: (id, data = {}) => promisePost(`/bar/stock-requests/${id}/cancel`, data),
};

export const barWastageService = {
  list: (params = {}) => promiseGet(`/bar/wastage${queryString(params)}`),
  create: (data) => promisePost("/bar/wastage", data),
  approve: (id, data = {}) => promisePost(`/bar/wastage/${id}/approve`, data),
  reject: (id, data = {}) => promisePost(`/bar/wastage/${id}/reject`, data),
};

export const barPromotionService = {
  list: (params = {}) => promiseGet(`/bar/promotions${queryString(params)}`),
  active: () => promiseGet("/bar/promotions/active"),
  create: (data) => promisePost("/bar/promotions", data),
  update: (id, data) => promisePatch(`/bar/promotions/${id}`, data),
  remove: (id) => promiseDelete(`/bar/promotions/${id}`),
};

export const barReportService = {
  get: (type, params = {}) =>
    promiseGet(`/bar/reports/${type}${queryString(params)}`),
  auditLogs: (params = {}) =>
    promiseGet(`/bar/reports/audit-logs${queryString(params)}`),
};

export const barSettingsService = {
  get: () => promiseGet("/bar/settings"),
  update: (data) => promisePut("/bar/settings", data),
};

export const barStaffService = {
  list: (params = {}) => promiseGet(`/bar/staff${queryString(params)}`),
};
